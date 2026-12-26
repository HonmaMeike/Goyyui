package io.github.honmameike.lasttrain;

import android.app.Activity;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/**
 * The packaged game's WebView can query state, hand off a single trusted
 * gesture, or acknowledge a durable receipt. No arbitrary ad IDs, revenue,
 * reward amounts, SDK callbacks, JavaScript or URLs are accepted.
 */
public final class RewardPort {
    private static final String INTENT = "window.railRewardIntent && window.railRewardIntent()";
    private static final String CHANGED = "window.railRewardChanged && window.railRewardChanged()";
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Context app;
    private Activity host;
    private WebView view;
    private RewardBook book;
    private RewardedAds ads;
    private boolean foreground, loaded, closed, asking, storageFailed;
    private long reply, revision;
    private volatile String snapshot = "{\"v\":1,\"state\":\"disabled\"}";

    RewardPort(TrainActivity host, WebView view) {
        this.host = host;
        this.view = view;
        app = host.getApplicationContext();
        try {
            book = DeviceLedger.open(app);
            if (book.pending()) debug("pending restored");
            if (book.enabled()) {
                ads = new RewardedAds(lifecycle, book, new AdMobProvider(app),
                        new JSONObject(BuildConfig.REWARDED_UNITS), AdRevenue.NONE);
            }
        } catch (IOException | JSONException | RuntimeException | LinkageError unavailable) {
            // A disabled transport must not prevent delivery of an older receipt.
            ads = null;
        }
        publish();
        view.addJavascriptInterface(this, "RailRewards");
    }

    // Fixed event codes only. No IDs, monetary amounts, device or game data.
    static void debug(String event) {
        if (BuildConfig.TEST_ADS) android.util.Log.i("RailRewardQA", event);
    }
    private boolean visible() {
        return !closed && foreground && loaded && !host.isFinishing() && !host.isDestroyed()
                && TrainActivity.GAME.equals(view.getUrl());
    }
    private final RewardedAds.Host lifecycle = new RewardedAds.Host() {
        @Override public boolean visible() { return RewardPort.this.visible(); }
        @Override public boolean focused() { return !closed && host.hasWindowFocus(); }
        @Override public boolean online() {
            try {
                ConnectivityManager network = app.getSystemService(ConnectivityManager.class);
                NetworkCapabilities caps = network.getNetworkCapabilities(network.getActiveNetwork());
                return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                        && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
            } catch (RuntimeException unavailable) {
                return false;
            }
        }
        @Override public long now() { return System.currentTimeMillis(); }
        @Override public long elapsed() { return SystemClock.elapsedRealtime(); }
        @Override public void after(long ms, Runnable task) { main.postDelayed(task, ms); }
        @Override public void changed() { publish(); }
        @Override public void trace(String event) { debug(event); }
    };

    private void publish() {
        if (closed) return;
        revision++;
        try {
            JSONObject data = new JSONObject().put("v", 1)
                    .put("state", storageFailed ? "storage" : "disabled").put("reply", reply);
            if (ads != null) ads.status(data);
            if (book != null) {
                JSONObject ledger = book.snapshot();
                // Deliver only after dismissal or on a later cold start.
                if (ads != null && ads.playing()) ledger.remove("pending");
                data.put("book", ledger);
            }
            snapshot = data.toString();
            String outcome = data.optString("outcome", "");
            debug(data.getString("state") + (outcome.isEmpty() ? "" : " " + outcome));
        } catch (JSONException | RuntimeException | LinkageError unavailable) {
            snapshot = "{\"v\":1,\"state\":\"disabled\"}";
        }
        if (visible()) view.evaluateJavascript(CHANGED, null);
    }

    @JavascriptInterface public String status() { return snapshot; }
    @JavascriptInterface public void perform() {
        main.post(() -> {
            if (ads == null || !visible() || asking || ads.busy() || !host.hasWindowFocus()) return;
            asking = true;
            view.evaluateJavascript(INTENT, raw -> {
                asking = false;
                if (closed || raw == null || "null".equals(raw) || raw.length() > 400) return;
                long before = revision;
                try {
                    JSONObject action = new JSONObject(raw);
                    reply = action.getLong("seq");
                    ads.request(host, action);
                } catch (JSONException | RuntimeException | LinkageError ignored) {
                    // Report no successful action to the page.
                }
                // Synchronous state transitions already published this reply.
                if (before == revision) publish();
            });
        });
    }
    @JavascriptInterface public void confirm(String id) {
        if (id == null || id.length() != 36) return;
        main.post(() -> {
            if (!visible() || book == null || (ads != null && ads.busy())) return;
            try {
                if (!book.acknowledge(id)) return;
                storageFailed = false;
                if (ads != null) ads.acknowledged(true);
            } catch (JSONException | IOException | RuntimeException error) {
                storageFailed = true;
                if (ads != null) ads.acknowledged(false);
            }
            publish();
        });
    }

    void loaded() {
        loaded = true;
        if (host.hasWindowFocus()) foreground = true;
        publish();
    }
    void resumed() {
        foreground = true;
        if (ads != null) ads.resumed();
        publish();
    }
    void paused() {
        foreground = false;
        if (ads != null) ads.paused();
    }
    void close() {
        closed = true;
        main.removeCallbacksAndMessages(null);
        if (ads != null) ads.close();
        host = null;
        view = null;
    }
}
