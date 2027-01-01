package de.midnox.wand;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.View;

/** Schlanke, scharf gezeichnete Linien-Icons für die Seitenleiste. */
public class IconView extends View {
    public static final int HOME = 0, DOWNLOAD = 1, MEDIA = 2, RADIO = 3, GEAR = 4, NOTE = 5, CAM = 6, IMAGE = 7;

    int icon;
    int color = 0xFFFFFFFF;
    final Paint pt = new Paint(Paint.ANTI_ALIAS_FLAG);

    public IconView(Context c, int ic) { super(c); icon = ic; }

    public void setColor(int c) { color = c; invalidate(); }

    @Override protected void onDraw(Canvas cv) {
        float w = getWidth(), h = getHeight();
        float s = Math.min(w, h);
        float cx = w / 2f, cy = h / 2f;
        float r = s * 0.34f;
        float left = cx - r, top = cy - r, right = cx + r, bottom = cy + r;

        pt.setColor(color);
        pt.setStyle(Paint.Style.STROKE);
        pt.setStrokeWidth(s * 0.075f);
        pt.setStrokeCap(Paint.Cap.ROUND);
        pt.setStrokeJoin(Paint.Join.ROUND);

        if (icon == HOME) {
            Path p = new Path();
            p.moveTo(left, cy + r * 0.05f);
            p.lineTo(cx, top);
            p.lineTo(right, cy + r * 0.05f);
            cv.drawPath(p, pt);
            Path body = new Path();
            body.moveTo(left + r * 0.18f, cy);
            body.lineTo(left + r * 0.18f, bottom);
            body.lineTo(right - r * 0.18f, bottom);
            body.lineTo(right - r * 0.18f, cy);
            cv.drawPath(body, pt);

        } else if (icon == DOWNLOAD) {
            cv.drawLine(cx, top, cx, cy + r * 0.25f, pt);
            Path a = new Path();
            a.moveTo(cx - r * 0.42f, cy - r * 0.15f);
            a.lineTo(cx, cy + r * 0.3f);
            a.lineTo(cx + r * 0.42f, cy - r * 0.15f);
            cv.drawPath(a, pt);
            Path tray = new Path();
            tray.moveTo(left, cy + r * 0.55f);
            tray.lineTo(left, bottom);
            tray.lineTo(right, bottom);
            tray.lineTo(right, cy + r * 0.55f);
            cv.drawPath(tray, pt);

        } else if (icon == MEDIA) {
            pt.setStyle(Paint.Style.FILL);
            Path tri = new Path();
            tri.moveTo(left + r * 0.25f, top + r * 0.05f);
            tri.lineTo(left + r * 0.25f, bottom - r * 0.05f);
            tri.lineTo(right + r * 0.05f, cy);
            tri.close();
            cv.drawPath(tri, pt);

        } else if (icon == RADIO) {
            pt.setStyle(Paint.Style.FILL);
            cv.drawCircle(cx, cy, r * 0.17f, pt);
            pt.setStyle(Paint.Style.STROKE);
            float[] rr = { r * 0.5f, r * 0.85f };
            for (float rad : rr) {
                cv.drawArc(new RectF(cx - rad, cy - rad, cx + rad, cy + rad), -50, 100, false, pt);
                cv.drawArc(new RectF(cx - rad, cy - rad, cx + rad, cy + rad), 130, 100, false, pt);
            }

        } else if (icon == NOTE) {
            cv.drawLine(cx + r * 0.22f, cy - r * 0.55f, cx + r * 0.22f, cy + r * 0.42f, pt);
            Path flag = new Path();
            flag.moveTo(cx + r * 0.22f, cy - r * 0.55f);
            flag.lineTo(cx + r * 0.6f, cy - r * 0.28f);
            cv.drawPath(flag, pt);
            pt.setStyle(Paint.Style.FILL);
            cv.drawOval(new RectF(cx - r * 0.34f, cy + r * 0.26f, cx + r * 0.22f, cy + r * 0.62f), pt);

        } else if (icon == CAM) {
            cv.drawRoundRect(new RectF(left, cy - r * 0.32f, right, bottom), r * 0.18f, r * 0.18f, pt);
            Path bump = new Path();
            bump.moveTo(cx - r * 0.22f, cy - r * 0.32f);
            bump.lineTo(cx - r * 0.1f, cy - r * 0.55f);
            bump.lineTo(cx + r * 0.1f, cy - r * 0.55f);
            bump.lineTo(cx + r * 0.22f, cy - r * 0.32f);
            cv.drawPath(bump, pt);
            cv.drawCircle(cx, cy + r * 0.2f, r * 0.24f, pt);

        } else if (icon == IMAGE) {
            cv.drawRoundRect(new RectF(left, top, right, bottom), r * 0.16f, r * 0.16f, pt);
            pt.setStyle(Paint.Style.FILL);
            cv.drawCircle(cx - r * 0.42f, cy - r * 0.38f, r * 0.14f, pt);
            pt.setStyle(Paint.Style.STROKE);
            Path m = new Path();
            m.moveTo(left, bottom - r * 0.12f);
            m.lineTo(cx - r * 0.22f, cy + r * 0.12f);
            m.lineTo(cx + r * 0.18f, bottom - r * 0.02f);
            m.lineTo(right - r * 0.22f, cy - r * 0.02f);
            m.lineTo(right, bottom - r * 0.06f);
            cv.drawPath(m, pt);

        } else if (icon == GEAR) {
            cv.drawCircle(cx, cy, r * 0.52f, pt);
            cv.drawCircle(cx, cy, r * 0.2f, pt);
            pt.setStrokeWidth(s * 0.09f);
            for (int i = 0; i < 8; i++) {
                cv.save();
                cv.rotate(i * 45f, cx, cy);
                cv.drawLine(cx, cy - r * 0.52f, cx, cy - r * 0.8f, pt);
                cv.restore();
            }
        }
    }
}
