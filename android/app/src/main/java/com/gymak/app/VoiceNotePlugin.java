package com.gymak.app;

import android.Manifest;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.ByteArrayOutputStream;

/**
 * Records one voice note for the private chat.
 *
 * The encoder is fixed here on purpose: 24 kbps mono at 16 kHz keeps a
 * one-minute note around 180 KB, so a note costs about as much room as the
 * 200 KB photo the chat already sends. Nothing is kept on the device once the
 * web layer has the bytes, and nothing is uploaded from here.
 */
@CapacitorPlugin(
    name = "VoiceNote",
    permissions = {@Permission(alias = "microphone", strings = {Manifest.permission.RECORD_AUDIO})}
)
public class VoiceNotePlugin extends Plugin {

    static final int MAX_MS = 62000;
    static final int BITRATE = 24000;
    static final int SAMPLE_RATE = 16000;

    private MediaRecorder recorder;
    private File file;
    private long startedAt;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable autoStop = new Runnable() {
        @Override public void run() { finishRecording(); }
    };

    @PluginMethod
    public void start(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "microphoneCallback");
            return;
        }
        startNow(call);
    }

    @PermissionCallback
    private void microphoneCallback(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            startNow(call);
        } else {
            call.reject("mic_denied");
        }
    }

    private void startNow(PluginCall call) {
        if (recorder != null) {
            call.reject("already_recording");
            return;
        }
        try {
            File dir = getContext().getCacheDir();
            File target = new File(dir, "voice-" + System.currentTimeMillis() + ".m4a");
            MediaRecorder r = new MediaRecorder();
            r.setAudioSource(MediaRecorder.AudioSource.MIC);
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            r.setAudioEncodingBitRate(BITRATE);
            r.setAudioSamplingRate(SAMPLE_RATE);
            r.setAudioChannels(1);
            r.setOutputFile(target.getAbsolutePath());
            r.prepare();
            r.start();
            recorder = r;
            file = target;
            startedAt = System.currentTimeMillis();
            handler.postDelayed(autoStop, MAX_MS);
            JSObject result = new JSObject();
            result.put("recording", true);
            call.resolve(result);
        } catch (IOException | IllegalStateException | SecurityException e) {
            releaseRecorder();
            call.reject("record_failed");
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (recorder == null) {
            call.reject("not_recording");
            return;
        }
        long ms = finishRecording();
        File source = file;
        file = null;
        if (source == null || !source.exists() || ms < 800) {
            if (source != null) source.delete();
            call.reject("recording_too_short");
            return;
        }
        try {
            byte[] bytes = readFile(source);
            source.delete();
            JSObject result = new JSObject();
            result.put("audioBase64", Base64.encodeToString(bytes, Base64.NO_WRAP));
            result.put("msDuration", ms);
            result.put("mimeType", "audio/mp4");
            call.resolve(result);
        } catch (IOException e) {
            source.delete();
            call.reject("recording_unreadable");
        }
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        finishRecording();
        if (file != null) {
            file.delete();
            file = null;
        }
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("recording", recorder != null);
        call.resolve(result);
    }

    /** Stops the encoder and returns how long it ran. Safe to call twice. */
    private long finishRecording() {
        handler.removeCallbacks(autoStop);
        long ms = recorder == null ? 0 : System.currentTimeMillis() - startedAt;
        if (recorder != null) {
            try {
                recorder.stop();
            } catch (RuntimeException e) {
                ms = 0;
            }
            releaseRecorder();
        }
        return ms;
    }

    private void releaseRecorder() {
        if (recorder != null) {
            try {
                recorder.reset();
            } catch (RuntimeException ignored) {
                // reset on a dead recorder is not worth surfacing
            }
            recorder.release();
            recorder = null;
        }
    }

    private static byte[] readFile(File source) throws IOException {
        try (FileInputStream in = new FileInputStream(source)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
            return out.toByteArray();
        }
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        // A note recorded while the app is backgrounded would keep the mic open.
        if (recorder != null) finishRecording();
    }

    @Override
    protected void handleOnDestroy() {
        finishRecording();
        if (file != null) {
            file.delete();
            file = null;
        }
        super.handleOnDestroy();
    }
}
