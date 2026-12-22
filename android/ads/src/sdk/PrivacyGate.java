package io.github.honmameike.lasttrain;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;

import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import com.iab.gpp.encoder.GppModel;
import com.iab.gpp.encoder.section.HeaderV1;

/**
 * An explicit local choice is required on each launch. UMP owns its saved
 * choices. canRequestAds() alone also permits some limited ads after refusal,
 * so an unrecognized or negative choice must never unlock an ad here.
 */
final class PrivacyGate {
    private final ConsentInformation info;
    private final SharedPreferences signals;
    private boolean optedIn;

    PrivacyGate(Context app) {
        info = UserMessagingPlatform.getConsentInformation(app);
        signals = app.getSharedPreferences(app.getPackageName() + "_preferences", Context.MODE_PRIVATE);
    }
    void revoke() { optedIn = false; }
    boolean options() {
        return info.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }
    private static boolean yes(String bits, int index) {
        return bits != null && bits.length() >= index && bits.charAt(index - 1) == '1';
    }
    // Declining storage or Google as a vendor is a refusal even when a CMP
    // returns OBTAINED. No TC string or identifier is exposed to the WebView.
    static boolean permitted(boolean notRequired, boolean obtained, boolean eea, String purposes,
                             String vendors, String usPrivacy) {
        if (usPrivacy != null && usPrivacy.length() > 2 && usPrivacy.charAt(2) == 'Y') return false;
        if (notRequired && !eea) return true;
        return obtained && eea && yes(purposes, 1) && yes(vendors, 755);
    }
    // A requirement to DISPLAY a privacy-options entry is independent of a
    // decision. Only interpret an existing GPP signal as an additional veto.
    // The string stays in native code and never becomes part of a game save.
    static boolean acceptsGpp(String value) {
        if (value == null || value.isEmpty()) return true;
        if (value.length() > 32768) return false;
        try {
            String[] parts = value.split("~", -1);
            HeaderV1 header = new HeaderV1(parts[0]);
            Object encoded = header.getFieldValue("SectionIds");
            if (!(encoded instanceof java.util.List)) return false;
            java.util.List<?> sections = (java.util.List<?>) encoded;
            GppModel gpp = new GppModel(value);
            if (sections.size() != parts.length - 1 || !gpp.getSectionIds().equals(sections)) return false;
            for (int section : gpp.getSectionIds()) {
                for (String field : new String[] {"SaleOptOut", "SharingOptOut", "TargetedAdvertisingOptOut",
                        "PersonalDataConsents", "AdditionalDataProcessingConsent"}) {
                    if (gpp.hasField(section, field) && Integer.valueOf(1).equals(gpp.getFieldValue(section, field)))
                        return false;
                }
                if (gpp.hasField(section, "Gpc") && Boolean.TRUE.equals(gpp.getFieldValue(section, "Gpc")))
                    return false;
                if (gpp.hasField(section, "OptOutSale") && "Y".equals(gpp.getFieldValue(section, "OptOutSale")))
                    return false;
            }
            return true;
        } catch (RuntimeException | LinkageError unknown) {
            return false;
        }
    }
    boolean allowed() {
        if (!optedIn) return false;
        try {
            int status = info.getConsentStatus();
            return info.canRequestAds() && acceptsGpp(signals.getString("IABGPP_HDR_GppString", ""))
                    && permitted(status == ConsentInformation.ConsentStatus.NOT_REQUIRED,
                    status == ConsentInformation.ConsentStatus.OBTAINED,
                    signals.getInt("IABTCF_gdprApplies", 0) == 1,
                    signals.getString("IABTCF_PurposeConsents", ""),
                    signals.getString("IABTCF_VendorConsents", ""),
                    signals.getString("IABUSPrivacy_String", ""));
        } catch (RuntimeException unavailable) {
            return false;
        }
    }

    interface Prompt {
        boolean current();
        void showing();
        void complete(String result);
    }
    private void decided(Prompt prompt) {
        if (!prompt.current()) return;
        optedIn = true;
        if (!allowed()) optedIn = false;
        prompt.complete(optedIn ? "accepted" : "denied");
    }
    // A user returning on a fresh process can inspect or withdraw regional
    // preferences without opting in to advertising, even momentarily.
    private void optionsOnly(Activity activity, Prompt prompt, boolean retry) {
        if (!options()) {
            prompt.complete("noOptions");
            return;
        }
        prompt.showing();
        UserMessagingPlatform.showPrivacyOptionsForm(activity, error -> {
            if (error == null) {
                prompt.complete("off");
                return;
            }
            RewardPort.debug("UMP options unavailable " + error.getErrorCode());
            // UMP preloads the form asynchronously. On the first explicit
            // request it may still be loading. Retry only on this same page.
            if (!retry) {
                prompt.complete("privacyError");
                return;
            }
            activity.getWindow().getDecorView().postDelayed(() -> {
                if (!prompt.current()) return;
                if (!activity.hasWindowFocus() || activity.isFinishing() || activity.isDestroyed()) {
                    prompt.complete("off");
                    return;
                }
                try { optionsOnly(activity, prompt, false); }
                catch (RuntimeException | LinkageError unavailable) { prompt.complete("privacyError"); }
            }, 1700);
        });
    }
    // A delayed network response cannot present a form over a new game or background.
    void request(Activity activity, Prompt prompt, boolean privacyOptions) {
        revoke();
        if (privacyOptions && options()) {
            optionsOnly(activity, prompt, true);
            return;
        }
        ConsentRequestParameters params = new ConsentRequestParameters.Builder().build();
        info.requestConsentInfoUpdate(activity, params, () -> {
            if (!prompt.current()) return;
            RewardPort.debug("UMP status " + info.getConsentStatus());
            try {
                if (info.getConsentStatus() != ConsentInformation.ConsentStatus.REQUIRED) {
                    // UMP also starts preloading the regional options form here.
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, error -> {
                        if (!prompt.current()) return;
                        if (error != null) {
                            prompt.complete("privacyError");
                            return;
                        }
                        if (!privacyOptions) decided(prompt);
                        else {
                            try { optionsOnly(activity, prompt, true); }
                            catch (RuntimeException | LinkageError unavailable) { prompt.complete("privacyError"); }
                        }
                    });
                    return;
                }
                if (privacyOptions) {
                    optionsOnly(activity, prompt, true);
                    return;
                }
                UserMessagingPlatform.loadConsentForm(activity, form -> {
                    if (!prompt.current()) return;
                    try {
                        prompt.showing();
                        form.show(activity, error -> {
                            if (error == null) decided(prompt);
                            else prompt.complete("privacyError");
                        });
                    } catch (RuntimeException error) {
                        prompt.complete("privacyError");
                    }
                }, error -> prompt.complete("privacyError"));
            } catch (RuntimeException error) {
                prompt.complete("privacyError");
            }
        }, error -> {
            RewardPort.debug("UMP error " + error.getErrorCode());
            prompt.complete("privacyError");
        });
    }
}
