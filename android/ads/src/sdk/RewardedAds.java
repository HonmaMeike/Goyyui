package io.github.honmameike.lasttrain;

import android.app.Activity;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.Calendar;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Main-thread state machine. One request or video, one listener, one local
 * ticket. An SDK callback is usable only by the attempt that registered it.
 */
final class RewardedAds {
    interface Host {
        boolean visible();
        boolean focused();
        boolean online();
        long now();
        long elapsed();
        void after(long ms, Runnable task);
        void changed();
        void trace(String event);
    }

    private static final long CACHE_MS = 50 * 60_000L;
    private final Host host;
    private final RewardBook book;
    private final RewardedProvider provider;
    private final AdRevenue.Listener revenue;
    private final Map<String, String> units = new LinkedHashMap<>();
    private RewardedProvider.Video cached, playing;
    private RewardBook.Ticket ticket;
    private Consumer<Boolean> boot;
    private boolean closed, prompting, form, writingFailed;
    private long generation, loadedAt;
    private int failures;
    private String state = "off", outcome = "", cachedUnit, lastSpot;

    RewardedAds(Host host, RewardBook book, RewardedProvider provider, JSONObject configured,
                AdRevenue.Listener revenue) throws JSONException {
        this.host = host;
        this.book = book;
        this.provider = provider;
        this.revenue = revenue;
        for (String spot : RewardBook.SPOTS) {
            if (!book.enabled(spot) || !configured.has(spot)) continue;
            Object key = configured.get(spot);
            if (!(key instanceof String) || ((String) key).isEmpty())
                throw new JSONException("Invalid placement");
            units.put(spot, (String) key);
        }
        if (units.isEmpty()) state = "disabled";
    }

    boolean busy() { return prompting || ticket != null; }
    boolean playing() { return ticket != null; }
    private boolean allowed() {
        if (closed || units.isEmpty()) return false;
        try { return provider.allowed(); }
        catch (RuntimeException | LinkageError unavailable) { return false; }
    }

    void status(JSONObject out) throws JSONException {
        JSONArray available = new JSONArray(), readyFor = new JSONArray();
        for (Map.Entry<String, String> entry : units.entrySet()) {
            available.put(entry.getKey());
            if (cached != null && entry.getValue().equals(cachedUnit)) readyFor.put(entry.getKey());
        }
        out.put("provider", provider.name()).put("test", provider.testMode())
                .put("state", state).put("outcome", outcome).put("outcomeSpot", lastSpot)
                .put("allowed", allowed()).put("options", provider.options()).put("hold", busy())
                .put("placements", available).put("readyFor", readyFor);
    }

    void request(Activity screen, JSONObject action) {
        if (closed || busy() || units.isEmpty() || !host.visible() || !host.focused()) return;
        try {
            String kind = action.getString("kind");
            String spot = action.optString("spot", "");
            outcome = "";
            lastSpot = null;
            switch (kind) {
                case "authorize":
                    if (spot.isEmpty()) spot = units.containsKey("daily") ? "daily" : units.keySet().iterator().next();
                    if (units.containsKey(spot)) authorize(screen, false, spot);
                    break;
                case "privacy": authorize(screen, true, ""); break;
                case "revoke":
                    invalidate();
                    provider.revoke();
                    state = "off";
                    break;
                case "prepare":
                    if (!units.containsKey(spot) || book.pending()) break;
                    if (!allowed()) { failed(spot, "denied", false); break; }
                    if (cached != null && units.get(spot).equals(cachedUnit) && fresh()) break;
                    failures = 0;
                    prepare(spot);
                    break;
                case "watch":
                    if (units.containsKey(spot))
                        show(screen, spot, action.getLong("stamp"), action.getLong("basis"));
                    break;
                default: break;
            }
        } catch (JSONException | RuntimeException | LinkageError error) {
            if (ticket != null) finish(ticket, "failed");
            else {
                if (prompting) provider.revoke();
                prompting = form = false;
                invalidate();
                state = "error";
            }
        }
    }

    void acknowledged(boolean ok) {
        if (closed) return;
        if (!ok) {
            invalidate();
            state = outcome = "storage";
        } else {
            if ("storage".equals(state)) state = units.isEmpty() ? "disabled" : allowed() ? "idle" : "off";
            outcome = "credited";
        }
    }

