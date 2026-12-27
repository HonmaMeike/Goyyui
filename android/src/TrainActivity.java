package io.github.honmameike.lasttrain;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** An offline, single-origin player. The game has no arbitrary URL or filesystem API. */
public final class TrainActivity extends Activity {
    static final String GAME = "https://appassets.androidplatform.net/game/Rail.html";
    private static final int OPEN = 11, WRITE = 12, LIMIT = 193 * 1024;
    private static final int PEARL = 0xfffff2e2;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private WebView web;
    private UpdateBridge updates;
    private RewardPort rewards;
    private FrameLayout root;
    private int picking;
    private byte[] pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(PEARL);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets edges = insets.getInsets(
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        immersive();
        openGame();
    }

    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus && root != null) immersive();
    }

    // Cover only the real time needed to parse and start the local game.
    // Center-crop keeps the clock tower visible when the screen rotates.
    private FrameLayout platform() {
        FrameLayout panel = new FrameLayout(this);
        panel.setBackgroundColor(PEARL);
        try (InputStream stream = getAssets().open("rail-skyport.webp")) {
            ImageView sky = new ImageView(this);
            sky.setScaleType(ImageView.ScaleType.CENTER_CROP);
            sky.setImageBitmap(BitmapFactory.decodeStream(stream));
            panel.addView(sky, new FrameLayout.LayoutParams(-1, -1));
        } catch (IOException noArt) { /* The status below works on plain enamel too. */ }
        TextView caption = new TextView(this);
        caption.setGravity(Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        caption.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
            new int[]{Color.TRANSPARENT, 0x08491306, 0x27340e05, 0xca411707, 0xf02a1508}));
        int pad = Math.round(24 * getResources().getDisplayMetrics().density);
        caption.setPadding(pad, 0, pad, pad);
        caption.setTextColor(0xfffff0bd);
        caption.setShadowLayer(5, 0, 2, 0xff411509);
        caption.setTypeface(Typeface.DEFAULT_BOLD);
        caption.setTextSize(18);
        caption.setLineSpacing(0, 1.5f);
        caption.setText("末日列车 · 五境回响\n正在进入车站…");
        panel.addView(caption, new FrameLayout.LayoutParams(-1, -1));
        return panel;
    }

    private void openGame() {
        try {
            web = new WebView(this);
        } catch (RuntimeException missingWebView) {
            unavailable("请启用或更新 Android 系统 WebView，然后重新打开游戏。");
            return;
        }
        web.setBackgroundColor(PEARL);
        FrameLayout loading = platform();
        WebSettings settings = web.getSettings();
        // Only the signed, packaged Three.js game runs in this WebView.
        // All other documents and subframes are blocked below.
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setTextZoom(100);
        settings.setUseWideViewPort(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                if (request.isForMainFrame() && "GET".equals(request.getMethod())
                        && GAME.equals(request.getUrl().toString())) {
                    try {
                        WebResourceResponse document = new WebResourceResponse(
                            "text/html", "UTF-8", getAssets().open("Rail.html"));
                        document.setResponseHeaders(Collections.singletonMap("Content-Security-Policy",
                            "frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"));
                        return document;
                    } catch (IOException missing) { /* onPageFinished checks the game entry point. */ }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Offline", null,
                    new ByteArrayInputStream(new byte[0]));
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (view != web || !GAME.equals(url) || loading.getParent() == null) return;
                view.evaluateJavascript("typeof window.railBack === 'function'", result -> {
                    if (view != web || loading.getParent() == null) return;
                    root.removeView(loading);
                    loading.removeAllViews();
                    if (!"true".equals(result)) {
                        unavailable("无法打开离线游戏。请更新 Android 系统 WebView，并确认安装包完整。");
                    } else if (rewards != null) {
                        rewards.loaded();
                    }
                });
            }

            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                root.removeView(loading);
                root.removeView(view);
                if (web == view && updates != null) {
                    updates.close();
                    updates = null;
                }
                if (web == view && rewards != null) {
                    rewards.close();
                    rewards = null;
                }
                view.destroy();
                if (web == view) web = null;
                if (!isFinishing() && !isDestroyed()) {
                    new AlertDialog.Builder(TrainActivity.this).setTitle("列车已暂停")
                        .setMessage(detail.didCrash()
                            ? "游戏画面意外中断。请重新上车，若反复出现，请更新 Android 系统 WebView。"
                            : "系统已释放游戏画面。可以从上次自动保存的位置继续。")
                        .setPositiveButton("重新上车", (dialog, which) -> openGame())
                        .setNegativeButton("退出", (dialog, which) -> finish()).setCancelable(false).show();
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Documents(), "RailDevice");
        updates = new UpdateBridge(this, web);
        web.addJavascriptInterface(updates, "RailUpdates");
        rewards = new RewardPort(this, web);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.addView(loading, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(GAME);
    }

    private void unavailable(String text) {
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this).setTitle("末日列车").setMessage(text)
            .setPositiveButton("知道了", (d, w) -> finish()).setCancelable(false).show();
    }

    private void message(String text) {
        Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
    }

    private void goBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("typeof window.railBack === 'function' && window.railBack()", result -> {
            if (!"true".equals(result) && !isFinishing()) moveTaskToBack(true);
        });
    }

    // API 33+ uses the platform dispatcher registered in onCreate. Older
    // platforms need this fallback, including the SDK-only APK.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() {
        goBack();
    }

    @Override protected void onPause() {
        if (rewards != null) rewards.paused();
        if (web != null) {
            web.evaluateJavascript("window.railSuspend && window.railSuspend("
                + System.currentTimeMillis() + ")", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.railResume && window.railResume()", null);
            if (updates != null) updates.resumed();
            if (rewards != null) rewards.resumed();
        }
    }

    @Override protected void onDestroy() {
        io.shutdown();
        if (updates != null) updates.close();
        if (rewards != null) rewards.close();
        if (web != null) {
            root.removeView(web);
            web.removeJavascriptInterface("RailDevice");
            web.removeJavascriptInterface("RailUpdates");
            web.removeJavascriptInterface("RailRewards");
            web.removeJavascriptInterface("RailCargo");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    // Only the system document picker can supply a URI. There is no storage
    // permission, persistent URI grant, generic filesystem path or network I/O.
    private final class Documents {
        @JavascriptInterface public void pickSave() {
            runOnUiThread(() -> pick(OPEN, "*/*", null, null));
        }

        @JavascriptInterface public void saveFile(String name, String data) {
            if (name == null || data == null || name.length() > 96 || name.contains("/")
                    || name.contains("\\") || data.length() > 8 * 1024 * 1024) return;
            try {
                String mime;
                byte[] bytes;
                if (name.endsWith(".json") && data.length() <= LIMIT) {
                    mime = "application/json";
                    bytes = data.getBytes(StandardCharsets.UTF_8);
                    if (bytes.length > LIMIT) throw new IllegalArgumentException();
                } else {
                    if (name.endsWith(".png")) mime = "image/png";
                    else if (name.endsWith(".webp")) mime = "image/webp";
                    else return;
                    String prefix = "data:" + mime + ";base64,";
                    if (!data.startsWith(prefix)) return;
                    bytes = Base64.decode(data.substring(prefix.length()), Base64.DEFAULT);
                }
                runOnUiThread(() -> pick(WRITE, mime, name, bytes));
            } catch (IllegalArgumentException invalid) {
                runOnUiThread(() -> message("无法导出，请重试。"));
            }
        }
    }

    private void pick(int kind, String mime, String name, byte[] bytes) {
        if (web == null || !GAME.equals(web.getUrl()) || isFinishing()) return;
        if (picking != 0) return;
        Intent intent = new Intent(kind == OPEN ? Intent.ACTION_OPEN_DOCUMENT : Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType(mime);
        if (name != null) intent.putExtra(Intent.EXTRA_TITLE, name);
        picking = kind;
        pending = bytes;
        try {
            startActivityForResult(intent, kind);
        } catch (RuntimeException error) {
            pending = null;
            picking = 0;
            if (kind == OPEN) deliver(null);
            message("请启用系统文件选择器后重试。");
        }
    }

    private void deliver(String encoded) {
        if (web == null || !GAME.equals(web.getUrl())) return;
        // Only standard base64 from our bounded stream is sent to the game.
        String result = encoded == null ? "null" : "'" + encoded + "'";
        web.evaluateJavascript("window.railReceive && window.railReceive(" + result + ")", null);
    }

    @Override protected void onActivityResult(int kind, int result, Intent data) {
        super.onActivityResult(kind, result, data);
        if (kind != picking || (kind != OPEN && kind != WRITE)) return;
        byte[] export = pending;
        pending = null;
        picking = 0;
        Uri uri = data == null ? null : data.getData();
        if (result != RESULT_OK || uri == null || !"content".equals(uri.getScheme())) {
            if (kind == OPEN) deliver(null);
            return;
        }
        io.execute(() -> {
            try {
                if (kind == WRITE) {
                    try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                        if (out == null) throw new IOException();
                        out.write(export);
                    }
                    runOnUiThread(() -> message("已保存到所选位置"));
                } else {
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    try (InputStream in = getContentResolver().openInputStream(uri)) {
                        if (in == null) throw new IOException();
                        byte[] block = new byte[4096];
                        int n;
                        while ((n = in.read(block)) != -1) {
                            if (n + bytes.size() > LIMIT) throw new IOException();
                            bytes.write(block, 0, n);
                        }
                    }
                    String encoded = Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP);
                    runOnUiThread(() -> deliver(encoded));
                }
            } catch (IOException | RuntimeException error) {
                runOnUiThread(() -> {
                    if (kind == OPEN) deliver(null);
                    message(kind == OPEN ? "无法读取，请选择游戏导出的 JSON 存档。" : "保存失败，请重试。");
                });
            }
        });
    }
}
