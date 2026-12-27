package io.github.honmameike.lasttrain;

import android.app.Activity;

import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;
import java.util.function.Consumer;

import static org.junit.Assert.*;

/**
 * Contract and ordering tests only. No network, Google identifiers, requests,
 * ad surfaces or accounting. Actual SDK behavior is checked on Android.
 */
public class RewardedAdsTest {
    private static final class Timer {
        long at;
        Runnable call;
        Timer(long at, Runnable call) { this.at = at; this.call = call; }
    }

    private static final class Clock implements RewardedAds.Host {
        boolean visible = true, focused = true, online = true;
        long elapsed;
        final PriorityQueue<Timer> timers = new PriorityQueue<>(Comparator.comparingLong(t -> t.at));
        public boolean visible() { return visible; }
        public boolean focused() { return focused; }
        public boolean online() { return online; }
        public long now() { return 1797901200000L + elapsed; }
        public long elapsed() { return elapsed; }
        public void after(long ms, Runnable task) { timers.add(new Timer(elapsed + ms, task)); }
        public void changed() {}
        public void trace(String event) {}
        void advance(long ms) {
            long end = elapsed + ms;
            while (!timers.isEmpty() && timers.peek().at <= end) {
                Timer timer = timers.remove();
                elapsed = timer.at;
                timer.call.run();
            }
            elapsed = end;
        }
    }

    private static final class Disk implements RewardBook.Store {
        String data;
        boolean full;
        int writes;
        public String read() { return data; }
        public void write(String json) throws IOException {
            if (full) throw new IOException("Full");
            data = json;
            writes++;
        }
    }

    private static final class Port implements RewardedProvider {
        boolean allowed, optionsOnly;
        Consent prompt;
        Consumer<Boolean> init;
        Load loading;
        final List<String> routes = new ArrayList<>();
        public String name() { return "contract"; }
        public boolean testMode() { return true; }
        public boolean allowed() { return allowed; }
        public boolean options() { return false; }
        public void revoke() { allowed = false; }
        public void requestConsent(Activity screen, Consent request, boolean optionsOnly) {
            prompt = request;
            this.optionsOnly = optionsOnly;
        }
        public void initialize(Consumer<Boolean> callback) { init = callback; }
        public void cancelInitialization(Consumer<Boolean> callback) {
            if (init == callback) init = null;
        }
        public void load(String unit, Load callback) {
            routes.add(unit);
            loading = callback;
        }
        void accept() {
            assertTrue(prompt.current());
            allowed = true;
            prompt.complete("accepted");
        }
    }

    private static final class Handle implements RewardedProvider.Video {
        RewardedProvider.Playback listener;
        int releases;
        public void show(Activity screen, RewardedProvider.Playback onEvent) {
            assertNull(listener);
            assertEquals(0, releases);
            listener = onEvent;
        }
        public void release() { releases++; }
    }

    private final Clock clock = new Clock();
    private final Disk disk = new Disk();
    private final Port port = new Port();
    private RewardBook book;
    private RewardedAds ads;
    private String policy;
    private JSONObject routes;
    private int measurements;

    @Before public void setUp() throws Exception {
        policy = new String(Files.readAllBytes(Path.of("../src/rewardPolicy.json")), "UTF-8");
        routes = new JSONObject().put("daily", "common-key").put("cabin", "common-key")
                .put("workshop", "workshop-key").put("arbitrary", "unknown-key");
        book = new RewardBook(policy, disk);
        ads = new RewardedAds(clock, book, port, routes, event -> measurements++);
    }
    private void send(String command, String spot) throws Exception {
        ads.request(null, new JSONObject().put("kind", command).put("spot", spot)
                .put("stamp", 0).put("basis", 0));
    }
    private JSONObject status() throws Exception {
        JSONObject status = new JSONObject();
        ads.status(status);
        assertFalse(status.toString().contains("-key"));
        return status;
    }
    private List<String> spots(String field) throws Exception {
        org.json.JSONArray names = status().getJSONArray(field);
        List<String> result = new ArrayList<>();
        for (int i = 0; i < names.length(); i++) result.add(names.getString(i));
        return result;
    }
    private void state(String expected) throws Exception {
        assertEquals(expected, status().getString("state"));
    }
    private void start(String spot) throws Exception {
        send("authorize", spot);
        port.accept();
        state("initializing");
        port.init.accept(true);
        state("loading");
    }
    private Handle ready() throws Exception {
        Handle handle = new Handle();
        port.loading.ready(handle);
        state("ready");
        return handle;
    }
    private Handle play(String spot) throws Exception {
        start(spot);
        Handle handle = ready();
        send("watch", spot);
        assertTrue(ads.playing());
        assertNotNull(handle.listener);
        return handle;
    }