    private static void release(RewardedProvider.Video video) {
        if (video == null) return;
        try { video.release(); } catch (RuntimeException | LinkageError ignored) {}
    }
    private void invalidate() {
        generation++;
        Consumer<Boolean> pending = boot;
        boot = null;
        if (pending != null) {
            try { provider.cancelInitialization(pending); } catch (RuntimeException | LinkageError ignored) {}
        }
        release(cached);
        cached = null;
        cachedUnit = null;
        loadedAt = 0;
    }
    private void authorize(Activity screen, boolean options, String spot) {
        invalidate();
        provider.revoke();
        failures = 0;
        if (!host.online()) { state = "offline"; return; }
        state = "privacy";
        prompting = true;
        form = false;
        final long seq = generation;
        RewardedProvider.Consent prompt = new RewardedProvider.Consent() {
            @Override public boolean current() {
                return !closed && prompting && seq == generation && (form || host.visible());
            }
            @Override public void showing() {
                if (!current() || form) return;
                form = true;
                checkForm(seq);
            }
            @Override public void complete(String result) {
                if (closed || !prompting || seq != generation) return;
                form = prompting = false;
                if (!options && "accepted".equals(result) && allowed()) {
                    state = "idle";
                    if (host.visible() && !book.pending()) {
                        prepare(spot);
                        return;
                    }
                } else {
                    provider.revoke();
                    switch (result) {
                        case "noOptions": case "privacyError": case "denied": case "timeout": case "off":
                            state = result;
                            break;
                        default: state = "denied";
                    }
                }
                host.changed();
            }
        };
        host.after(25_000, () -> {
            if (!form) prompt.complete("timeout");
        });
        provider.requestConsent(screen, prompt, options);
    }
    // Do not impose an artificial time limit on someone reading a consent form.
    private void checkForm(long seq) {
        host.after(12_000, () -> {
            if (closed || !prompting || !form || generation != seq) return;
            if (!host.visible() || !host.focused()) {
                checkForm(seq);
                return;
            }
            form = prompting = false;
            invalidate();
            provider.revoke();
            state = "timeout";
            host.changed();
        });
    }

    private void prepare(String spot) {
        if (!host.visible() || !allowed() || busy() || book.pending()
                || "loading".equals(state) || "initializing".equals(state)) return;
        invalidate();
        if (!host.online()) { failed(spot, "offline", false); return; }
        state = "initializing";
        host.changed();
        final long seq = generation;
        host.after(45_000, () -> {
            if (seq == generation && "initializing".equals(state)) failed(spot, "timeout", false);
        });
        boot = ok -> {
            if (closed || seq != generation || !"initializing".equals(state)) return;
            boot = null;
            if (!Boolean.TRUE.equals(ok)) failed(spot, "error", false);
            else if (!allowed()) failed(spot, "denied", false);
            else if (!host.visible()) failed(spot, "idle", false);
            else load(spot, seq);
        };
        try {
            provider.initialize(boot);
        } catch (RuntimeException | LinkageError unavailable) {
            if (seq == generation && "initializing".equals(state)) failed(spot, "error", false);
        }
    }

    private void load(String spot, long seq) {
        if (!host.online()) { failed(spot, "offline", false); return; }
        state = "loading";
        host.changed();
        host.after(35_000, () -> {
            if (seq == generation && "loading".equals(state)) failed(spot, "timeout", true);
        });
        String unit = units.get(spot);
        try {
            provider.load(unit, new RewardedProvider.Load() {
                @Override public void ready(RewardedProvider.Video video) {
                    if (closed || seq != generation || !"loading".equals(state)) {
                        if (video != cached && video != playing) release(video);
                        return;
                    }
                    if (video == null) { failed(RewardedProvider.Failure.OTHER); return; }
                    if (!allowed() || !host.online()) {
                        release(video);
                        RewardedAds.this.failed(spot, allowed() ? "offline" : "denied", false);
                        return;
                    }
                    failures = 0;
                    cached = video;
                    cachedUnit = unit;
                    loadedAt = host.elapsed();
                    state = "ready";
                    host.changed();
                    host.after(CACHE_MS, () -> {
                        if (seq == generation && cached != null)
                            RewardedAds.this.failed(spot, "expired", false);
                    });
                }
                @Override public void failed(RewardedProvider.Failure error) {
                    if (closed || seq != generation || !"loading".equals(state)) return;
                    if (error == RewardedProvider.Failure.NO_FILL) RewardedAds.this.failed(spot, "empty", true);
                    else if (error == RewardedProvider.Failure.NETWORK) RewardedAds.this.failed(spot, "offline", true);
                    else RewardedAds.this.failed(spot, "error", false);
                }
            });
        } catch (RuntimeException | LinkageError unavailable) {
            if (seq == generation && "loading".equals(state)) failed(spot, "error", false);
        }
    }

