package io.github.honmameike.lasttrain;

import android.app.Activity;
import android.content.Context;
import android.os.Bundle;

import com.google.ads.mediation.admob.AdMobAdapter;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

import java.util.function.Consumer;

/** Google-specific consent, initialization and rewarded video implementation. */
final class AdMobProvider implements RewardedProvider {
    private final Context app;
    private final PrivacyGate privacy;

    AdMobProvider(Context app) {
        this.app = app;
        privacy = new PrivacyGate(app);
    }

    @Override public String name() { return "admob"; }
    @Override public boolean testMode() { return BuildConfig.TEST_ADS; }
    @Override public boolean allowed() { return privacy.allowed(); }
    @Override public boolean options() { return privacy.options(); }
    @Override public void revoke() { privacy.revoke(); }
    @Override public void requestConsent(Activity screen, Consent prompt, boolean optionsOnly) {
        privacy.request(screen, prompt, optionsOnly);
    }
    @Override public void initialize(Consumer<Boolean> ready) { AdsRuntime.start(app, ready); }
    @Override public void cancelInitialization(Consumer<Boolean> ready) { AdsRuntime.cancel(ready); }

    @Override public void load(String unit, Load callback) {
        Bundle extras = new Bundle();
        extras.putString("npa", "1");
        AdRequest request = new AdRequest.Builder().addNetworkExtrasBundle(AdMobAdapter.class, extras).build();
        RewardedAd.load(app, unit, request, new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(RewardedAd ad) {
                if (!unit.equals(ad.getAdUnitId())) {
                    callback.failed(Failure.OTHER);
                    return;
                }
                callback.ready(new AdMobVideo(ad));
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                int code = error.getCode();
                RewardPort.debug("load failure " + code);
                if (code == AdRequest.ERROR_CODE_NO_FILL || code == AdRequest.ERROR_CODE_MEDIATION_NO_FILL)
                    callback.failed(Failure.NO_FILL);
                else if (code == AdRequest.ERROR_CODE_NETWORK_ERROR) callback.failed(Failure.NETWORK);
                else callback.failed(Failure.OTHER);
            }
        });
    }

    private static final class AdMobVideo implements Video {
        private RewardedAd ad;
        private Playback events;

        AdMobVideo(RewardedAd ad) {
            this.ad = ad;
            // Register before the first possible impression. No test values,
            // ads-related identifiers, click handlers or data cross the bridge.
            if (!BuildConfig.TEST_ADS) ad.setOnPaidEventListener(value -> {
                Playback current = events;
                if (current != null)
                    current.paid(value.getValueMicros(), value.getCurrencyCode(), value.getPrecisionType());
            });
        }
        @Override public void show(Activity screen, Playback callback) {
            if (ad == null || events != null) throw new IllegalStateException("Video already used");
            events = callback;
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() {
                    if (events != null) events.dismissed();
                }
                @Override public void onAdFailedToShowFullScreenContent(AdError error) {
                    if (events != null) events.failed();
                }
                @Override public void onAdShowedFullScreenContent() {
                    if (events != null) events.opened();
                }
            });
            // Only this Google callback qualifies. The local ledger decides the grant.
            ad.show(screen, item -> { if (events != null) events.earned(); });
        }
        @Override public void release() {
            RewardedAd old = ad;
            events = null;
            ad = null;
            if (old == null) return;
            old.setFullScreenContentCallback(null);
            if (!BuildConfig.TEST_ADS) old.setOnPaidEventListener(null);
        }
    }
}
