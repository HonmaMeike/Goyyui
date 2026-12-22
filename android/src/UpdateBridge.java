package io.github.honmameike.lasttrain;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** No caller-controlled URL, path, package, install intent or executable script. */
public final class UpdateBridge {
    // One writer per process, including when a WebView is recreated mid-download.
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();
    private static final String PENDING = "verified";
    private final Activity host;
    private final WebView view;
    private final SharedPreferences cache;
    private final File partial, verified;
    private volatile boolean closed, busy, downloading, cancelled;
    private volatile HttpURLConnection connection;
    private volatile GameRelease offer, ready;

    UpdateBridge(Activity host, WebView view) {
        this.host = host;
        this.view = view;
        cache = host.getSharedPreferences("updates", Context.MODE_PRIVATE);
        partial = new File(host.getCacheDir(), "Last-Train-incoming.apk");
        verified = UpdateProvider.file(host);
    }

    private boolean active() {
        return !closed && !host.isFinishing() && !host.isDestroyed() && TrainActivity.GAME.equals(view.getUrl());
    }

    private boolean permitted() {
        return host.getPackageManager().canRequestPackageInstalls();
    }

    private void emit(String state, GameRelease release, long received, String error) {
        if (closed) return;
        try {
            JSONObject data = release != null ? release.summary() : new JSONObject();
            data.put("state", state);
            if (error != null) data.put("error", error);
            if ("downloading".equals(state)) data.put("received", received);
            if ("ready".equals(state)) data.put("permission", permitted());
            String encoded = Base64.encodeToString(data.toString().getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
            host.runOnUiThread(() -> {
                if (active()) view.evaluateJavascript("window.railUpdate && window.railUpdate('" + encoded + "')", null);
            });
        } catch (JSONException impossible) { throw new IllegalStateException(impossible); }
    }

    // Let the active job release its connection and busy flag before enabling
    // another action in JS. Progress notifications can be sent immediately.
    private void send(String state, GameRelease release) {
        if ("checking".equals(state) || "verifying".equals(state) || !busy)
            emit(state, release, 0, null);
        else IO.execute(() -> emit(state, release, 0, null));
    }

    private void fail(String error) { IO.execute(() -> emit("error", null, 0, error)); }

    private static final class Failure extends IOException {
        Failure(String reason) { super(reason); }
    }

    private interface Job { void run() throws Exception; }

    private synchronized void start(boolean transfer, Job job) {
        if (closed || busy) return;
        busy = true;
        cancelled = false;
        downloading = transfer;
        IO.execute(() -> {
            try {
                if (!closed) job.run();
            } catch (Exception problem) {
                if (cancelled) send("cancelled", null);
                else if (problem instanceof Failure) fail(problem.getMessage());
                else if (problem instanceof JSONException) fail("invalid");
                else fail(problem instanceof IOException ? "offline" : "verify");
            } finally {
                disconnect();
                if (transfer) partial.delete();
                downloading = false;
                busy = false;
            }
        });
    }

    private void clearCache() {
        ready = null;
        cache.edit().remove(PENDING).apply();
        verified.delete();
    }

    @JavascriptInterface public boolean restore() {
        boolean pending = cache.contains(PENDING);
        if (!pending) {
            IO.execute(() -> {
                partial.delete();
                if (!cache.contains(PENDING)) verified.delete();
            });
            return false;
        }
        start(false, () -> {
            partial.delete();
            GameRelease release;
            try {
                release = GameRelease.cached(cache.getString(PENDING, ""));
                if (!release.newer(host) || !verified.isFile()) {
                    clearCache();
                    send("idle", null);
                    return;
                }
            } catch (JSONException invalid) {
                clearCache();
                throw new Failure("verify");
            }
            send("verifying", release);
            validate(release, verified);
            ready = release;
            send("ready", release);
        });
        return true;
    }

    @JavascriptInterface public void check() {
        if (ready != null) { send("ready", ready); return; }
        start(false, () -> {
            offer = null;
            send("checking", null);
            GameRelease release;
            try {
                release = latest();
            } catch (IOException unavailable) {
                if (unavailable instanceof Failure && !"limit".equals(unavailable.getMessage())) throw unavailable;
                disconnect();
                try {
                    release = publishedTag();
                } catch (IOException offline) {
                    if (offline instanceof Failure) throw offline;
                    throw unavailable;
                }
            }
            if (!release.newer(host)) send("current", release);
            else if (!release.hasApk()) send("missing", release);
            else if (host.getPackageName().endsWith(".preview")) fail("preview");
            else {
                offer = release;
                send("available", release);
            }
        });
    }

    private void disconnect() {
        HttpURLConnection current = connection;
        connection = null;
        if (current != null) current.disconnect();
    }

    private HttpURLConnection connect(URL url, boolean metadata) throws IOException {
        if (closed || cancelled) throw new IOException();
        HttpURLConnection request = (HttpURLConnection) url.openConnection();
        connection = request;
        request.setInstanceFollowRedirects(false);
        request.setUseCaches(false);
        request.setConnectTimeout(9000);
        request.setReadTimeout(15000);
        request.setRequestProperty("User-Agent", "LastTrain-Android");
        request.setRequestProperty("Accept", metadata ? "application/vnd.github+json" : "application/octet-stream");
        request.setRequestProperty("Accept-Encoding", "identity");
        return request;
    }

    private GameRelease latest() throws IOException, JSONException {
        HttpURLConnection request = connect(new URL(GameRelease.API), true);
        int status = request.getResponseCode();
        if (status == 403 || status == 429) throw new Failure("limit");
        if (status != 200) throw new IOException();
        return GameRelease.parse(new JSONObject(readText(request, 512 * 1024)));
    }

    // Shared connections can exhaust GitHub's unauthenticated API quota.
    // Use the stable release redirect and its exact, published .sha256 file.
    // The APK request is HEAD-only until the user actually chooses Download.
    private GameRelease publishedTag() throws Exception {
        HttpURLConnection page = connect(new URL(GameRelease.WEB + "latest"), false);
        page.setRequestProperty("Accept", "text/html");
        int status = page.getResponseCode();
        if (status != 302 && status != 307) throw new IOException();
        GameRelease release = GameRelease.fromLatestPage(page.getHeaderField("Location"));
        disconnect();
        if (!release.newer(host)) return release;
        String hash = readText(asset(release, true, false), 256);
        disconnect();
        long length = asset(release, false, true).getContentLengthLong();
        return release.withChecksum(hash, length);
    }

    private String readText(HttpURLConnection request, int max) throws IOException {
        if (request.getContentLengthLong() > max) throw new Failure("invalid");
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (InputStream input = request.getInputStream()) {
            int n;
            byte[] buffer = new byte[8192];
            while ((n = input.read(buffer)) != -1) {
                if (closed || bytes.size() + n > max) throw new Failure("invalid");
                bytes.write(buffer, 0, n);
            }
        }
        return bytes.toString("UTF-8");
    }

    private HttpURLConnection asset(GameRelease release, boolean checksum, boolean head) throws IOException {
        URL url = new URL(release.url() + (checksum ? ".sha256" : ""));
        for (int i = 0; i < 4; i++) {
            HttpURLConnection request = connect(url, false);
            if (head) request.setRequestMethod("HEAD");
            int status = request.getResponseCode();
            if (status == 200) return request;
            if (status != 301 && status != 302 && status != 303 && status != 307 && status != 308)
                throw new IOException();
            String next = request.getHeaderField("Location");
            disconnect();
            if (next == null) throw new Failure("invalid");
            url = new URL(next);
            if (!GameRelease.allowedRedirect(url)) throw new Failure("invalid");
        }
        throw new Failure("invalid");
    }

    private void validate(GameRelease release, File file) throws Failure {
        try {
            if (release.verify(host, file)) return;
        } catch (Exception badPackage) { /* Fail closed even on a PackageManager error. */ }
        clearCache();
        throw new Failure("verify");
    }

    @JavascriptInterface public void download() {
        GameRelease release = offer;
        if (release == null || ready != null) return;
        start(true, () -> {
            partial.delete();
            if (host.getCacheDir().getUsableSpace() < release.size + 4 * 1024 * 1024)
                throw new Failure("space");
            HttpURLConnection request = asset(release, false, false);
            long length = request.getContentLengthLong();
            if (length >= 0 && length != release.size) throw new Failure("verify");
            long count = 0, last = 0;
            try (InputStream in = request.getInputStream(); FileOutputStream out = new FileOutputStream(partial)) {
                byte[] buffer = new byte[65536];
                int n;
                while ((n = in.read(buffer)) != -1) {
                    if (cancelled || closed) throw new IOException();
                    if ((count += n) > release.size) throw new Failure("verify");
                    out.write(buffer, 0, n);
                    long now = SystemClock.elapsedRealtime();
                    if (now - last >= 200 || count == release.size) {
                        emit("downloading", null, count, null);
                        last = now;
                    }
                }
            }
            downloading = false;
            if (cancelled || closed) throw new IOException();
            if (count != release.size) throw new Failure("verify");
            send("verifying", release);
            validate(release, partial);
            if (!partial.renameTo(verified)) throw new Failure("space");
            cache.edit().putString(PENDING, release.cacheEntry()).apply();
            offer = null;
            ready = release;
            send("ready", release);
        });
    }

    @JavascriptInterface public void cancel() {
        if (!downloading) return;
        cancelled = true;
        HttpURLConnection current = connection;
        if (current != null) new Thread(current::disconnect, "Cancel update").start();
    }

    @JavascriptInterface public void discard() {
        if (ready == null) return;
        start(false, () -> {
            clearCache();
            send("discarded", null);
        });
    }

    private void launch(Intent intent, boolean installer) {
        if (!active()) return;
        try {
            host.startActivity(intent);
        } catch (RuntimeException unavailable) {
            if (installer) fail("install");
            else Toast.makeText(host, "请使用浏览器访问 GitHub 发布页。", Toast.LENGTH_SHORT).show();
        }
    }

    @JavascriptInterface public void openPage() {
        host.runOnUiThread(() -> launch(new Intent(Intent.ACTION_VIEW, Uri.parse(GameRelease.WEB + "latest")), false));
    }

    @JavascriptInterface public void allowInstall() {
        host.runOnUiThread(() -> {
            if (ready == null || busy || !active()) return;
            if (permitted()) { send("ready", ready); return; }
            launch(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + host.getPackageName())), true);
        });
    }

    @JavascriptInterface public void install() {
        GameRelease release = ready;
        if (release == null) return;
        if (!permitted()) { send("ready", release); return; }
        start(false, () -> {
            send("verifying", release);
            validate(release, verified);
            host.runOnUiThread(() -> {
                if (!active() || ready != release) return;
                send("ready", release);
                if (permitted() && host.hasWindowFocus()) {
                    launch(new Intent(Intent.ACTION_VIEW)
                        .setDataAndType(UpdateProvider.uri(host), UpdateProvider.APK)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), true);
                }
            });
        });
    }

    // Returning from Settings or cancelling the system prompt never initiates installation.
    void resumed() {
        if (ready != null && !busy) send("ready", ready);
    }

    void close() {
        closed = true;
        cancel();
    }
}
