package io.github.honmameike.lasttrain;

import android.webkit.WebView;

/** Default (SDK-free) build: no advertising bridge or network initialization. */
final class RewardPort {
    RewardPort(TrainActivity host, WebView view) {}
    void loaded() {}
    void resumed() {}
    void paused() {}
    void close() {}
}
