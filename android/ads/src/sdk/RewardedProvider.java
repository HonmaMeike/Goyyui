package io.github.honmameike.lasttrain;

import android.app.Activity;

import java.util.function.Consumer;

/**
 * Native SDK boundary, confined to the Android main thread. A provider receives
 * an allowlisted unit key, never a WebView, player profile, price or reward.
 * Loading must never present a video. Callbacks may outlive their request.
 */
interface RewardedProvider {
    String name();
    boolean testMode();
    boolean allowed();
    boolean options();
    void revoke();
    void requestConsent(Activity screen, Consent prompt, boolean optionsOnly);

    interface Consent {
        boolean current();
        void showing();
        void complete(String status);
    }

    void initialize(Consumer<Boolean> ready);
    void cancelInitialization(Consumer<Boolean> ready);
    void load(String unit, Load callback);

    enum Failure { NO_FILL, NETWORK, OTHER }
    interface Load {
        void ready(Video video);
        void failed(Failure error);
    }
    interface Video {
        void show(Activity screen, Playback callback);
        void release();
    }
    interface Playback {
        void opened();
        void earned();
        void dismissed();
        void failed();
        // Optional impression-level value. This is never evidence of a reward.
        void paid(long micros, String currency, int precision);
    }
}
