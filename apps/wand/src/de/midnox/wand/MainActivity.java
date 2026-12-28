package de.midnox.wand;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.TextView;
import android.widget.Toast;

/** midnox Wand – Kiosk-WebView für die HA-Wandsteuerung. */
public class MainActivity extends Activity implements SensorEventListener {

    SharedPreferences p;
    FrameLayout root;
    WebView web;
    View saver;              // schwarzer Bildschirmschoner-Layer
    final Handler h = new Handler(Looper.getMainLooper());

    SensorManager sm;
    Sensor prox;
    MotionDetector motion;

    boolean asleep;
    long lastTouch;
    int tapCount;
    long tapFirst;

    static final int REQ_CAM = 101;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        p = getSharedPreferences("wand", MODE_PRIVATE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);

        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        saver = new View(this);
        saver.setBackgroundColor(Color.BLACK);
        saver.setVisibility(View.GONE);
        saver.setClickable(true);
        saver.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { wake(); } });
        root.addView(saver, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        setupWeb();
        loadConfiguredUrl();

        sm = (SensorManager) getSystemService(SENSOR_SERVICE);
        prox = sm != null ? sm.getDefaultSensor(Sensor.TYPE_PROXIMITY) : null;

        motion = new MotionDetector(this, new MotionDetector.OnMotion() { public void onMotion() {
            h.post(new Runnable() { public void run() { wake(); } });
        }});

        ensureCameraPermission();
        applyMode();
        lastTouch = System.currentTimeMillis();
        h.postDelayed(saverTick, 1000);

        tryLockTask();
    }

    void setupWeb() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        if (Build.VERSION.SDK_INT >= 21) s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return false; }
            @Override public void onReceivedError(WebView v, int code, String desc, String url) {
                v.loadData("<html><body style='background:#0a0a0f;color:#eee;font-family:sans-serif;text-align:center;padding-top:30%'>"
                        + "<h2>Keine Verbindung</h2><p>" + desc + "</p><p>" + url + "</p>"
                        + "<p>Neuer Versuch in 10 s …</p></body></html>", "text/html", "UTF-8");
                h.postDelayed(new Runnable() { public void run() { loadConfiguredUrl(); } }, 10000);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) { r.grant(r.getResources()); }
        });
    }

    void loadConfiguredUrl() {
        String url = p.getString("url", "");
        if (url == null || url.trim().isEmpty()) { openAdmin(true); return; }
        web.loadUrl(url.trim());
    }

    // ---------- Anzeige-Modus ----------
    void applyMode() {
        boolean always = p.getBoolean("always_on", false);
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.screenBrightness = always ? -1f : lp.screenBrightness;
        getWindow().setAttributes(lp);
        if (always) wake();
        registerWake();
    }

    void registerWake() {
        if (sm != null && prox != null && p.getBoolean("wake_prox", true))
            sm.registerListener(this, prox, SensorManager.SENSOR_DELAY_NORMAL);
        else if (sm != null) sm.unregisterListener(this);
        if (p.getBoolean("wake_cam", true) && hasCameraPermission()) motion.start();
        else motion.stop();
    }

    final Runnable saverTick = new Runnable() { public void run() {
        if (!p.getBoolean("always_on", false)) {
            int mins = p.getInt("saver_min", 2);
            if (!asleep && mins > 0 && System.currentTimeMillis() - lastTouch >= mins * 60000L) sleep();
        }
        h.postDelayed(saverTick, 1000);
    }};

    void sleep() {
        if (asleep) return;
        asleep = true;
        saver.setVisibility(View.VISIBLE);
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.screenBrightness = 0.01f;   // Hintergrundbeleuchtung fast aus
        getWindow().setAttributes(lp);
    }

    void wake() {
        lastTouch = System.currentTimeMillis();
        if (!asleep) return;
        asleep = false;
        saver.setVisibility(View.GONE);
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.screenBrightness = -1f;     // Systemhelligkeit
        getWindow().setAttributes(lp);
    }

    // ---------- Eingaben / Wecken ----------
    @Override public boolean dispatchTouchEvent(MotionEvent ev) {
        if (ev.getAction() == MotionEvent.ACTION_DOWN) {
            lastTouch = System.currentTimeMillis();
            cornerTap(ev);
            if (asleep) { wake(); return true; }   // erster Tipp weckt nur
        }
        return super.dispatchTouchEvent(ev);
    }

    // Verstecktes Admin-Gate: 5× schnell in die obere rechte Ecke tippen
    void cornerTap(MotionEvent ev) {
        int w = root.getWidth(), ht = root.getHeight();
        boolean corner = ev.getX() > w - 120 && ev.getY() < 120;
        long now = System.currentTimeMillis();
        if (!corner) { tapCount = 0; return; }
        if (now - tapFirst > 2500) { tapCount = 0; tapFirst = now; }
        tapCount++;
        if (tapCount >= 5) { tapCount = 0; askPin(); }
    }

    @Override public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() == Sensor.TYPE_PROXIMITY) {
            if (e.values[0] < (prox != null ? prox.getMaximumRange() : 5f)) wake();   // nah -> wecken
        }
    }
    @Override public void onAccuracyChanged(Sensor s, int a) {}

    // Beenden/Zurück blockieren
    @Override public void onBackPressed() { wake(); }
    @Override public boolean onKeyDown(int code, KeyEvent e) {
        if (code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_HOME || code == KeyEvent.KEYCODE_MENU) { wake(); return true; }
        return super.onKeyDown(code, e);
    }

    // ---------- Admin ----------
    void askPin() {
        final EditText in = new EditText(this);
        in.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
        in.setHint("Admin-PIN");
        new AlertDialog.Builder(this)
            .setTitle("Admin-Bereich")
            .setView(in)
            .setPositiveButton("OK", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                String want = p.getString("pin", "0000");
                if (in.getText().toString().equals(want)) openAdmin(false);
                else Toast.makeText(MainActivity.this, "Falsche PIN", Toast.LENGTH_SHORT).show();
            }})
            .setNegativeButton("Abbrechen", null)
            .show();
    }

    void openAdmin(boolean firstRun) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (16 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad, pad, pad);

        final EditText url = add(box, "HA-Adresse (http/https)", p.getString("url", "http://homeassistant.local:8123"));
        url.setInputType(InputType.TYPE_TEXT_VARIATION_URI);

        final RadioGroup mode = new RadioGroup(this);
        final RadioButton rAlways = new RadioButton(this); rAlways.setText("Immer an");
        final RadioButton rSaver = new RadioButton(this); rSaver.setText("Bildschirmschoner nach Minuten:");
        mode.addView(rAlways); mode.addView(rSaver);
        box.addView(mode);
        (p.getBoolean("always_on", false) ? rAlways : rSaver).setChecked(true);

        final EditText mins = add(box, "", String.valueOf(p.getInt("saver_min", 2)));
        mins.setInputType(InputType.TYPE_CLASS_NUMBER);

        final CheckBox cCam = new CheckBox(this); cCam.setText("Wecken per Kamera-Bewegung");
        cCam.setChecked(p.getBoolean("wake_cam", true)); box.addView(cCam);
        final CheckBox cProx = new CheckBox(this); cProx.setText("Wecken per Näherungssensor (falls vorhanden)");
        cProx.setChecked(p.getBoolean("wake_prox", true)); box.addView(cProx);

        final EditText pin = add(box, "Admin-PIN", p.getString("pin", "0000"));
        pin.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);

        Button launcher = new Button(this);
        launcher.setText("Als Standard-Startbildschirm setzen");
        launcher.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            startActivity(new Intent(Settings.ACTION_HOME_SETTINGS));
        }});
        box.addView(launcher);

        AlertDialog.Builder bld = new AlertDialog.Builder(this)
            .setTitle("midnox Wand – Admin")
            .setView(wrapScroll(box))
            .setPositiveButton("Speichern", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                p.edit()
                    .putString("url", url.getText().toString().trim())
                    .putBoolean("always_on", rAlways.isChecked())
                    .putInt("saver_min", parseInt(mins.getText().toString(), 2))
                    .putBoolean("wake_cam", cCam.isChecked())
                    .putBoolean("wake_prox", cProx.isChecked())
                    .putString("pin", pin.getText().toString().isEmpty() ? "0000" : pin.getText().toString())
                    .apply();
                ensureCameraPermission();
                applyMode();
                loadConfiguredUrl();
            }});
        if (!firstRun) bld.setNeutralButton("Kiosk verlassen", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
            exitKiosk();
        }});
        bld.setNegativeButton("Zu", null);
        bld.show();
    }

    View wrapScroll(View v) {
        android.widget.ScrollView sv = new android.widget.ScrollView(this);
        sv.addView(v);
        return sv;
    }

    EditText add(LinearLayout box, String label, String val) {
        if (label != null && !label.isEmpty()) {
            TextView t = new TextView(this); t.setText(label); box.addView(t);
        }
        EditText e = new EditText(this); e.setText(val); box.addView(e);
        return e;
    }

    void exitKiosk() {
        try { if (Build.VERSION.SDK_INT >= 21) stopLockTask(); } catch (Exception ignored) {}
        finishAndRemoveTask();
    }

    void tryLockTask() {
        try { if (Build.VERSION.SDK_INT >= 21 && p.getBoolean("lock", true)) startLockTask(); } catch (Exception ignored) {}
    }

    // ---------- Kamera-Berechtigung ----------
    boolean hasCameraPermission() {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
    }
    void ensureCameraPermission() {
        if (p.getBoolean("wake_cam", true) && !hasCameraPermission() && Build.VERSION.SDK_INT >= 23)
            requestPermissions(new String[]{android.Manifest.permission.CAMERA}, REQ_CAM);
    }
    @Override public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req == REQ_CAM) registerWake();
    }

    static int parseInt(String s, int def) { try { return Integer.parseInt(s.trim()); } catch (Exception e) { return def; } }

    // ---------- Lifecycle ----------
    @Override protected void onResume() {
        super.onResume();
        immersive();
        registerWake();
        tryLockTask();
    }
    @Override protected void onPause() {
        super.onPause();
        if (sm != null) sm.unregisterListener(this);
        if (motion != null) motion.stop();
    }
    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) immersive();
    }
    void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
}