    @Test public void routeByRequestedSpotAndNeverPlayAfterPreparing() throws Exception {
        assertEquals(List.of("daily", "workshop", "cabin"), spots("placements"));
        send("authorize", "arbitrary");
        send("authorize", "offline");
        assertNull(port.prompt);
        start("");
        assertEquals(List.of("common-key"), port.routes);
        Handle first = ready();
        assertEquals(List.of("daily", "cabin"), spots("readyFor"));
        send("prepare", "cabin");
        send("watch", "workshop");
        assertNull(first.listener);
        assertEquals(0, first.releases);
        send("prepare", "workshop");
        assertEquals(1, first.releases);
        port.init.accept(true);
        Handle second = ready();
        assertNull(second.listener);
        assertEquals(List.of("common-key", "workshop-key"), port.routes);
        assertEquals(List.of("workshop"), spots("readyFor"));
        send("watch", "daily");
        assertNull(second.listener);
        send("watch", "workshop");
        send("watch", "workshop");
        send("revoke", "");
        assertTrue(ads.busy());
        second.listener.failed();
        assertEquals(1, second.releases);
        assertEquals("failed", status().getString("outcome"));
        assertEquals("workshop", status().getString("outcomeSpot"));
        assertNull(disk.data);
    }

    @Test public void noPlacementNoPermissionOrNetworkRequests() throws Exception {
        JSONObject disabled = new JSONObject(policy).put("enabled", false);
        ads = new RewardedAds(clock, new RewardBook(disabled.toString(), disk), port, routes, AdRevenue.NONE);
        send("authorize", "");
        state("disabled");
        assertNull(port.prompt);
        assertEquals(0, status().getJSONArray("placements").length());
        JSONObject some = new JSONObject(policy);
        some.getJSONObject("placements").getJSONObject("daily").put("dailyLimit", 0);
        ads = new RewardedAds(clock, new RewardBook(some.toString(), disk), port, routes, AdRevenue.NONE);
        send("authorize", "daily");
        assertNull(port.prompt);
        start("");
        assertEquals(List.of("workshop-key"), port.routes);
    }

    @Test public void consentIsRevocableAndOptionsCannotOptIn() throws Exception {
        clock.focused = false;
        send("authorize", "daily");
        assertNull(port.prompt);
        clock.focused = true;
        clock.online = false;
        send("authorize", "daily");
        state("offline");
        assertNull(port.prompt);
        clock.online = true;
        send("authorize", "daily");
        port.prompt.complete("denied");
        state("denied");
        send("privacy", "");
        assertTrue(port.optionsOnly);
        port.accept();
        assertFalse(port.allowed);
        assertNull(port.init);
        start("cabin");
        Handle handle = ready();
        send("revoke", "");
        state("off");
        assertFalse(port.allowed);
        assertEquals(1, handle.releases);
        send("watch", "cabin");
        assertNull(handle.listener);
    }

    @Test public void stalePromptsAndLateInitializationCannotLoad() throws Exception {
        send("authorize", "daily");
        RewardedProvider.Consent first = port.prompt;
        clock.advance(25_000);
        state("timeout");
        assertFalse(first.current());
        send("authorize", "daily");
        first.complete("accepted");
        state("privacy");
        assertNull(port.init);
        port.accept();
        Consumer<Boolean> late = port.init;
        clock.advance(45_000);
        assertNull(port.init);
        late.accept(true);
        state("timeout");
        assertTrue(port.routes.isEmpty());
        send("prepare", "daily");
        port.init.accept(false);
        state("error");
        assertTrue(port.routes.isEmpty());
    }

    @Test public void backgroundDuringConsentDoesNotStartAnAd() throws Exception {
        send("authorize", "daily");
        RewardedProvider.Consent pending = port.prompt;
        clock.visible = false;
        ads.paused();
        assertFalse(pending.current());
        pending.complete("accepted");
        state("off");
        clock.visible = true;
        send("authorize", "daily");
        port.prompt.showing();
        clock.focused = false;
        clock.advance(125_000);
        assertTrue(port.prompt.current());
        assertTrue(ads.busy());
        clock.focused = true;
        clock.advance(12_000);
        state("timeout");
        assertFalse(ads.busy());
        assertNull(port.init);
    }

    @Test public void boundedBackoffAndLateLoadCannotStealNewRoute() throws Exception {
        start("workshop");
        RewardedProvider.Load late = port.loading;
        clock.advance(35_000);
        state("timeout");
        clock.advance(29_999);
        assertEquals(1, port.routes.size());
        clock.advance(1);
        port.init.accept(true);
        port.loading.failed(RewardedProvider.Failure.NO_FILL);
        state("empty");
        clock.advance(119_999);
        state("empty");
        clock.advance(1);
        port.init.accept(true);
        port.loading.failed(RewardedProvider.Failure.NETWORK);
        clock.advance(300_000);
        state("offline");
        assertEquals(List.of("workshop-key", "workshop-key", "workshop-key"), port.routes);
        send("prepare", "daily");
        port.init.accept(true);
        Handle stale = new Handle();
        late.ready(stale);
        late.failed(RewardedProvider.Failure.NO_FILL);
        assertEquals(1, stale.releases);
        state("loading");
        Handle handle = ready();
        port.loading.ready(handle);
        assertEquals(0, handle.releases);
        assertNull(handle.listener);
        clock.advance(50 * 60_000);
        state("expired");
        assertEquals(1, handle.releases);
        assertNull(disk.data);
    }

