package io.github.honmameike.lasttrain;

import android.content.Context;
import android.util.AtomicFile;

import org.json.JSONException;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/** The tiny atomic outbox is written synchronously before forwarding a grant. */
final class DeviceLedger implements RewardBook.Store {
    private static RewardBook instance;
    private final AtomicFile file;

    // Called only on the main looper, including after WebView recreation.
    static RewardBook open(Context app) throws IOException, JSONException {
        if (instance == null) {
            try (InputStream input = app.getAssets().open("rewardPolicy.json");
                 ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[2048];
                for (int n; (n = input.read(buffer)) != -1;) {
                    if (bytes.size() + n > 32768) throw new IOException("Oversized policy");
                    bytes.write(buffer, 0, n);
                }
                instance = new RewardBook(bytes.toString("UTF-8"), new DeviceLedger(app));
            }
        }
        return instance;
    }
    private DeviceLedger(Context app) {
        file = new AtomicFile(new File(app.getNoBackupFilesDir(), "rail-reward-v1.json"));
    }
    @Override public String read() throws IOException {
        // readFully also restores the legacy backup on earlier Android versions.
        if (!file.getBaseFile().exists() && !new File(file.getBaseFile() + ".bak").exists()) return null;
        return new String(file.readFully(), StandardCharsets.UTF_8);
    }
    @Override public void write(String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        FileOutputStream out = file.startWrite();
        try {
            out.write(bytes);
            out.getFD().sync();
        } catch (IOException error) {
            file.failWrite(out);
            throw error;
        }
        file.finishWrite(out);
        if (!Arrays.equals(file.readFully(), bytes)) throw new IOException("Ledger verification failed");
    }
}
