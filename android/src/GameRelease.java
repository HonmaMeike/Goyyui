package io.github.honmameike.lasttrain;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.regex.Pattern;

/** A single stable GitHub release. User input and release notes never supply a download URL. */
final class GameRelease {
    static final String WEB = "https://github.com/HonmaMeike/Goyyui/releases/";
    static final String API = "https://api.github.com/repos/HonmaMeike/Goyyui/releases/latest";
    private static final Pattern VERSION = Pattern.compile("(?:0|[1-9][0-9]{0,3})(?:\\.(?:0|[1-9][0-9]?)){2}");
    private static final int MAX_APK = 128 * 1024 * 1024;
    final String version, notes, digest;
    final int code;
    final long size;

    private GameRelease(String version, String notes, long size, String digest) throws JSONException {
        if (!VERSION.matcher(version).matches()) throw new JSONException("Invalid version");
        this.version = version;
        String[] parts = version.split("\\.");
        code = Integer.parseInt(parts[0]) * 10000 + Integer.parseInt(parts[1]) * 100 +
            Integer.parseInt(parts[2]);
        this.notes = notes.substring(0, Math.min(notes.length(), 16000));
        this.size = size;
        this.digest = digest;
    }

    // Only this signing generation accepts the Android asset. Old clients look
    // for the unsuffixed filename. Do not fall back to a preview or legacy key.
    private static String name(String version) { return "Last-Train-" + version + "-Android.apk"; }

    String url() { return WEB + "download/v" + version + "/" + name(version); }

    static GameRelease fromLatestPage(String location) throws JSONException {
        String prefix = WEB + "tag/v";
        if (location == null || !location.startsWith(prefix)) throw new JSONException("Invalid tag");
        return new GameRelease(location.substring(prefix.length()), "", 0, "");
    }

    GameRelease withChecksum(String text, long length) throws JSONException {
        String line = text.trim();
        if (line.length() < 64 || !line.substring(64).equals("  " + name(version)))
            throw new JSONException("Wrong checksum file");
        GameRelease result = new GameRelease(version, "", length, "sha256:" + line.substring(0, 64));
        if (!result.hasApk()) throw new JSONException("Invalid package metadata");
        return result;
    }

    static boolean allowedRedirect(URL url) {
        String host = url.getHost();
        return "https".equals(url.getProtocol()) && url.getUserInfo() == null &&
            (url.getPort() == -1 || url.getPort() == 443) && url.getRef() == null &&
            ("release-assets.githubusercontent.com".equals(host) ||
             "objects.githubusercontent.com".equals(host) || "github-releases.githubusercontent.com".equals(host));
    }

    boolean hasApk() {
        return size > 0 && size <= MAX_APK && digest.matches("sha256:[0-9a-f]{64}");
    }

    static GameRelease parse(JSONObject data) throws JSONException {
        String tag = data.getString("tag_name");
        if (!Boolean.FALSE.equals(data.opt("draft")) || !Boolean.FALSE.equals(data.opt("prerelease"))
                || !tag.startsWith("v")) throw new JSONException("Not a public release");
        String version = tag.substring(1);
        String body = data.opt("body") instanceof String ? data.getString("body") : "";
        GameRelease empty = new GameRelease(version, body, 0, "");
        JSONArray assets = data.optJSONArray("assets");
        if (assets == null) return empty;
        GameRelease match = null;
        for (int i = 0; i < assets.length(); i++) {
            JSONObject a = assets.optJSONObject(i);
            if (a == null || !name(version).equals(a.opt("name"))) continue;
            if (match != null || !"uploaded".equals(a.opt("state")) ||
                    !empty.url().equals(a.opt("browser_download_url")) ||
                    !(a.opt("size") instanceof Integer || a.opt("size") instanceof Long)) return empty;
            match = new GameRelease(version, body, a.getLong("size"), a.optString("digest", ""));
        }
        return match == null ? empty : match;
    }

    JSONObject summary() throws JSONException {
        return new JSONObject().put("version", version).put("notes", notes).put("size", size);
    }

    String cacheEntry() throws JSONException { return summary().put("digest", digest).toString(); }

    static GameRelease cached(String text) throws JSONException {
        JSONObject data = new JSONObject(text);
        GameRelease r = new GameRelease(data.getString("version"), data.getString("notes"),
            data.getLong("size"), data.getString("digest"));
        if (!r.hasApk()) throw new JSONException("Invalid package");
        return r;
    }

    @SuppressWarnings("deprecation")
    private static long versionOf(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    boolean newer(Context context) throws PackageManager.NameNotFoundException {
        return code > versionOf(context.getPackageManager().getPackageInfo(context.getPackageName(), 0));
    }

    @SuppressWarnings("deprecation")
    private static Signature[] signers(PackageInfo info) {
        if (Build.VERSION.SDK_INT < 28) return info.signatures;
        return info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners();
    }

    // Repeat the entire check just before opening the installer, even after a process restart.
    @SuppressWarnings("deprecation")
    boolean verify(Context context, File apk) throws IOException, NoSuchAlgorithmException,
            PackageManager.NameNotFoundException {
        if (!hasApk() || apk.length() != size) return false;
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        try (FileInputStream in = new FileInputStream(apk)) {
            byte[] buffer = new byte[65536];
            int n;
            while ((n = in.read(buffer)) != -1) sha.update(buffer, 0, n);
        }
        StringBuilder actual = new StringBuilder("sha256:");
        for (byte b : sha.digest()) {
            actual.append(Character.forDigit((b & 0xff) >>> 4, 16));
            actual.append(Character.forDigit(b & 15, 16));
        }
        if (!digest.equals(actual.toString())) return false;
        PackageManager pm = context.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES :
            PackageManager.GET_SIGNATURES;
        PackageInfo here = pm.getPackageInfo(context.getPackageName(), flags);
        PackageInfo next = pm.getPackageArchiveInfo(apk.getAbsolutePath(), flags);
        if (next == null || !context.getPackageName().equals(next.packageName) ||
                versionOf(next) != code || !version.equals(next.versionName) || code <= versionOf(here)) return false;
        Signature[] installed = signers(here), candidate = signers(next);
        return installed != null && candidate != null && installed.length == 1 && candidate.length == 1 &&
            MessageDigest.isEqual(installed[0].toByteArray(), candidate[0].toByteArray());
    }
}
