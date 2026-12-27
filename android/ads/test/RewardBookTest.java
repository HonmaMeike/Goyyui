package io.github.honmameike.lasttrain;

import org.json.JSONObject;
import com.iab.gpp.encoder.GppModel;
import org.junit.Test;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.Assert.*;

/** Storage and callback invariants only. Actual ad playback runs on Android. */
public class RewardBookTest {
    private static final long NOW = 1797901200000L;
    private static final int DAY = 20261221;

    private static final class Memory implements RewardBook.Store {
        String data;
        boolean unavailable;
        public String read() { return data; }
        public void write(String json) throws IOException {
            if (unavailable) throw new IOException("No space");
            data = json;
        }
    }
    private static String policy() throws Exception {
        return new String(Files.readAllBytes(Path.of("../src/rewardPolicy.json")), "UTF-8");
    }

    @Test public void delayedOrDuplicateCallbacksAndRestart() throws Exception {
        Memory disk = new Memory();
        RewardBook book = new RewardBook(policy(), disk);
        RewardBook.Ticket first = book.reserve("daily", 0, 0, DAY, NOW);
        assertNotNull(first);
        assertNull(book.reserve("cabin", 0, 0, DAY, NOW));
        assertNull(disk.data);
        book.end(first);
        assertFalse(book.earn(first, NOW));
        assertNull(disk.data);
        RewardBook.Ticket ticket = book.reserve("daily", 0, 0, DAY, NOW);
        assertNotEquals(first.id, ticket.id);
        assertTrue(book.earn(ticket, NOW));
        assertFalse(book.earn(ticket, NOW));
        assertFalse(book.acknowledge(ticket.id));
        assertTrue(book.pending());
        RewardBook restored = new RewardBook(policy(), disk);
        assertTrue(restored.pending());
        assertNull(restored.reserve("cabin", 0, 0, DAY + 1, NOW + 86400000));
        assertFalse(restored.acknowledge(first.id));
        assertTrue(restored.acknowledge(ticket.id));
        assertFalse(restored.acknowledge(ticket.id));
        RewardBook again = new RewardBook(policy(), disk);
        assertFalse(again.pending());
        assertEquals(1, again.snapshot().getInt("total"));
        assertNull(again.reserve("daily", 0, 0, DAY, NOW + 5000000L));
        assertNull(again.reserve("daily", 0, 0, DAY - 1, NOW + 5000000L));
        assertNotNull(again.reserve("daily", 0, 0, DAY + 1, NOW + 86400000L));
    }

    @Test public void failuresNeverClaimOrDoubleCredit() throws Exception {
        Memory disk = new Memory();
        RewardBook book = new RewardBook(policy(), disk);
        RewardBook.Ticket order = book.reserve("defeat", NOW - 1, 0, DAY, NOW);
        assertNotNull(order);
        disk.unavailable = true;
        assertThrows(IOException.class, () -> book.earn(order, NOW));
        assertFalse(order.earned);
        assertEquals(0, book.snapshot().getInt("total"));
        disk.unavailable = false;
        assertTrue(book.earn(order, NOW));
        book.end(order);
        assertFalse(book.earn(order, NOW));
        disk.unavailable = true;
        assertThrows(IOException.class, () -> book.acknowledge(order.id));
        RewardBook restored = new RewardBook(policy(), disk);
        assertTrue(restored.pending());
        disk.unavailable = false;
        assertTrue(restored.acknowledge(order.id));
        assertNull(restored.reserve("defeat", NOW - 1, 0, DAY + 1, NOW + 86400000L));
        assertNotNull(restored.reserve("defeat", NOW + 1, 0, DAY + 1, NOW + 86400000L));
    }

    @Test public void amountCapsClockAndOldSaveReplay() throws Exception {
        Memory disk = new Memory();
        RewardBook book = new RewardBook(policy(), disk);
        for (String id : new String[]{"", "test", "placements", "__proto__"})
            assertNull(book.reserve(id, 0, 0, DAY, NOW));
        assertNull(book.reserve("daily", 0, 100000L, DAY, NOW));
        assertNull(book.reserve("daily", 1, 0, DAY, NOW));
        assertNull(book.reserve("offline", NOW + 1, 1000, DAY, NOW));
        assertNull(book.reserve("offline", NOW - 1, 0, DAY, NOW));
        assertNull(book.reserve("offline", NOW - 1, Long.MAX_VALUE, DAY, NOW));
        RewardBook.Ticket order = book.reserve("offline", NOW - 1, 990000, DAY, NOW);
        assertEquals(3600, order.reward.getInt("coins"));
        assertTrue(book.earn(order, NOW));
        book.end(order);
        assertTrue(book.acknowledge(order.id));
        assertNull(book.reserve("cabin", 0, 0, DAY, NOW - 1));
        assertNull(book.reserve("cabin", 0, 0, DAY, NOW + 89999));
        assertNull(book.reserve("offline", NOW, 500, DAY, NOW + 1799999));
        assertNull(book.reserve("offline", NOW - 1, 500, DAY, NOW + 1800000));
        assertNull(book.reserve("offline", NOW - 2, 500, DAY, NOW + 1800000));
        RewardBook.Ticket second = book.reserve("offline", NOW, 507, DAY, NOW + 1800000);
        assertEquals(253, second.reward.getInt("coins"));
    }