    private void failed(String spot, String reason, boolean retry) {
        invalidate();
        state = reason;
        host.changed();
        // Retries are bound to the original placement. Never autoplay.
        if (retry && ++failures <= 2) {
            long seq = generation;
            host.after(failures == 1 ? 30_000 : 120_000, () -> {
                if (seq == generation && host.visible() && !busy() && allowed() && host.online()) prepare(spot);
            });
        }
    }
    private boolean fresh() {
        long age = host.elapsed() - loadedAt;
        return age >= 0 && age < CACHE_MS;
    }
    private static int day(long now) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(now);
        return c.get(Calendar.YEAR) * 10000 + (c.get(Calendar.MONTH) + 1) * 100 + c.get(Calendar.DAY_OF_MONTH);
    }

    private void show(Activity screen, String spot, long stamp, long basis) throws JSONException {
        if (!allowed()) { failed(spot, "denied", false); return; }
        if (!host.online()) { failed(spot, "offline", false); return; }
        if (cached == null || !"ready".equals(state) || !units.get(spot).equals(cachedUnit)) return;
        if (!fresh()) { failed(spot, "expired", false); return; }
        long timestamp = host.now();
        final RewardBook.Ticket now = book.reserve(spot, stamp, basis, day(timestamp), timestamp);
        lastSpot = spot;
        if (now == null) { outcome = "limit"; return; }
        ticket = now;
        writingFailed = false;
        playing = cached;
        cached = null;
        cachedUnit = null;
        generation++;
        state = "showing";
        host.changed();
        // Only recover focus actually returned to the game, never close an SDK surface.
        host.after(15_000, () -> recover(now));
        playing.show(screen, new RewardedProvider.Playback() {
            private boolean reported;
            @Override public void opened() {
                if (ticket != now || closed || !"showing".equals(state)) return;
                state = "watching";
                host.changed();
            }
            @Override public void earned() {
                if (ticket != now || closed || now.earned) return;
                try {
                    if (book.earn(now, host.now())) host.trace("SDK earned receipt written");
                } catch (JSONException | IOException | RuntimeException unavailable) {
                    writingFailed = true;
                }
            }
            @Override public void dismissed() { finish(now, "skipped"); }
            @Override public void failed() { finish(now, "failed"); }
            @Override public void paid(long micros, String currency, int precision) {
                if (reported || ticket != now || closed || provider.testMode() || !allowed()
                        || micros < 0 || currency == null || !currency.matches("[A-Z]{3}")
                        || precision < 0 || precision > 3) return;
                reported = true;
                try {
                    revenue.onPaid(new AdRevenue(provider.name(), spot, micros, currency, precision));
                } catch (RuntimeException | LinkageError ignored) {
                    // Optional measurements cannot affect playback, the reward or the receipt.
                }
            }
        });
    }
    private void recover(RewardBook.Ticket previous) {
        if (previous != ticket || closed || !host.visible()) return;
        if (!host.focused()) {
            host.after(4_000, () -> recover(previous));
            return;
        }
        host.trace("foreground recovery");
        finish(previous, "watching".equals(state) ? "skipped" : "failed");
    }
    private void finish(RewardBook.Ticket previous, String reason) {
        if (ticket != previous) return;
        book.end(previous);
        ticket = null;
        release(playing);
        playing = null;
        if (closed) return;
        outcome = previous.earned ? "earned" : writingFailed ? "storage" : reason;
        state = "idle";
        host.changed();
    }

    void resumed() {
        if (closed) return;
        if (ticket != null) {
            RewardBook.Ticket previous = ticket;
            host.after(4_000, () -> recover(previous));
        } else if (cached != null && (!allowed() || !host.online() || !fresh())) {
            failed(null, !allowed() ? "denied" : !host.online() ? "offline" : "expired", false);
        }
    }
    void paused() {
        if (prompting && !form) {
            prompting = false;
            invalidate();
            provider.revoke();
            state = "off";
        }
    }
    void close() {
        if (closed) return;
        closed = true;
        invalidate();
        provider.revoke();
        if (ticket != null) book.end(ticket);
        ticket = null;
        release(playing);
        playing = null;
    }
}
