package de.midnox.wand;

import android.content.Context;
import android.graphics.ImageFormat;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.Image;
import android.media.ImageReader;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Size;

import java.nio.ByteBuffer;
import java.util.Arrays;
import java.util.Collections;

/** Erkennt Bewegung vor der Front-Kamera über die Luma-Differenz kleiner Vorschaubilder. */
public class MotionDetector {

    public interface OnMotion { void onMotion(); }

    final Context ctx;
    final OnMotion cb;
    HandlerThread thread;
    Handler bg;
    CameraDevice cam;
    CameraCaptureSession session;
    ImageReader reader;
    boolean running;

    int[] prev;
    long lastFire;
    double lastCentroid = -1;
    public volatile String lastDir = "—";
    static final int STEP = 4;        // nur jedes 4. Pixel abtasten
    static final int THRESHOLD = 9;   // mittlere Luma-Differenz pro Pixel
    static final long COOLDOWN = 2500; // ms zwischen zwei Meldungen

    public MotionDetector(Context c, OnMotion cb) { this.ctx = c; this.cb = cb; }

    public synchronized void start() {
        if (running) return;
        running = true;
        prev = null;
        thread = new HandlerThread("wand-cam");
        thread.start();
        bg = new Handler(thread.getLooper());
        bg.post(new Runnable() { public void run() { openCamera(); } });
    }

    public synchronized void stop() {
        running = false;
        try { if (session != null) session.close(); } catch (Exception ignored) {}
        try { if (cam != null) cam.close(); } catch (Exception ignored) {}
        try { if (reader != null) reader.close(); } catch (Exception ignored) {}
        session = null; cam = null; reader = null;
        if (thread != null) { thread.quitSafely(); thread = null; bg = null; }
    }

    void openCamera() {
        try {
            CameraManager cm = (CameraManager) ctx.getSystemService(Context.CAMERA_SERVICE);
            if (cm == null) return;
            String id = null;
            for (String c : cm.getCameraIdList()) {
                Integer f = cm.getCameraCharacteristics(c).get(CameraCharacteristics.LENS_FACING);
                if (f != null && f == CameraCharacteristics.LENS_FACING_FRONT) { id = c; break; }
            }
            if (id == null && cm.getCameraIdList().length > 0) id = cm.getCameraIdList()[0];
            if (id == null) return;

            StreamConfigurationMap map = cm.getCameraCharacteristics(id).get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            Size size = new Size(176, 144);
            if (map != null) {
                Size best = null;
                for (Size s : map.getOutputSizes(ImageFormat.YUV_420_888))
                    if (best == null || (long) s.getWidth() * s.getHeight() < (long) best.getWidth() * best.getHeight()) best = s;
                if (best != null) size = best;
            }
            reader = ImageReader.newInstance(size.getWidth(), size.getHeight(), ImageFormat.YUV_420_888, 2);
            reader.setOnImageAvailableListener(onImage, bg);

            //noinspection MissingPermission
            cm.openCamera(id, new CameraDevice.StateCallback() {
                @Override public void onOpened(CameraDevice device) {
                    cam = device;
                    try {
                        final CaptureRequest.Builder rb = device.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
                        rb.addTarget(reader.getSurface());
                        device.createCaptureSession(Collections.singletonList(reader.getSurface()),
                            new CameraCaptureSession.StateCallback() {
                                @Override public void onConfigured(CameraCaptureSession s) {
                                    session = s;
                                    try { s.setRepeatingRequest(rb.build(), null, bg); } catch (Exception ignored) {}
                                }
                                @Override public void onConfigureFailed(CameraCaptureSession s) {}
                            }, bg);
                    } catch (Exception ignored) {}
                }
                @Override public void onDisconnected(CameraDevice device) { try { device.close(); } catch (Exception ignored) {} }
                @Override public void onError(CameraDevice device, int err) { try { device.close(); } catch (Exception ignored) {} }
            }, bg);
        } catch (CameraAccessException | SecurityException | IllegalArgumentException e) {
            // keine Kamera / keine Rechte -> still aus
        }
    }

    final ImageReader.OnImageAvailableListener onImage = new ImageReader.OnImageAvailableListener() {
        @Override public void onImageAvailable(ImageReader r) {
            Image img = null;
            try {
                img = r.acquireLatestImage();
                if (img == null || !running) return;
                Image.Plane y = img.getPlanes()[0];
                ByteBuffer buf = y.getBuffer();
                int rowStride = y.getRowStride();
                int w = img.getWidth(), ht = img.getHeight();
                int cols = w / STEP, rows = ht / STEP;
                int[] cur = new int[cols * rows];
                int idx = 0;
                for (int row = 0; row < rows; row++) {
                    int base = row * STEP * rowStride;
                    for (int col = 0; col < cols; col++) {
                        int pos = base + col * STEP;
                        cur[idx++] = pos < buf.limit() ? (buf.get(pos) & 0xff) : 0;
                    }
                }
                if (prev != null && prev.length == cur.length) {
                    long sum = 0;
                    long[] colAcc = new long[cols];
                    for (int row = 0; row < rows; row++) {
                        for (int col = 0; col < cols; col++) {
                            int d = Math.abs(cur[row * cols + col] - prev[row * cols + col]);
                            sum += d; colAcc[col] += d;
                        }
                    }
                    double mean = (double) sum / cur.length;
                    long now = System.currentTimeMillis();
                    if (mean > THRESHOLD && now - lastFire > COOLDOWN) {
                        lastFire = now;
                        long ws = 0, tt = 0;
                        for (int col = 0; col < cols; col++) { ws += (long) col * colAcc[col]; tt += colAcc[col]; }
                        if (tt > 0) {
                            double centroid = (double) ws / tt / cols;   // 0..1 über die Breite
                            if (lastCentroid >= 0) {
                                double dd = centroid - lastCentroid;
                                lastDir = dd > 0.06 ? "rechts" : dd < -0.06 ? "links" : "—";
                            }
                            lastCentroid = centroid;
                        }
                        if (cb != null) cb.onMotion();
                    }
                }
                prev = cur;
            } catch (Exception ignored) {
            } finally {
                if (img != null) img.close();
            }
        }
    };
}
