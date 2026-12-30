package de.midnox.common;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;

/**
 * Kurzes midnox.de-Intro beim Start jeder midnox-App (einmal pro App-Start, ca. 2 Sekunden).
 * Liegt als Ebene über der App, startet nichts neu und gibt den Fokus danach zurück.
 * Jede Taste oder Berührung überspringt es. Quelle: apps/common/MidnoxIntro.java.in
 * (wird mit tools/sync_intro.py in alle Apps kopiert – dort nicht von Hand ändern).
 */
public final class MidnoxIntro {
    private static boolean shown;
    private static final long HOLD = 1600, FADE = 350, SKIP_AFTER = 250;
    private static final String LOGO = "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";

    private MidnoxIntro() {}

    public static void show(final Activity a) {
        if (shown || a == null) return;
        shown = true;
        // Erst nach onCreate einhängen: so bleiben requestWindowFeature & Co. der App unberührt,
        // und das Intro ist trotzdem schon im ersten gezeichneten Bild.
        new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() { attach(a); } });
    }

    private static void attach(final Activity a) {
        if (a.isFinishing()) return;
        Window w = a.getWindow();
        if (w == null) return;
        final ViewGroup decor = (ViewGroup) w.getDecorView();
        final View before = a.getCurrentFocus();
        final Layer layer = new Layer(a);
        decor.addView(layer, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        layer.bringToFront();
        layer.requestFocus();
        layer.setAlpha(0f);
        layer.animate().alpha(1f).setDuration(FADE).start();
        final Runnable close = new Runnable() {
            boolean done;
            public void run() {
                if (done) return;
                done = true;
                layer.animate().alpha(0f).setDuration(FADE).withEndAction(new Runnable() { public void run() {
                    decor.removeView(layer);
                    // Fokus zurück an die App – sonst reagiert die Fernbedienung erst nach einem weiteren Tastendruck
                    View target = before != null && before.isAttachedToWindow() ? before : null;
                    if (target != null && target.requestFocus()) return;
                    View content = decor.findViewById(android.R.id.content);
                    if (content != null) content.requestFocus(View.FOCUS_DOWN);
                }}).start();
            }
        };
        layer.close = close;
        layer.postDelayed(close, FADE + HOLD);
    }

    private static final class Layer extends View {
        final Paint bg = new Paint(), line = new Paint(Paint.ANTI_ALIAS_FLAG), text = new Paint(Paint.ANTI_ALIAS_FLAG), img = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
        final long start = System.currentTimeMillis();
        Bitmap logo;
        Runnable close;

        Layer(Activity a) {
            super(a);
            setFocusable(true);
            setFocusableInTouchMode(true);
            setClickable(true);
            bg.setColor(0xFF0F1018);
            text.setColor(0xFFB9BDCC);
            text.setTextAlign(Paint.Align.CENTER);
            try {
                byte[] b = Base64.decode(LOGO, Base64.DEFAULT);
                logo = BitmapFactory.decodeByteArray(b, 0, b.length);
            } catch (Throwable ignored) {}
        }

        @Override protected void onDraw(Canvas c) {
            int w = getWidth(), h = getHeight();
            c.drawRect(0, 0, w, h, bg);
            float lw = Math.min(w * 0.62f, h * 1.45f);
            float lh = logo != null ? lw * logo.getHeight() / logo.getWidth() : lw * 0.15f;
            float top = h * 0.5f - lh * 0.75f;
            if (logo != null) c.drawBitmap(logo, null, new RectF((w - lw) / 2f, top, (w + lw) / 2f, top + lh), img);
            // Leuchtender Verlaufsstrich, der sich während des Intros füllt
            float t = Math.min(1f, (System.currentTimeMillis() - start) / (float) (FADE + HOLD));
            float bw = lw * 0.42f, by = top + lh + h * 0.07f, bx = (w - bw) / 2f, bh = Math.max(3f, h * 0.0045f);
            line.setShader(null);
            line.setColor(0x22FFFFFF);
            c.drawRoundRect(new RectF(bx, by, bx + bw, by + bh), bh, bh, line);
            line.setShader(new LinearGradient(bx, 0, bx + bw, 0, 0xFF8A2BE2, 0xFF00E5FF, Shader.TileMode.CLAMP));
            c.drawRoundRect(new RectF(bx, by, bx + bw * t, by + bh), bh, bh, line);
            text.setTextSize(Math.max(14f, h * 0.03f));
            c.drawText("Apps, Spiele & mehr auf midnox.de", w / 2f, by + bh + h * 0.075f, text);
            if (t < 1f) postInvalidateOnAnimation();
        }

        private boolean skip() {
            if (System.currentTimeMillis() - start < SKIP_AFTER || close == null) return true;
            removeCallbacks(close);
            close.run();
            return true;
        }

        @Override public boolean onKeyDown(int code, KeyEvent e) { return skip(); }
        @Override public boolean onKeyUp(int code, KeyEvent e) { return true; }
        @Override public boolean onTouchEvent(MotionEvent e) { if (e.getAction() == MotionEvent.ACTION_UP) skip(); return true; }
    }
}
