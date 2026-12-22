package io.github.honmameike.lasttrain;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

/** Process-wide initialization gate. Operations on this gate run on the main looper. */
final class AdsRuntime {
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final List<Consumer<Boolean>> waiting = new ArrayList<>();
    private static boolean starting, started;

    private static void complete(boolean ok) {
        starting = false;
        started = ok;
        List<Consumer<Boolean>> callbacks = new ArrayList<>(waiting);
        waiting.clear();
        for (Consumer<Boolean> cb : callbacks) cb.accept(ok);
    }
    static void cancel(Consumer<Boolean> cb) { waiting.remove(cb); }
    static void start(Context app, Consumer<Boolean> callback) {
        if (started) {
            callback.accept(true);
            return;
        }
        waiting.add(callback);
        if (starting) return;
        starting = true;
        try {
            MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                    .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
                    .setPublisherPrivacyPersonalizationState(
                            RequestConfiguration.PublisherPrivacyPersonalizationState.DISABLED)
                    .build());
            MobileAds.disableMediationAdapterInitialization(app);
            new Thread(() -> {
                try {
                    MobileAds.putPublisherFirstPartyIdEnabled(false);
                    MobileAds.initialize(app, status -> MAIN.post(() -> complete(true)));
                } catch (RuntimeException | LinkageError unavailable) {
                    MAIN.post(() -> complete(false));
                }
            }, "RailAdInit").start();
        } catch (RuntimeException | LinkageError unavailable) {
            complete(false);
        }
    }
}