    @Test public void quotaDataComesFromTheSharedConfiguration() throws Exception {
        Memory disk = new Memory();
        JSONObject rules = new JSONObject(policy());
        rules.put("dailyLimit", 1);
        rules.getJSONObject("placements").getJSONObject("daily").put("enabled", false);
        RewardBook book = new RewardBook(rules.toString(), disk);
        assertNull(book.reserve("daily", 0, 0, DAY, NOW));
        RewardBook.Ticket order = book.reserve("cabin", 0, 0, DAY, NOW);
        assertEquals(1, order.reward.getInt("fuel"));
        assertTrue(book.earn(order, NOW));
        book.end(order);
        assertTrue(book.acknowledge(order.id));
        assertNull(book.reserve("workshop", 0, 0, DAY, NOW + 1800000));
        assertNotNull(book.reserve("workshop", 0, 0, DAY + 1, NOW + 86400000));
        rules.put("enabled", false);
        assertFalse(new RewardBook(rules.toString(), disk).enabled());
        disk.data = "bad";
        assertThrows(org.json.JSONException.class, () -> new RewardBook(policy(), disk));
    }

    @Test public void ambiguousOrNegativeConsentIsNotPermission() {
        String vendors = "0".repeat(754) + "1";
        assertTrue(PrivacyGate.permitted(true, false, false, "", "", ""));
        assertTrue(PrivacyGate.permitted(false, true, true, "1", vendors, ""));
        assertFalse(PrivacyGate.permitted(false, true, true, "0", vendors, ""));
        assertFalse(PrivacyGate.permitted(false, true, true, "1", "", ""));
        assertFalse(PrivacyGate.permitted(false, false, true, "1", vendors, ""));
        assertFalse(PrivacyGate.permitted(false, true, false, "", "", ""));
        assertFalse(PrivacyGate.permitted(true, false, false, "", "", "1YYN"));
    }

    @Test public void regionalOptOutAlwaysVetoesVideoRequests() {
        assertTrue(PrivacyGate.acceptsGpp(""));
        assertFalse(PrivacyGate.acceptsGpp("bad-signal"));
        assertFalse(PrivacyGate.acceptsGpp("a".repeat(33000)));
        GppModel signals = new GppModel();
        signals.setFieldValue(7, "SaleOptOut", 2);
        signals.setFieldValue(7, "SharingOptOut", 2);
        signals.setFieldValue(7, "TargetedAdvertisingOptOut", 2);
        assertTrue(PrivacyGate.acceptsGpp(signals.encode()));
        for (String key : new String[]{"SaleOptOut", "SharingOptOut", "TargetedAdvertisingOptOut"}) {
            signals.setFieldValue(7, key, 1);
            assertFalse(PrivacyGate.acceptsGpp(signals.encode()));
            signals.setFieldValue(7, key, 2);
        }
        signals.setFieldValue(8, "SharingOptOut", 1);
        assertFalse(PrivacyGate.acceptsGpp(signals.encode()));
        signals.setFieldValue(8, "SharingOptOut", 2);
        assertTrue(PrivacyGate.acceptsGpp(signals.encode()));
        signals.setFieldValue(8, "Gpc", true);
        assertFalse(PrivacyGate.acceptsGpp(signals.encode()));
        assertFalse(PrivacyGate.acceptsGpp(signals.encode() + "~unknown"));
    }

    @Test public void corruptReplayBarriersAndReceiptsNeverResetDailyLimits() throws Exception {
        Memory disk = new Memory();
        RewardBook book = new RewardBook(policy(), disk);
        RewardBook.Ticket ticket = book.reserve("defeat", NOW - 1, 0, DAY, NOW);
        assertTrue(book.earn(ticket, NOW + 1000));
        book.end(ticket);
        JSONObject original = book.snapshot();
        assertEquals(NOW, original.getJSONObject("pending").getLong("started"));
        for (String field : new String[]{"day", "total", "last", "counts", "times", "seen"}) {
            JSONObject broken = new JSONObject(original.toString());
            broken.put(field, field.matches("day|total|last") ? -1 : new JSONObject());
            disk.data = broken.toString();
            assertThrows(org.json.JSONException.class, () -> new RewardBook(policy(), disk));
            assertEquals(broken.toString(), disk.data);
        }
        for (String field : new String[]{"id", "spot", "stamp", "started", "reward"}) {
            JSONObject broken = new JSONObject(original.toString());
            broken.getJSONObject("pending").put(field, -1);
            disk.data = broken.toString();
            assertThrows(org.json.JSONException.class, () -> new RewardBook(policy(), disk));
        }
        disk.data = original.toString();
        assertTrue(new RewardBook(policy(), disk).acknowledge(ticket.id));
    }

    @Test public void restartAcrossSpotsAndMidnightPreservesHighWaterMarks() throws Exception {
        Memory disk = new Memory();
        int i = 0;
        for (String spot : RewardBook.SPOTS) {
            RewardBook book = new RewardBook(policy(), disk);
            long now = NOW + 120000L * i++;
            long stamp = spot.matches("offline|defeat") ? now - 1 : 0;
            RewardBook.Ticket ticket = book.reserve(spot, stamp, spot.equals("offline") ? 99 : 0, DAY, now);
            assertNotNull(ticket);
            assertTrue(book.earn(ticket, now + 500));
            assertTrue(new RewardBook(policy(), disk).acknowledge(ticket.id));
        }
        RewardBook full = new RewardBook(policy(), disk);
        assertNull(full.reserve("workshop", 0, 0, DAY, NOW + 6000000));
        long later = NOW + 86400000L;
        RewardBook.Ticket next = full.reserve("workshop", 0, 0, DAY + 1, later);
        assertTrue(full.earn(next, later + 1000));
        RewardBook restored = new RewardBook(policy(), disk);
        assertTrue(restored.acknowledge(next.id));
        assertEquals(1, restored.snapshot().getInt("total"));
        assertNull(restored.reserve("offline", NOW - 1, 99, DAY + 1, later + 5000000L));
    }
}
