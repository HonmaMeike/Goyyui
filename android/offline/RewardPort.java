package io.github.honmameike.lasttrain;

import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/**
 * SDK-free upgrades can finish a receipt earned in an earlier build. Never
 * register an interface on a fresh install or expose an ad/request method.
 */
final class RewardPort {
    private static final String OFF = "{\"v\":1,\"state\":\"disabled\"}";
    private final TrainActivity host;
    private final WebView view;
    private RewardBook book;
    private boolean foreground, loaded, closed;
    private volatile String snapshot = OFF;

    RewardPort(TrainActivity host, WebView view) {
        this.host = host;
        this.view = view;
        try {
            RewardBook previous = DeviceLedger.open(host.getApplicationContext());
            if (!previous.pending()) return;
            book = previous;
            update(false);
            view.addJavascriptInterface(this, "RailCargo");
        } catch (IOException | JSONException | RuntimeException unavailable) {
            book = null;
        }
    }

    private boolean visible() {
        return !closed && book != null && loaded && foreground
                && !host.isFinishing() && !host.isDestroyed() && TrainActivity.GAME.equals(view.getUrl());
    }
    private void changed() {
        if (visible()) view.evaluateJavascript("window.railRewardChanged && window.railRewardChanged()", null);
    }
    private void update(boolean failed) throws JSONException {
        if (!book.pending()) {
            snapshot = OFF;
            return;
        }
        JSONObject ledger = book.snapshot();
        JSONObject receipt = new JSONObject().put("last", ledger.getLong("last"))
                .put("pending", ledger.getJSONObject("pending"));
        snapshot = new JSONObject().put("v", 1).put("state", failed ? "storage" : "disabled")
                .put("book", receipt).toString();
    }

    @JavascriptInterface public String status() { return snapshot; }
    @JavascriptInterface public void confirm(String id) {
        if (id == null || id.length() != 36) return;
        view.post(() -> {
            if (!visible() || !book.pending()) return;
            try {
                if (!book.acknowledge(id)) return;
                snapshot = OFF;
            } catch (IOException | JSONException | RuntimeException unavailable) {
                try { update(true); } catch (JSONException invalid) { return; }
            }
            changed();
        });
    }

    void loaded() { loaded = true; changed(); }
    void resumed() { foreground = true; changed(); }
    void paused() { foreground = false; }
    void close() { closed = true; book = null; snapshot = OFF; }
}
