package io.github.honmameike.lasttrain;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.UUID;

/**
 * Single-writer, one outstanding receipt. The game save is portable. This
 * device ledger, frequency counters and replay barriers never travel with it.
 * Only a qualified SDK callback may move a ticket into the durable outbox.
 */
final class RewardBook {
    interface Store {
        String read() throws IOException;
        void write(String json) throws IOException;
    }
    static final class Ticket {
        final String id = UUID.randomUUID().toString();
        final String spot;
        final long stamp;
        final int day;
        final long at;
        final JSONObject reward;
        boolean earned;
        private boolean ended;
        private Ticket(String spot, long stamp, int day, long at, JSONObject reward) {
            this.spot = spot;
            this.stamp = stamp;
            this.day = day;
            this.at = at;
            this.reward = reward;
        }
    }

    static final String[] SPOTS = {"offline", "daily", "workshop", "defeat", "cabin"};
    private final JSONObject policy;
    private final Store disk;
    private JSONObject book;
    private Ticket active;

    RewardBook(String rules, Store disk) throws JSONException, IOException {
        this.disk = disk;
        policy = new JSONObject(rules);
        check(policy);
        for (String key : SPOTS) {
            JSONObject item = rule(key);
            check(item);
            JSONObject grant = item.getJSONObject("reward");
            if ("offline".equals(key)) {
                if (item.getInt("percent") < 1 || item.getInt("percent") > 100 ||
                        item.getInt("coinCap") < 1 || item.getInt("coinCap") > 1000000 ||
                        grant.length() != 0) throw new JSONException("Invalid offline bonus");
            } else {
                int count = 0;
                for (String k : new String[] {"coins", "fuel", "repair", "alloy"}) {
                    if (!grant.has(k)) continue;
                    if (grant.getInt(k) < 1 || grant.getInt(k) > 1000000) throw new JSONException("Invalid amount");
                    count++;
                }
                if (count == 0 || count != grant.length()) throw new JSONException("Unknown reward");
            }
        }
        String raw = disk.read();
        if (raw == null) {
            book = new JSONObject().put("day", 0).put("total", 0).put("last", 0L)
                    .put("counts", new JSONObject()).put("times", new JSONObject()).put("seen", new JSONObject());
        } else {
            book = new JSONObject(raw);
            // Do not silently drop a damaged ledger and start paying again.
            verifyBook();
        }
    }
    private void verifyBook() throws JSONException {
        int day = book.getInt("day"), total = book.getInt("total");
        long last = book.getLong("last");
        JSONObject counts = book.getJSONObject("counts"), times = book.getJSONObject("times"),
                seen = book.getJSONObject("seen");
        // Only a successful earn or its acknowledgement creates a file.
        if (day < 1 || total < 1 || total > 100 || last < 1)
            throw new JSONException("Invalid quota");
        int sum = 0, entries = 0, timestamps = 0, stamps = 0;
        long newest = 0;
        for (String spot : SPOTS) {
            long at = 0;
            if (times.has(spot)) {
                at = times.getLong(spot);
                if (at <= 0 || at > last) throw new JSONException("Invalid time");
                newest = Math.max(newest, at);
                timestamps++;
            }
            if (counts.has(spot)) {
                int n = counts.getInt(spot);
                if (at <= 0 || n < 1 || n > total) throw new JSONException("Invalid count");
                sum += n;
                entries++;
            }
            if (at > 0 && ("offline".equals(spot) || "defeat".equals(spot))) {
                long stamp = seen.getLong(spot);
                if (stamp <= 0 || stamp > at) throw new JSONException("Invalid replay barrier");
                stamps++;
            }
        }
        if (sum != total || newest != last || entries != counts.length() ||
                timestamps != times.length() || stamps != seen.length())
            throw new JSONException("Inconsistent quota");
        if (!pending()) return;
        JSONObject item = book.getJSONObject("pending");
        String spot = item.getString("spot");
        if (!item.getString("id").matches("[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}") ||
                !counts.has(spot) || times.getLong(spot) != last ||
                item.getLong("stamp") != seen.optLong(spot) ||
                item.getLong("started") < 1 || item.getLong("started") > last)
            throw new JSONException("Inconsistent receipt");
        JSONObject grant = item.getJSONObject("reward");
        int fields = 0;
        for (String key : new String[]{"fuel", "repair", "alloy", "coins"}) {
            if (!grant.has(key)) continue;
            int amount = grant.getInt(key);
            if (amount < 1 || amount > 1000000) throw new JSONException("Invalid receipt");
            fields++;
        }
        if (fields == 0 || fields != grant.length()) throw new JSONException("Unknown receipt");
    }
    private static void check(JSONObject rules) throws JSONException {
        rules.getBoolean("enabled");
        int limit = rules.getInt("dailyLimit");
        int seconds = rules.getInt("cooldownSeconds");
        if (limit < 0 || limit > 100 || seconds < 0 || seconds > 604800)
            throw new JSONException("Invalid frequency policy");
    }
    private JSONObject rule(String key) throws JSONException {
        return policy.getJSONObject("placements").getJSONObject(key);
    }
    boolean enabled() { return policy.optBoolean("enabled") && policy.optInt("dailyLimit") > 0; }
    boolean enabled(String spot) throws JSONException {
        if (!enabled()) return false;
        for (String name : SPOTS) if (name.equals(spot)) {
            JSONObject item = rule(spot);
            return item.getBoolean("enabled") && item.getInt("dailyLimit") > 0;
        }
        return false;
    }
    boolean pending() { return book.has("pending"); }
    JSONObject snapshot() throws JSONException { return new JSONObject(book.toString()); }
    private boolean eligible(String key, long stamp, int day, long now) throws JSONException {
        if (!enabled() || pending() || active != null || day < book.getInt("day") ||
                now < book.getLong("last") || now <= 0) return false;
        if (!enabled(key)) return false;
        JSONObject rules = rule(key);
        boolean today = day == book.getInt("day");
        int count = today ? book.getJSONObject("counts").optInt(key) : 0;
        int total = today ? book.getInt("total") : 0;
        long last = book.getJSONObject("times").optLong(key);
        if (count >= rules.getInt("dailyLimit") || total >= policy.getInt("dailyLimit")) return false;
        if (book.getLong("last") > 0 && now - book.getLong("last") < policy.getInt("cooldownSeconds") * 1000L)
            return false;
        if (last > 0 && now - last < rules.getInt("cooldownSeconds") * 1000L) return false;
        if ("offline".equals(key) || "defeat".equals(key))
            return stamp > book.getJSONObject("seen").optLong(key) && stamp <= now;
        return stamp == 0;
    }
    Ticket reserve(String key, long stamp, long basis, int day, long now) throws JSONException {
        if (!eligible(key, stamp, day, now)) return null;
        JSONObject item = rule(key);
        JSONObject grant = new JSONObject(item.getJSONObject("reward").toString());
        if ("offline".equals(key)) {
            if (basis <= 0 || basis > 9007199254740991L) return null;
            long coins = Math.min(item.getInt("coinCap"), basis * item.getInt("percent") / 100);
            if (coins == 0) return null;
            grant.put("coins", coins);
        } else if (basis != 0) return null;
        active = new Ticket(key, stamp, day, now, grant);
        return active;
    }
    void end(Ticket ticket) {
        if (ticket != null && active == ticket) {
            ticket.ended = true;
            active = null;
        }
    }
    boolean earn(Ticket ticket, long now) throws IOException, JSONException {
        if (ticket == null || active != ticket || ticket.ended || ticket.earned || pending()) return false;
        JSONObject next = snapshot();
        if (ticket.day > next.getInt("day")) {
            next.put("day", ticket.day).put("total", 0).put("counts", new JSONObject());
        }
        long at = Math.max(now, ticket.at);
        next.put("last", at).put("total", next.getInt("total") + 1);
        JSONObject counts = next.getJSONObject("counts");
        counts.put(ticket.spot, counts.optInt(ticket.spot) + 1);
        next.getJSONObject("times").put(ticket.spot, at);
        if (ticket.stamp > 0) next.getJSONObject("seen").put(ticket.spot, ticket.stamp);
        next.put("pending", new JSONObject().put("id", ticket.id).put("spot", ticket.spot)
                .put("stamp", ticket.stamp).put("started", ticket.at).put("reward", ticket.reward));
        disk.write(next.toString());
        book = next;
        ticket.earned = true;
        return true;
    }
    boolean acknowledge(String id) throws IOException, JSONException {
        if (active != null || !pending() || !book.getJSONObject("pending").getString("id").equals(id)) return false;
        JSONObject next = snapshot();
        next.remove("pending");
        disk.write(next.toString());
        book = next;
        return true;
    }
}