    @Test public void revokeWhileLoadingOrDisconnectedInvalidatesCache() throws Exception {
        start("daily");
        send("revoke", "");
        Handle stale = new Handle();
        port.loading.ready(stale);
        assertEquals(1, stale.releases);
        state("off");
        start("cabin");
        Handle cached = ready();
        clock.online = false;
        ads.resumed();
        state("offline");
        assertEquals(1, cached.releases);
        clock.online = true;
        send("watch", "cabin");
        assertFalse(ads.playing());
        assertNull(cached.listener);
        assertNull(disk.data);
    }

    @Test public void earlyCloseValueAndDelayedEventsNeverQualify() throws Exception {
        Handle first = play("daily");
        first.listener.paid(0, "USD", 0);
        first.listener.opened();
        state("watching");
        assertEquals(0, measurements);
        assertNull(disk.data);
        first.listener.dismissed();
        assertEquals("skipped", status().getString("outcome"));
        Handle second = play("daily");
        first.listener.earned();
        first.listener.failed();
        first.listener.dismissed();
        assertTrue(ads.busy());
        assertNull(disk.data);
        second.listener.failed();
        second.listener.earned();
        assertNull(disk.data);
        assertEquals(1, first.releases);
        assertEquals(1, second.releases);
    }

    @Test public void duplicateEarnAndRestartLeaveExactlyOneReceipt() throws Exception {
        Handle video = play("cabin");
        video.listener.earned();
        video.listener.earned();
        assertTrue(book.pending());
        assertEquals(1, disk.writes);
        JSONObject receipt = book.snapshot().getJSONObject("pending");
        assertEquals("cabin", receipt.getString("spot"));
        assertEquals(250, receipt.getJSONObject("reward").getInt("coins"));
        String id = receipt.getString("id");
        assertFalse(book.acknowledge(id));
        video.listener.dismissed();
        video.listener.failed();
        video.listener.earned();
        assertEquals("earned", status().getString("outcome"));
        send("prepare", "workshop");
        state("idle");
        assertEquals(1, disk.writes);
        ads.close();
        RewardBook restart = new RewardBook(policy, disk);
        assertTrue(restart.pending());
        assertTrue(restart.acknowledge(id));
        assertFalse(restart.acknowledge(id));
        assertEquals(1, restart.snapshot().getInt("total"));
        assertEquals(2, disk.writes);
    }

    @Test public void midnightRenewsAvailabilityButNotReceiptsOrCooldowns() throws Exception {
        Calendar midnight = Calendar.getInstance();
        midnight.clear();
        midnight.set(2026, Calendar.DECEMBER, 26, 0, 0, 0);
        clock.elapsed = midnight.getTimeInMillis() - clock.now() - 10_000;
        Handle first = play("daily");
        clock.advance(11_000);
        first.listener.earned();
        first.listener.dismissed();
        JSONObject before = book.snapshot();
        assertEquals(20261225, before.getInt("day")); // charged to the start of the attempt
        String id = before.getJSONObject("pending").getString("id");
        ads.close();

        book = new RewardBook(policy, disk);
        assertTrue(book.acknowledge(id));
        assertFalse(book.acknowledge(id));
        ads = new RewardedAds(clock, book, port, routes, AdRevenue.NONE);
        start("daily");
        Handle next = ready();
        send("watch", "daily");
        assertEquals("limit", status().getString("outcome"));
        assertNull(next.listener);
        clock.advance(90_001);
        assertNull(next.listener); // no automatic playback when cooldown ends
        send("watch", "daily");
        assertTrue(ads.playing());
        next.listener.dismissed();
        first.listener.earned();
        assertEquals(1, book.snapshot().getInt("total"));
        assertFalse(book.pending());
        assertEquals(2, disk.writes);
    }

    @Test public void recoveryWaitsUntilTheGameRegainsFocus() throws Exception {
        Handle video = play("daily");
        video.listener.opened();
        clock.visible = clock.focused = false;
        ads.paused();
        clock.advance(120_000);
        assertTrue(ads.playing());
        clock.visible = true;
        ads.resumed();
        clock.advance(8_000);
        assertTrue(ads.playing());
        clock.focused = true;
        clock.advance(4_000);
        assertFalse(ads.playing());
        assertEquals("skipped", status().getString("outcome"));
        video.listener.earned();
        assertNull(disk.data);
    }

    @Test public void failedStorageAndClosedHostCannotClaimSuccess() throws Exception {
        disk.full = true;
        Handle first = play("daily");
        first.listener.earned();
        first.listener.dismissed();
        assertEquals("storage", status().getString("outcome"));
        assertFalse(book.pending());
        disk.full = false;
        Handle second = play("daily");
        ads.close();
        ads.close();
        second.listener.earned();
        second.listener.dismissed();
        clock.advance(60 * 60_000);
        assertNull(disk.data);
        assertEquals(1, second.releases);
    }
}
