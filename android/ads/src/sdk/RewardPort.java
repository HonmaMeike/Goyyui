package io.github.honmameike.lasttrain;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.google.ads.mediation.admob.AdMobAdapter;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.Calendar;
import java.util.function.Consumer;

/**
 * Bound only to the packaged game's isolated WebView. An interface call cannot
 * supply JavaScript, an ad ID, a grant, a URL or an intent. Only the top-level
 * game can supply a still-live, one-use input from its own on-screen control.
 */
public final class RewardPort {
    private static final long CACHE_MS = 50 * 60_000L;
    private static final String INTENT = "window.railRewardIntent && window.railRewardIntent()";
    private static final String CHANGED = "window.railRewardChanged && window.railRewardChanged()";
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Context app;
    private TrainActivity host;
    private WebView view;
    private RewardBook book;
    private PrivacyGate privacy;
    private RewardedAd cached, playing;
    private RewardBook.Ticket ticket;
    private Consumer<Boolean> boot;
    private boolean foreground, loaded, closed, prompting, form, asking, writingFailed;
    private long generation, loadedAt, reply;
    private int failures;
    private String state = "off", outcome = "";
    private volatile String snapshot = "{\"v\":1,\"state\":\"off\"}";

    RewardPort(TrainActivity host, WebView view) {
        this.host = host;
        this.view = view;
        app = host.getApplicationContext();
        try {
            book = DeviceLedger.open(app);
            if (book.pending()) debug("pending restored");
            if (!book.enabled()) state = "disabled";
            else privacy = new PrivacyGate(app);
        } catch (IOException | JSONException | RuntimeException | LinkageError unavailable) {
            state = "disabled";
        }
        publish();
        view.addJavascriptInterface(this, "RailRewards");
    }
    // Fixed event codes only. No ad response, device info, save data or transaction IDs.
    static void debug(String event) {
        if (BuildConfig.TEST_ADS) android.util.Log.i("RailRewardQA", event);
    }
    private boolean visible() {
        return !closed && foreground && loaded && !host.isFinishing() && !host.isDestroyed()
                && TrainActivity.GAME.equals(view.getUrl());
    }
    private boolean network() {
        try {
            ConnectivityManager network = app.getSystemService(ConnectivityManager.class);
            NetworkCapabilities caps = network.getNetworkCapabilities(network.getActiveNetwork());
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        } catch (RuntimeException unavailable) {
            return false;
        }
    }
    private static int day() {
        Calendar c = Calendar.getInstance();
        return c.get(Calendar.YEAR) * 10000 + (c.get(Calendar.MONTH) + 1) * 100 + c.get(Calendar.DAY_OF_MONTH);
    }
    private boolean allowed() { return privacy != null && privacy.allowed(); }
    private boolean busy() { return prompting || ticket != null; }
    private void publish() {
        if (closed) return;
        try {
            JSONObject data = new JSONObject().put("v", 1).put("test", BuildConfig.TEST_ADS)
                    .put("state", state).put("outcome", outcome).put("reply", reply)
                    .put("hold", busy()).put("allowed", allowed())
                    .put("options", privacy != null && privacy.options());
            if (book != null) {
                JSONObject ledger = book.snapshot();
                // Deliver only after dismissal or on a later cold start.
                if (ticket != null) ledger.remove("pending");
                data.put("book", ledger);
            }
            snapshot = data.toString();
        } catch (JSONException | RuntimeException unavailable) {
            snapshot = "{\"v\":1,\"state\":\"disabled\"}";
        }
        debug(state + (outcome.isEmpty() ? "" : " " + outcome));
        if (visible()) view.evaluateJavascript(CHANGED, null);
    }

