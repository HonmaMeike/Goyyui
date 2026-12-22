package io.github.honmameike.lasttrain;

import android.app.Activity;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

/** Store builds never load the GitHub updater or an APK installer. */
public final class UpdateBridge {
    UpdateBridge(Activity host, WebView view) {}
    @JavascriptInterface public boolean store() { return true; }
    void resumed() {}
    void close() {}
}