    @JavascriptInterface public String status() { return snapshot; }
    @JavascriptInterface public void perform() {
        main.post(() -> {
            if (!visible() || asking || busy() || !host.hasWindowFocus()) return;
            asking = true;
            view.evaluateJavascript(INTENT, raw -> {
                asking = false;
                if (closed || raw == null || "null".equals(raw) || raw.length() > 400) return;
                try {
                    JSONObject action = new JSONObject(raw);
                    reply = action.getLong("seq");
                    if (privacy == null || busy() || !visible() || !host.hasWindowFocus()) {
                        publish();
                        return;
                    }
                    outcome = "";
                    switch (action.getString("kind")) {
                        case "authorize": authorize(false); break;
                        case "privacy": authorize(true); break;
                        case "revoke":
                            invalidate();
                            privacy.revoke();
                            state = "off";
                            publish();
                            break;
                        case "prepare":
                            if (allowed()) prepare();
                            else publish();
                            break;
                        case "watch": show(action); break;
                        default: publish();
                    }
                } catch (JSONException | RuntimeException | LinkageError invalid) {
                    if (ticket != null) finish(ticket, "failed");
                    else {
                        prompting = form = false;
                        invalidate();
                        state = "error";
                        publish();
                    }
                }
            });
        });
    }
    @JavascriptInterface public void confirm(String id) {
        if (id == null || id.length() != 36) return;
        main.post(() -> {
            if (!visible() || busy() || book == null) return;
            try {
                if (!book.acknowledge(id)) return;
                if ("storage".equals(state)) state = allowed() ? "idle" : "off";
                outcome = "credited";
            } catch (JSONException | IOException | RuntimeException error) {
                invalidate();
                state = "storage";
                outcome = "storage";
            }
            publish();
        });
    }

    private void invalidate() {
        generation++;
        if (boot != null) AdsRuntime.cancel(boot);
        boot = null;
        if (cached != null) cached.setFullScreenContentCallback(null);
        cached = null;
        loadedAt = 0;
    }
    private void authorize(boolean options) {
        invalidate();
        privacy.revoke();
        failures = 0;
        if (!network()) {
            state = "offline";
            publish();
            return;
        }
        state = "privacy";
        prompting = true;
        form = false;
        publish();
        final long seq = generation;
        PrivacyGate.Prompt prompt = new PrivacyGate.Prompt() {
            @Override public boolean current() {
                return !closed && prompting && generation == seq && (form || visible());
            }
            @Override public void showing() {
                form = true;
                // Do not time out a person reading an open UMP form. Recover
                // only if it never took (or already returned) window focus.
                checkForm(seq);
            }
            @Override public void complete(String result) {
                if (closed || !prompting || generation != seq) return;
                form = prompting = false;
                state = result;
                if ("accepted".equals(result) && allowed() && visible()) prepare();
                else publish();
            }
        };
        main.postDelayed(() -> {
            if (!form) prompt.complete("timeout");
        }, 25_000);
        privacy.request(host, prompt, options);
    }
    private void checkForm(long seq) {
        main.postDelayed(() -> {
            if (closed || !prompting || !form || generation != seq) return;
            if (!visible() || !host.hasWindowFocus()) {
                checkForm(seq);
                return;
            }
            form = prompting = false;
            invalidate();
            privacy.revoke();
            state = "timeout";
            publish();
        }, 12_000);
    }
    private void prepare() {
        if (!visible() || !allowed() || busy() || "loading".equals(state) || "initializing".equals(state)) {
            publish();
            return;
        }
        invalidate();
        if (!network()) {
            state = "offline";
            publish();
            return;
        }
        state = "initializing";
        publish();
        final long seq = generation;
        main.postDelayed(() -> {
            if (!closed && seq == generation && "initializing".equals(state)) failed("timeout", false);
        }, 45_000);
        boot = ok -> {
            boot = null;
            if (closed || seq != generation) return;
            if (!ok) failed("error", false);
            else if (!allowed()) failed("denied", false);
            else if (!visible()) failed("idle", false);
            else load(seq);
        };
        AdsRuntime.start(app, boot);
    }

    private void load(long seq) {
        if (!network()) {
            failed("offline", false);
            return;
        }
        state = "loading";
        publish();
        main.postDelayed(() -> {
            if (!closed && seq == generation && "loading".equals(state)) failed("timeout", true);
        }, 35_000);
        try {
            Bundle extras = new Bundle();
            extras.putString("npa", "1");
            AdRequest request = new AdRequest.Builder()
                    .addNetworkExtrasBundle(AdMobAdapter.class, extras).build();
            RewardedAd.load(app, BuildConfig.REWARDED_ID, request, new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) {
                    if (closed || seq != generation || !"loading".equals(state)) return;
                    if (!allowed() || !network()) {
                        failed(allowed() ? "offline" : "denied", false);
                        return;
                    }
                    failures = 0;
                    cached = ad;
                    loadedAt = SystemClock.elapsedRealtime();
                    state = "ready";
                    publish();
                    main.postDelayed(() -> {
                        if (!closed && seq == generation && cached != null) failed("expired", false);
                    }, CACHE_MS);
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    if (closed || seq != generation || !"loading".equals(state)) return;
                    int code = error.getCode();
                    debug("load failure " + code);
                    if (code == AdRequest.ERROR_CODE_NO_FILL || code == AdRequest.ERROR_CODE_MEDIATION_NO_FILL)
                        failed("empty", true);
                    else if (code == AdRequest.ERROR_CODE_NETWORK_ERROR) failed("offline", true);
                    else failed("error", false);
                }
            });
        } catch (RuntimeException | LinkageError unavailable) {
            failed("error", false);
        }
    }
    private void failed(String reason, boolean retry) {
        invalidate();
        state = reason;
        publish();
        // Retry loads only. A successful retry never shows an ad automatically.
        if (retry && ++failures <= 2) {
            long seq = generation;
            main.postDelayed(() -> {
                if (seq == generation && visible() && !busy() && allowed() && network()) prepare();
            }, failures == 1 ? 30_000 : 120_000);
        }
    }
    private void show(JSONObject action) throws JSONException {
        if (!allowed()) { failed("denied", false); return; }
        if (!network()) { failed("offline", false); return; }
        if (cached == null || !"ready".equals(state)) { publish(); return; }
        if (SystemClock.elapsedRealtime() - loadedAt >= CACHE_MS) { failed("expired", false); return; }
        final RewardBook.Ticket now = book.reserve(action.getString("spot"), action.getLong("stamp"),
                action.getLong("basis"), day(), System.currentTimeMillis());
        if (now == null) {
            outcome = "limit";
            publish();
            return;
        }
        ticket = now;
        writingFailed = false;
        playing = cached;
        cached = null;
        generation++;
        state = "showing";
        publish();
        playing.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() { finish(now, "skipped"); }
            @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish(now, "failed"); }
            @Override public void onAdShowedFullScreenContent() {
                if (ticket == now && !closed) {
                    state = "watching";
                    publish();
                }
            }
        });
        // Never time a player out of a visible creative. Only recover if the SDK
        // failed to take focus at all, or returned it without a close callback.
        main.postDelayed(() -> {
            if (ticket == now && visible() && host.hasWindowFocus() && "showing".equals(state))
                finish(now, "failed");
        }, 15_000);
        playing.show(host, item -> {
            if (ticket != now || now.earned) return;
            try {
                if (book.earn(now, System.currentTimeMillis())) debug("SDK earned receipt written");
            } catch (JSONException | IOException | RuntimeException error) {
                writingFailed = true;
            }
        });
    }
    private void finish(RewardBook.Ticket previous, String reason) {
        if (ticket != previous) return;
        book.end(previous);
        ticket = null;
        if (playing != null) playing.setFullScreenContentCallback(null);
        playing = null;
        if (closed) return;
        outcome = previous.earned ? "earned" : writingFailed ? "storage" : reason;
        state = "idle";
        publish();
    }

    void loaded() {
        loaded = true;
        if (host.hasWindowFocus()) foreground = true;
        publish();
    }
    void resumed() {
        foreground = true;
        if (ticket != null) {
            RewardBook.Ticket previous = ticket;
            main.postDelayed(() -> {
                if (previous != ticket || !visible() || !host.hasWindowFocus()) return;
                debug("foreground recovery");
                // Some Android task-stack returns destroy the ad surface
                // without a dismissal callback. A video that already opened
                // was interrupted. An earned ticket always takes priority.
                finish(previous, "watching".equals(state) ? "skipped" : "failed");
            }, 4000);
        } else if (cached != null && (!allowed() || !network() ||
                SystemClock.elapsedRealtime() - loadedAt >= CACHE_MS)) {
            failed(!allowed() ? "denied" : !network() ? "offline" : "expired", false);
            return;
        }
        publish();
    }
    void paused() {
        foreground = false;
        if (prompting && !form) {
            prompting = false;
            invalidate();
            state = "off";
            publish();
        }
    }
    void close() {
        closed = true;
        invalidate();
        main.removeCallbacksAndMessages(null);
        if (privacy != null) privacy.revoke();
        if (ticket != null) book.end(ticket);
        if (playing != null) playing.setFullScreenContentCallback(null);
        playing = null;
        ticket = null;
        host = null;
        view = null;
    }
}
