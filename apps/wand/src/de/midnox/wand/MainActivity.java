package de.midnox.wand;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.LinearGradient;
import android.graphics.RadialGradient;
import android.graphics.Typeface;
import android.graphics.Shader;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Message;
import android.webkit.CookieManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.InputType;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.SurfaceView;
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
import android.widget.ImageView;
import android.widget.ScrollView;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.widget.LinearLayout;
import android.widget.ArrayAdapter;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.SeekBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.VideoView;

import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONTokener;
import org.videolan.libvlc.LibVLC;
import org.videolan.libvlc.Media;
import org.videolan.libvlc.interfaces.IVLCVout;

import java.net.HttpURLConnection;
import java.net.URL;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.NetworkInterface;
import java.net.InetAddress;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/** midnox Wand – Kiosk-WebView mit Seitenleiste für die HA-Wandsteuerung. */
public class MainActivity extends Activity implements SensorEventListener {

    // midnox-Farben
    static final int BG       = 0xFF0A0A0F;
    static final int PANEL    = 0xF2111119;
    static final int ACCENT_A = 0xFFA855F7; // violett
    static final int ACCENT_B = 0xFF22E8EC; // türkis
    static final int MUTED    = 0xFF8A90A2;
    static final int DLG      = android.R.style.Theme_Material_Dialog_Alert; // dunkler Dialog
    static final String DESKTOP_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

    SharedPreferences p;
    FrameLayout root;
    WebView web;
    FrameLayout imgOverlay; ImageView imgView; TextView imgCaption; View galleryOverlay;
    String defaultUA, desktopUA;
    View saver;
    View scrim;
    LinearLayout rail;
    final Handler h = new Handler(Looper.getMainLooper());

    SensorManager sm;
    Sensor prox;
    MotionDetector motion;

    MqttBridge mqtt;

    TextView npText;
    MediaPlayer radio;
    boolean radioOn;
    String curUrl;
    String stationName = "midnox Radio";

    boolean asleep;
    boolean nightApplied;
    boolean railOpen;
    long lastTouch;
    long lastNav;
    int railW;
    int radioVol = 100;
    String currentView = "ha";

    // Bildschirmschoner-Uhr
    TextView clockBig, clockDate, clockWeather, saverFun;
    final java.util.Random funRnd = new java.util.Random();
    static final String[] FUN = {
        "Finger im Po, Mexiko 👅", "Leck mich 😜", "Fuck me 😏", ">:-)  böses Grinsen 😈",
        "Na du Schnitte 😘", "Moin, du Hirni", "Heute schon gelebt?", "Chaos ist auch ein Plan",
        "Hier war Sven 🖍️", "Keine Ahnung, aber mit Stil", "Ich seh dich 👀", "Reiß dich zusammen 💪",
        "Pups. 💨", "42 – die Antwort auf alles", "Nieder mit der Langeweile!", "Bock auf Blödsinn? 🤪",
        "Du schaffst das… vielleicht", "Erst Kaffee, dann reden ☕", "Alles kacke, außer du 🫶", "Yolo, Digga"
    };
    static final int[] FUN_COLORS = { 0xFF7CF0A0, 0xFFFF6FB5, 0xFFFFD23B, 0xFF5AB0FF, 0xFFB388FF, 0xFF4FE0C8, 0xFFFF8A5C };
    View clockBox;
    long lastWeather;

    // Radio-Panel in der Leiste
    LinearLayout radioPanel;
    TextView stationLabel;

    // Kamera (RTSP, libVLC – bis zu 4 Streams)
    FrameLayout camContainer;
    TextView camMsg;
    LibVLC libVlc;
    org.videolan.libvlc.MediaPlayer[] vlcPlayers = new org.videolan.libvlc.MediaPlayer[4];
    SurfaceView[] vlcSurfaces = new SurfaceView[4];
    TextView[] camStatus = new TextView[4];
    TextView[] camTs = new TextView[4];   // Zeitstempel je Kamera
    FrameLayout[] camCells = new FrameLayout[4];   // Kachel je Slot (für Zentrierung)
    View[] camDot = new View[4];
    boolean[] camSW = new boolean[4];   // true = dieser Stream per Software decodieren
    boolean camActive;
    int camFull = -1;   // -1 = Raster, sonst Vollbild-Index
    long keepAwakeUntil;
    TextView keepBtn;
    LinearLayout camBar;
    TextView camClock;
    View camLiveDot; TextView camLiveTx, camBarTitle; SceneView camScene;
    int camThemeIdx = 0;
    static final int ST_GREEN = 0xFF35C759, ST_ORANGE = 0xFFFF9F0A, ST_RED = 0xFFFF3B30;

    // --- Kamera-Themes (niedliche Landschaften) ------------------------------
    // Felder: _,_, bg, matte, frame, barA, barB, accent, titleCol, animal(0 keins,1 Katze,2 Hund,3 Fisch,4 Eule,5 Fuchs), hill1, hill2, sun, night(0/1)
    static final int[][] CAM_THEMES = {
        //          bg          matte       frame       barA        barB        accent      title       animal hill1       hill2       sun         night
        { 0,0,  0xFF07070B, 0xFF000000, 0x40FFFFFF, 0xF00C0C14, 0xC00C0C14, 0xFFFF6B60, 0xFFC9CCE0, 0, 0,          0,          0,          0 }, // Profi
        { 0,0,  0xFF12170E, 0xFF090C06, 0x66A6E06B, 0xE01B2410, 0x001B2410, 0xFFBDE86B, 0xFFE6F6C8, 1, 0xFF4E7A33, 0xFF35611F, 0xFFFFE08A, 0 }, // Wiese & Katze
        { 0,0,  0xFF13202E, 0xFF0A1118, 0x66BFE6FF, 0xE01A2A3A, 0x001A2A3A, 0xFF8FD4FF, 0xFFD6ECFF, 5, 0xFFBFD4E6, 0xFF8FB0CC, 0xFFFDF4E3, 0 }, // Winter & Fuchs
        { 0,0,  0xFF0A1710, 0xFF04100A, 0x6675D98A, 0xE0122616, 0x00122616, 0xFF7FE09A, 0xFFCFEFD6, 4, 0xFF2F5E39, 0xFF1C4327, 0xFFFFE59C, 0 }, // Wald & Eule
        { 0,0,  0xFF061618, 0xFF03100F, 0x664FE0C8, 0xE0082528, 0x00082528, 0xFF43E0C6, 0xFFB4F2E7, 3, 0xFF127A74, 0xFF0C5A57, 0xFFFFE08A, 0 }, // Meer & Fisch
        { 0,0,  0xFF0B0E1E, 0xFF060814, 0x668AA0FF, 0xE0121634, 0x00121634, 0xFFAAB8FF, 0xFFD6DCFF, 1, 0xFF2A2F55, 0xFF1A1E3C, 0xFFF2F0D8, 1 }, // Sternennacht
    };
    static final String[] CAM_THEME_LABELS = { "Profi (dunkel)", "Wiese & Katze", "Winter & Fuchs", "Wald & Eule", "Meer & Fisch", "Sternennacht" };
    int ctC(int field) { int i = (camThemeIdx >= 0 && camThemeIdx < CAM_THEMES.length) ? camThemeIdx : 0; return CAM_THEMES[i][field]; }
    static final int T_BG=2, T_MATTE=3, T_FRAME=4, T_BARA=5, T_BARB=6, T_ACCENT=7, T_TITLE=8, T_MASCOT=9, T_HILL1=10, T_HILL2=11, T_SUN=12, T_NIGHT=13;

    Sensor light;
    float lastLux = -1;
    TextView notifyBanner;
    int rotIdx;
    String updateVer, updateUrl;
    TextView updateRow;

    // Tableiste (konfigurierbar: Sichtbarkeit, Name, Reihenfolge)
    java.util.LinkedHashMap<String, LinearLayout> tabViews = new java.util.LinkedHashMap<String, LinearLayout>();
    static final String[] TAB_KEYS  = {"ha", "nzb", "media", "cam", "deezer", "radio", "bilder"};
    static final int[]    TAB_ICONS = {IconView.HOME, IconView.DOWNLOAD, IconView.MEDIA, IconView.CAM, IconView.NOTE, IconView.RADIO, IconView.IMAGE};
    static final String[] TAB_DEF   = {"Home", "NZB", "Media", "Kamera", "Deezer", "Radio", "Bilder"};

    float downX, downY;

    static final int REQ_CAM = 101;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        handleInstallResult(getIntent());
        p = getSharedPreferences("wand", MODE_PRIVATE);
        camThemeIdx = p.getInt("cam_theme", 1);   // Standard: Wiese & Katze
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);

        railW = dp(88);

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        // Kamera-Grid (RTSP via libVLC) – deckt die WebView ab, wenn aktiv
        camContainer = new FrameLayout(this);
        camContainer.setBackgroundColor(0xFF07070B);
        camContainer.setPadding(dp(8), dp(46), dp(8), dp(8));   // Platz oben für die Statusleiste, Rand ums Grid
        camContainer.setVisibility(View.GONE);
        root.addView(camContainer, new FrameLayout.LayoutParams(-1, -1));
        camMsg = new TextView(this);
        camMsg.setTextColor(0xFFCBD0DE);
        camMsg.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        camMsg.setGravity(Gravity.CENTER);
        camMsg.setVisibility(View.GONE);
        FrameLayout.LayoutParams cmlp = new FrameLayout.LayoutParams(-2, -2);
        cmlp.gravity = Gravity.CENTER;
        root.addView(camMsg, cmlp);

        // Professionelle Statusleiste oben (nur im Kamera-Tab sichtbar)
        camBar = new LinearLayout(this);
        camBar.setOrientation(LinearLayout.HORIZONTAL);
        camBar.setGravity(Gravity.CENTER_VERTICAL);
        camBar.setPadding(dp(16), dp(7), dp(12), dp(7));
        camBar.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{ 0xF00C0C14, 0xC00C0C14 }));
        camBar.setVisibility(View.GONE);
        camLiveDot = new View(this);
        GradientDrawable ld = new GradientDrawable(); ld.setShape(GradientDrawable.OVAL); ld.setColor(0xFFFF3B30);
        camLiveDot.setBackground(ld);
        LinearLayout.LayoutParams ldlp = new LinearLayout.LayoutParams(dp(9), dp(9)); ldlp.rightMargin = dp(8);
        camBar.addView(camLiveDot, ldlp);
        camLiveTx = new TextView(this);
        camLiveTx.setText("LIVE");
        camLiveTx.setTextColor(0xFFFF6B60);
        camLiveTx.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        camLiveTx.setTypeface(Typeface.DEFAULT_BOLD);
        camLiveTx.setLetterSpacing(0.18f);
        camLiveTx.setShadowLayer(dp(4), 0, dp(1), 0xE6000000);
        camBar.addView(camLiveTx);
        camBarTitle = new TextView(this);
        String vn = ""; try { vn = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception ignored) {}
        camBarTitle.setText("   ·   KAMERAS   v" + vn);
        camBarTitle.setTextColor(0xFFC9CCE0);
        camBarTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        camBarTitle.setLetterSpacing(0.22f);
        camBarTitle.setShadowLayer(dp(4), 0, dp(1), 0xE6000000);
        camBar.addView(camBarTitle);
        View barSpacer = new View(this);
        camBar.addView(barSpacer, new LinearLayout.LayoutParams(0, 1, 1f));
        camClock = new TextView(this);
        camClock.setTextColor(0xFFE6E8F2);
        camClock.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        camClock.setLetterSpacing(0.05f);
        camClock.setPadding(0, 0, dp(14), 0);
        camClock.setShadowLayer(dp(4), 0, dp(1), 0xE6000000);
        camBar.addView(camClock);
        // „Display anlassen" sitzt jetzt rechts in der Leiste
        keepBtn = new TextView(this);
        keepBtn.setTextColor(0xFFFFFFFF);
        keepBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        keepBtn.setPadding(dp(13), dp(6), dp(13), dp(6));
        keepBtn.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { showKeepDialog(); } });
        camBar.addView(keepBtn);
        // Gemalte Landschaft als Bodenband unten (leichtes Overlay)
        camScene = new SceneView(this);
        camScene.setVisibility(View.GONE);
        FrameLayout.LayoutParams cslp = new FrameLayout.LayoutParams(-1, dp(132));
        cslp.gravity = Gravity.BOTTOM;
        root.addView(camScene, cslp);
        FrameLayout.LayoutParams cblp = new FrameLayout.LayoutParams(-1, dp(46));
        cblp.gravity = Gravity.TOP;
        root.addView(camBar, cblp);
        updateKeepLabel();
        applyCamTheme();

        // Abdunkel-Scrim hinter der offenen Leiste (Tippen schließt)
        scrim = new View(this);
        scrim.setBackgroundColor(0x66000000);
        scrim.setVisibility(View.GONE);
        scrim.setClickable(true);
        scrim.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closeRail(); } });
        root.addView(scrim, new FrameLayout.LayoutParams(-1, -1));

        buildRail();

        // Radio-Titelanzeige oben rechts (dezente Pille)
        npText = new TextView(this);
        npText.setTextColor(0xFFE8E8F0);
        npText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        npText.setBackground(pill(0xE6151521, 0x33FFFFFF, dp(18)));
        npText.setPadding(dp(14), dp(7), dp(14), dp(7));
        npText.setVisibility(View.GONE);
        npText.setSingleLine(true);
        npText.setEllipsize(TextUtils.TruncateAt.END);
        npText.setMaxWidth(dp(260));
        npText.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { showRadioPicker(); } });
        FrameLayout.LayoutParams nlp = new FrameLayout.LayoutParams(-2, -2);
        nlp.gravity = Gravity.TOP | Gravity.RIGHT; nlp.topMargin = dp(10); nlp.rightMargin = dp(12);
        root.addView(npText, nlp);

        // HA-Meldungs-Banner (oben, über allem außer Schoner)
        notifyBanner = new TextView(this);
        notifyBanner.setTextColor(0xFFFFFFFF);
        notifyBanner.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        notifyBanner.setBackground(pill(0xF21A1230, 0x66A855F7, dp(16)));
        notifyBanner.setPadding(dp(20), dp(13), dp(20), dp(13));
        notifyBanner.setVisibility(View.GONE);
        FrameLayout.LayoutParams nbp = new FrameLayout.LayoutParams(-2, -2);
        nbp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL; nbp.topMargin = dp(16);
        nbp.leftMargin = dp(90); nbp.rightMargin = dp(16);
        root.addView(notifyBanner, nbp);

        // Bildschirmschoner mit Standby-Uhr (immer oben)
        FrameLayout sv = new FrameLayout(this);
        sv.setBackgroundColor(Color.BLACK);
        sv.setVisibility(View.GONE);
        sv.setClickable(true);
        sv.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { wake(); } });
        LinearLayout cl = new LinearLayout(this);
        cl.setOrientation(LinearLayout.VERTICAL);
        cl.setGravity(Gravity.CENTER);
        clockBig = new TextView(this);
        clockBig.setTextColor(0xFFEDEDF5);
        clockBig.setTextSize(TypedValue.COMPLEX_UNIT_SP, 76);
        clockBig.getPaint().setFakeBoldText(true);
        clockBig.setGravity(Gravity.CENTER);
        cl.addView(clockBig);
        clockDate = new TextView(this);
        clockDate.setTextColor(0xFF9AA0B2);
        clockDate.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        clockDate.setGravity(Gravity.CENTER);
        clockDate.setPadding(0, dp(6), 0, 0);
        cl.addView(clockDate);
        clockWeather = new TextView(this);
        clockWeather.setTextColor(0xFF8FB7C8);
        clockWeather.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        clockWeather.setGravity(Gravity.CENTER);
        clockWeather.setPadding(0, dp(10), 0, 0);
        clockWeather.setVisibility(View.GONE);
        cl.addView(clockWeather);
        clockBox = cl;
        FrameLayout.LayoutParams clp = new FrameLayout.LayoutParams(-2, -2);
        clp.gravity = Gravity.CENTER;
        sv.addView(cl, clp);
        saver = sv;
        root.addView(saver, new FrameLayout.LayoutParams(-1, -1));

        // Vollbild-Bild-Overlay (Rubrik „Bilder") – liegt ganz oben, bleibt auch über Standby stehen
        imgOverlay = new FrameLayout(this);
        imgOverlay.setBackgroundColor(0xFF000000);
        imgOverlay.setVisibility(View.GONE);
        imgView = new ImageView(this);
        imgView.setScaleType(ImageView.ScaleType.FIT_CENTER);
        imgOverlay.addView(imgView, new FrameLayout.LayoutParams(-1, -1));
        imgCaption = new TextView(this);
        imgCaption.setTextColor(0xFFFFFFFF);
        imgCaption.setTextSize(TypedValue.COMPLEX_UNIT_SP, 30);
        imgCaption.getPaint().setFakeBoldText(true);
        imgCaption.setShadowLayer(dp(6), 0, dp(2), 0xCC000000);
        imgCaption.setVisibility(View.GONE);
        FrameLayout.LayoutParams icp = new FrameLayout.LayoutParams(-2, -2);
        icp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        icp.bottomMargin = dp(40);
        imgOverlay.addView(imgCaption, icp);
        imgOverlay.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { hideImage(); } });
        root.addView(imgOverlay, new FrameLayout.LayoutParams(-1, -1));
        // Lustiger Spruch im Schoner – schräg, an zufälliger Stelle
        saverFun = new TextView(this);
        saverFun.setTextSize(TypedValue.COMPLEX_UNIT_SP, 38);
        saverFun.getPaint().setFakeBoldText(true);
        saverFun.setGravity(Gravity.CENTER);
        saverFun.setMaxWidth(dp(560));
        saverFun.setShadowLayer(dp(6), 0, dp(2), 0xCC000000);
        saverFun.setVisibility(View.GONE);
        FrameLayout.LayoutParams funlp = new FrameLayout.LayoutParams(-2, -2);
        funlp.gravity = Gravity.TOP | Gravity.LEFT;
        sv.addView(saverFun, funlp);

        setContentView(root);
        setupWeb();
        openStart();
        startMqtt();

        sm = (SensorManager) getSystemService(SENSOR_SERVICE);
        prox = sm != null ? sm.getDefaultSensor(Sensor.TYPE_PROXIMITY) : null;
        light = sm != null ? sm.getDefaultSensor(Sensor.TYPE_LIGHT) : null;

        motion = new MotionDetector(this, new MotionDetector.OnMotion() { public void onMotion() {
            h.post(new Runnable() { public void run() { wake(); mqttMotion(); } });
        }});

        ensureCameraPermission();
        applyMode();
        radioVol = p.getInt("radio_vol", 100);
        lastTouch = System.currentTimeMillis();
        lastNav = System.currentTimeMillis();
        h.postDelayed(saverTick, 1000);
        h.postDelayed(reloadTick, 30000);
        h.postDelayed(rotateTick, 1000);
        fetchUpdateInfo();
        startConfigServer();

        tryLockTask();
    }

    // ---------- Web-Einstellungen (kleiner Server für den PC) ----------
    static final int CFG_PORT = 8765;
    ServerSocket cfgSocket;

    String localIp() {
        try {
            java.util.Enumeration<NetworkInterface> ifs = NetworkInterface.getNetworkInterfaces();
            while (ifs.hasMoreElements()) {
                NetworkInterface ni = ifs.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                java.util.Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (a instanceof java.net.Inet4Address && !a.isLoopbackAddress()) return a.getHostAddress();
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    void startConfigServer() {
        if (cfgSocket != null) return;
        new Thread(new Runnable() { public void run() {
            try {
                cfgSocket = new ServerSocket();
                cfgSocket.setReuseAddress(true);
                cfgSocket.bind(new java.net.InetSocketAddress(CFG_PORT));
                while (!cfgSocket.isClosed()) {
                    Socket s = null;
                    try { s = cfgSocket.accept(); handleConfigConn(s); }
                    catch (Exception e) {} finally { if (s != null) try { s.close(); } catch (Exception e) {} }
                }
            } catch (Exception ignored) {}
        }}).start();
    }

    String readLine(InputStream in) throws Exception {
        StringBuilder sb = new StringBuilder(); int c;
        while ((c = in.read()) != -1) { if (c == '\n') break; if (c != '\r') sb.append((char) c); }
        return (c == -1 && sb.length() == 0) ? null : sb.toString();
    }

    void handleConfigConn(Socket s) throws Exception {
        InputStream in = s.getInputStream();
        OutputStream out = s.getOutputStream();
        String req = readLine(in);
        if (req == null) return;
        String[] parts = req.split(" ");
        if (parts.length < 2) return;
        String method = parts[0], path = parts[1];
        int clen = 0; String l;
        while ((l = readLine(in)) != null && l.length() > 0) {
            int idx = l.indexOf(':');
            if (idx > 0 && l.substring(0, idx).trim().equalsIgnoreCase("Content-Length"))
                try { clen = Integer.parseInt(l.substring(idx + 1).trim()); } catch (Exception e) {}
        }
        String body = "";
        if (clen > 0) {
            byte[] buf = new byte[clen]; int off = 0, r;
            while (off < clen && (r = in.read(buf, off, clen - off)) > 0) off += r;
            body = new String(buf, 0, off, "UTF-8");
        }
        String q = ""; int qi = path.indexOf('?');
        if (qi >= 0) { q = path.substring(qi + 1); path = path.substring(0, qi); }
        String want = p.getString("pin", "0000");

        if (path.equals("/state")) {
            String pinQ = ""; for (String kv : q.split("&")) if (kv.startsWith("pin=")) pinQ = java.net.URLDecoder.decode(kv.substring(4), "UTF-8");
            if (!want.equals(pinQ)) { send(out, "403 Forbidden", "application/json", "{\"error\":\"pin\"}"); return; }
            send(out, "200 OK", "application/json", stateJson());
        } else if (path.equals("/save") && method.equals("POST")) {
            try {
                JSONObject j = new JSONObject(body);
                if (!want.equals(j.optString("pin"))) { send(out, "403 Forbidden", "application/json", "{\"error\":\"pin\"}"); return; }
                applyConfig(j);
                send(out, "200 OK", "application/json", "{\"ok\":true}");
            } catch (Exception e) { send(out, "400 Bad Request", "application/json", "{\"error\":\"body\"}"); }
        } else {
            send(out, "200 OK", "text/html; charset=utf-8", asset("config.html"));
        }
    }

    void send(OutputStream out, String status, String ctype, String body) throws Exception {
        byte[] b = body.getBytes("UTF-8");
        StringBuilder h = new StringBuilder();
        h.append("HTTP/1.1 ").append(status).append("\r\n");
        h.append("Content-Type: ").append(ctype).append("\r\n");
        h.append("Content-Length: ").append(b.length).append("\r\n");
        h.append("Access-Control-Allow-Origin: *\r\n");
        h.append("Connection: close\r\n\r\n");
        out.write(h.toString().getBytes("UTF-8")); out.write(b); out.flush();
    }

    String asset(String name) {
        try {
            InputStream is = getAssets().open(name);
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[8192]; int n; while ((n = is.read(buf)) > 0) bo.write(buf, 0, n); is.close();
            return bo.toString("UTF-8");
        } catch (Exception e) { return "<h1>config.html fehlt</h1>"; }
    }

    static final String[] CFG_STR = { "url","nzb_url","media_url","deezer_url","cam_url1","cam_url2","cam_url3","cam_url4",
        "cam_name1","cam_name2","cam_name3","cam_name4","radio_url","weather_lat","weather_lon",
        "mqtt_host","mqtt_port","mqtt_user","mqtt_pass","mqtt_base","rot_urls","start_view","pin",
        "tab_name_ha","tab_name_nzb","tab_name_media","tab_name_cam","tab_name_deezer","tab_name_radio","tab_name_bilder",
        "img_name1","img_url1","img_name2","img_url2","img_name3","img_url3","img_name4","img_url4","img_name5","img_url5" };
    static final String[] CFG_BOOL = { "deezer_app","always_on","saver_clock","saver_fun","saver_weather","lock",
        "wake_cam","wake_prox","night_on","mqtt_on","rot_on",
        "tab_vis_ha","tab_vis_nzb","tab_vis_media","tab_vis_cam","tab_vis_deezer","tab_vis_radio","tab_vis_bilder" };
    static final String[] CFG_INT = { "reload_min","saver_min","night_from","night_to","night_bright","rot_sec","cam_theme" };

    String strDef(String k) {
        if (k.equals("url")) return "http://homeassistant.local:8123";
        if (k.equals("nzb_url")) return "http://192.168.178.53:8742";
        if (k.equals("deezer_url")) return "https://www.deezer.com/";
        if (k.equals("radio_url")) return "https://radio.midnox.de/listen/midnox/radio.mp3";
        if (k.equals("weather_lat")) return "53.92";
        if (k.equals("weather_lon")) return "10.70";
        if (k.equals("mqtt_port")) return "1883";
        if (k.equals("mqtt_base")) return "midnox-wand";
        if (k.equals("start_view")) return "ha";
        if (k.equals("pin")) return "0000";
        for (int i = 0; i < TAB_KEYS.length; i++) if (k.equals("tab_name_" + TAB_KEYS[i])) return TAB_DEF[i];
        for (int i = 1; i <= 5; i++) if (k.equals("img_name" + i)) return "Bild " + i;
        return "";
    }
    boolean boolDef(String k) {
        if (k.equals("always_on") || k.equals("night_on") || k.equals("mqtt_on") || k.equals("rot_on")) return false;
        return true;   // deezer_app, saver_*, lock, wake_*, tab_vis_* -> an
    }
    int intDef(String k) {
        if (k.equals("saver_min")) return 2;
        if (k.equals("night_from")) return 22;
        if (k.equals("night_to")) return 6;
        if (k.equals("night_bright")) return 25;
        if (k.equals("rot_sec")) return 30;
        if (k.equals("cam_theme")) return 1;
        return 0;   // reload_min
    }

    String stateJson() {
        try {
            JSONObject j = new JSONObject();
            for (String k : CFG_STR) j.put(k, p.getString(k, strDef(k)));
            for (String k : CFG_BOOL) j.put(k, p.getBoolean(k, boolDef(k)));
            for (String k : CFG_INT) j.put(k, p.getInt(k, intDef(k)));
            j.put("mqtt_status", mqtt != null ? mqtt.status
                    : (p.getBoolean("mqtt_on", false) ? "nicht gestartet" : "deaktiviert"));
            return j.toString();
        } catch (Exception e) { return "{}"; }
    }

    void applyConfig(JSONObject j) {
        android.content.SharedPreferences.Editor e = p.edit();
        for (String k : CFG_STR) if (j.has(k)) e.putString(k, j.optString(k));
        for (String k : CFG_BOOL) if (j.has(k)) e.putBoolean(k, j.optBoolean(k));
        for (String k : CFG_INT) if (j.has(k)) e.putInt(k, j.optInt(k, intDef(k)));
        e.apply();
        runOnUiThread(new Runnable() { public void run() {
            try {
                camThemeIdx = p.getInt("cam_theme", 1);
                try { if (p.getBoolean("lock", true)) tryLockTask(); else stopLockTask(); } catch (Exception ex) {}
                applyCamTheme();
                nightApplied = !isNight();
                ensureCameraPermission();
                applyMode();
                rebuildRail();
                startMqtt();
                loadConfiguredUrl();
            } catch (Exception ex) {}
        }});
    }

    // ---------- Seitenleiste ----------
    void buildRail() {
        rail = new LinearLayout(this);
        rail.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(PANEL);
        bg.setCornerRadii(new float[]{ 0,0, dp(22),dp(22), dp(22),dp(22), 0,0 });
        bg.setStroke(dp(1), 0x1AFFFFFF);
        rail.setBackground(bg);
        if (Build.VERSION.SDK_INT >= 21) rail.setElevation(dp(16));
        rail.setPadding(0, dp(20), 0, dp(14));
        rail.setGravity(Gravity.CENTER_HORIZONTAL);

        // Logo
        TextView logo = new TextView(this);
        logo.setText("midnox");
        logo.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        logo.getPaint().setFakeBoldText(true);
        logo.getPaint().setShader(new LinearGradient(0, 0, dp(70), 0, ACCENT_A, ACCENT_B, Shader.TileMode.CLAMP));
        logo.setGravity(Gravity.CENTER);
        rail.addView(logo);
        TextView sub = new TextView(this);
        sub.setText("W A N D");
        sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 8);
        sub.setTextColor(MUTED);
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, dp(1), 0, dp(18));
        rail.addView(sub);

        tabViews.clear();
        final int[] order = new int[TAB_KEYS.length];
        for (int i = 0; i < TAB_KEYS.length; i++) order[i] = p.getInt("tab_order_" + TAB_KEYS[i], i);
        Integer[] ix = new Integer[TAB_KEYS.length];
        for (int i = 0; i < ix.length; i++) ix[i] = i;
        java.util.Arrays.sort(ix, new java.util.Comparator<Integer>() {
            public int compare(Integer a, Integer b) { return order[a] - order[b]; }
        });
        for (int oi = 0; oi < ix.length; oi++) {
            final int i = ix[oi];
            if (!p.getBoolean("tab_vis_" + TAB_KEYS[i], true)) continue;
            final String key = TAB_KEYS[i];
            String name = p.getString("tab_name_" + key, TAB_DEF[i]);
            LinearLayout t = tab(TAB_ICONS[i], name, new Runnable() { public void run() {
                if ("radio".equals(key)) showRadioPicker(); else selectView(key);
            }});
            tabViews.put(key, t);
            rail.addView(t);
        }

        // Radio-Panel: fester Sendername + Lautstärke (nur sichtbar wenn Radio läuft)
        radioPanel = new LinearLayout(this);
        radioPanel.setOrientation(LinearLayout.VERTICAL);
        radioPanel.setGravity(Gravity.CENTER_HORIZONTAL);
        radioPanel.setVisibility(View.GONE);
        radioPanel.setPadding(dp(4), dp(8), dp(4), dp(4));
        stationLabel = new TextView(this);
        stationLabel.setTextColor(0xFFCBD0DE);
        stationLabel.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
        stationLabel.setGravity(Gravity.CENTER);
        stationLabel.setMaxLines(2);
        stationLabel.setEllipsize(TextUtils.TruncateAt.END);
        radioPanel.addView(stationLabel);
        SeekBar vb = new SeekBar(this);
        vb.setMax(100);
        vb.setProgress(radioVol);
        vb.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int v, boolean fromUser) { radioVol = v; applyVolume(); lastTouch = System.currentTimeMillis(); if (railOpen) scheduleRailHide(); }
            public void onStartTrackingTouch(SeekBar s) {}
            public void onStopTrackingTouch(SeekBar s) { p.edit().putInt("radio_vol", radioVol).apply(); }
        });
        LinearLayout.LayoutParams vlp = new LinearLayout.LayoutParams(dp(66), LinearLayout.LayoutParams.WRAP_CONTENT);
        vlp.topMargin = dp(4);
        radioPanel.addView(vb, vlp);
        LinearLayout.LayoutParams rplp = new LinearLayout.LayoutParams(dp(78), LinearLayout.LayoutParams.WRAP_CONTENT);
        rplp.topMargin = dp(6);
        rail.addView(radioPanel, rplp);

        View spacer = new View(this);
        rail.addView(spacer, new LinearLayout.LayoutParams(0, 0, 1f));

        updateRow = new TextView(this);
        updateRow.setTextColor(0xFFFFD60A);
        updateRow.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        updateRow.setGravity(Gravity.CENTER);
        updateRow.setPadding(dp(4), dp(6), dp(4), dp(6));
        updateRow.setVisibility(View.GONE);
        updateRow.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            closeRail(); confirmInstallUpdate();
        }});
        rail.addView(updateRow, new LinearLayout.LayoutParams(dp(78), -2));

        LinearLayout gear = tab(IconView.GEAR, "Einstellungen", new Runnable(){ public void run(){ closeRail(); askPin(); }});
        rail.addView(gear);

        FrameLayout.LayoutParams rlp = new FrameLayout.LayoutParams(railW, -1);
        rlp.gravity = Gravity.LEFT;
        rail.setTranslationX(-railW);
        rail.setVisibility(View.GONE);
        root.addView(rail, rlp);

        if (radioOn && radioPanel != null) {
            radioPanel.setVisibility(View.VISIBLE);
            if (stationLabel != null) stationLabel.setText(stationName);
        }
        refreshTabs();
        showUpdate();
    }

    void showUpdate() {
        if (updateRow == null) return;
        if (updateVer != null) { updateRow.setText("● Update " + updateVer); updateRow.setVisibility(View.VISIBLE); }
        else updateRow.setVisibility(View.GONE);
    }

    void confirmInstallUpdate() {
        if (updateUrl == null || updateUrl.isEmpty()) { Toast.makeText(this, "Kein Update verfügbar", Toast.LENGTH_SHORT).show(); return; }
        new AlertDialog.Builder(this, DLG)
            .setTitle("Update installieren")
            .setMessage("Version " + (updateVer == null ? "" : updateVer) + " jetzt laden und installieren? Die App startet dabei kurz neu.")
            .setPositiveButton("Jetzt installieren", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { installUpdate(); } })
            .setNegativeButton("Abbrechen", null)
            .show();
    }

    void installUpdate() {
        final String url = updateUrl;
        if (url == null || url.isEmpty()) return;
        Toast.makeText(this, "Update wird geladen …", Toast.LENGTH_SHORT).show();
        new Thread(new Runnable() { public void run() {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(60000);
                c.setInstanceFollowRedirects(true);
                c.setRequestProperty("User-Agent", "midnox-wand");
                int len = c.getContentLength();
                java.io.InputStream is = c.getInputStream();
                android.content.pm.PackageInstaller pi = getPackageManager().getPackageInstaller();
                android.content.pm.PackageInstaller.SessionParams params =
                    new android.content.pm.PackageInstaller.SessionParams(android.content.pm.PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                if (len > 0) params.setSize(len);
                final int sid = pi.createSession(params);
                android.content.pm.PackageInstaller.Session session = pi.openSession(sid);
                java.io.OutputStream out = session.openWrite("wand.apk", 0, len > 0 ? len : -1);
                byte[] buf = new byte[65536]; int n;
                while ((n = is.read(buf)) > 0) out.write(buf, 0, n);
                session.fsync(out); out.close(); is.close();
                Intent it = new Intent(MainActivity.this, MainActivity.class).setAction("de.midnox.wand.INSTALL");
                android.app.PendingIntent pend = android.app.PendingIntent.getActivity(
                    MainActivity.this, sid, it, android.app.PendingIntent.FLAG_UPDATE_CURRENT);
                session.commit(pend.getIntentSender());
                session.close();
            } catch (final Exception e) {
                h.post(new Runnable() { public void run() {
                    Toast.makeText(MainActivity.this, "Update fehlgeschlagen – öffne Browser", Toast.LENGTH_LONG).show();
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {}
                }});
            }
        }}).start();
    }

    // Das System meldet nach dem Download „Bestätigung nötig" über ein Intent – hier abfangen und den Installieren-Dialog zeigen
    void handleInstallResult(Intent intent) {
        if (intent == null) return;
        int status = intent.getIntExtra(android.content.pm.PackageInstaller.EXTRA_STATUS, -999);
        if (status == -999) return;
        if (status == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Object extra = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (extra instanceof Intent) {
                Intent confirm = (Intent) extra;
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(confirm); } catch (Exception ignored) {}
            }
        } else if (status != android.content.pm.PackageInstaller.STATUS_SUCCESS) {
            String msg = intent.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE);
            Toast.makeText(this, "Update fehlgeschlagen" + (msg != null ? ": " + msg : ""), Toast.LENGTH_LONG).show();
        }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleInstallResult(intent);
    }

    void fetchUpdateInfo() {
        new Thread(new Runnable() { public void run() {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL("https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/store.json").openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestProperty("User-Agent", "midnox-wand");
                java.io.InputStream is = c.getInputStream();
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n;
                while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
                is.close();
                JSONObject app = findApp(new JSONTokener(bo.toString("UTF-8")).nextValue(), "midnox-wand");
                if (app == null) return;
                String rv = app.optString("version", ""), ru = app.optString("url", "");
                String local = "0";
                try { local = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception ignored) {}
                if (!rv.isEmpty() && newerVersion(rv, local)) {
                    updateVer = rv; updateUrl = ru;
                    h.post(new Runnable() { public void run() { showUpdate(); } });
                }
            } catch (Exception ignored) {}
        }}).start();
    }

    JSONObject findApp(Object o, String id) {
        if (o instanceof JSONObject) {
            JSONObject j = (JSONObject) o;
            if (id.equals(j.optString("id"))) return j;
            java.util.Iterator<String> it = j.keys();
            while (it.hasNext()) { JSONObject r = findApp(j.opt(it.next()), id); if (r != null) return r; }
        } else if (o instanceof JSONArray) {
            JSONArray a = (JSONArray) o;
            for (int i = 0; i < a.length(); i++) { JSONObject r = findApp(a.opt(i), id); if (r != null) return r; }
        }
        return null;
    }

    static boolean newerVersion(String remote, String local) {
        try {
            String[] a = remote.split("\\."), b = local.split("\\.");
            int nn = Math.max(a.length, b.length);
            for (int i = 0; i < nn; i++) {
                int x = i < a.length ? Integer.parseInt(a[i].replaceAll("[^0-9]", "")) : 0;
                int y = i < b.length ? Integer.parseInt(b[i].replaceAll("[^0-9]", "")) : 0;
                if (x != y) return x > y;
            }
        } catch (Exception ignored) {}
        return false;
    }

    void rebuildRail() {
        if (rail != null) root.removeView(rail);
        railOpen = false;
        buildRail();
    }

    LinearLayout tab(int icon, String label, final Runnable onTap) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setGravity(Gravity.CENTER);
        c.setClickable(true);
        c.setPadding(0, dp(9), 0, dp(9));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(72), LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(4); lp.bottomMargin = dp(4);
        c.setLayoutParams(lp);

        IconView iv = new IconView(this, icon);
        iv.setColor(MUTED);
        c.addView(iv, new LinearLayout.LayoutParams(dp(26), dp(26)));

        TextView t = new TextView(this);
        t.setText(label);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        t.setTextColor(MUTED);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, dp(5), 0, 0);
        c.addView(t);

        c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            lastTouch = System.currentTimeMillis();
            onTap.run();
        }});
        return c;
    }

    void setTabActive(LinearLayout c, boolean active) {
        if (c == null) return;
        int col = active ? Color.WHITE : MUTED;
        ((IconView) c.getChildAt(0)).setColor(col);
        ((TextView) c.getChildAt(1)).setTextColor(col);
        if (active) {
            GradientDrawable g = new GradientDrawable(
                    GradientDrawable.Orientation.TL_BR, new int[]{ ACCENT_A, ACCENT_B });
            g.setCornerRadius(dp(16));
            c.setBackground(g);
        } else {
            c.setBackground(null);
        }
    }

    void refreshTabs() {
        for (java.util.Map.Entry<String, LinearLayout> e : tabViews.entrySet()) {
            String k = e.getKey();
            setTabActive(e.getValue(), "radio".equals(k) ? radioOn : k.equals(currentView));
        }
    }

    String viewUrl(String v) {
        if ("ha".equals(v)) return p.getString("url", "");
        if ("deezer".equals(v)) return p.getString("deezer_url", "https://www.deezer.com/");
        return p.getString(v + "_url", "");
    }

    void selectView(String v) {
        hideImage(); closeGallery();
        // Deezer: immer die App öffnen (falls aktiviert). Fehlt die App -> Play Store, nicht der Webplayer.
        if ("deezer".equals(v) && p.getBoolean("deezer_app", true)) {
            closeRail();
            if (!launchDeezerApp()) openDeezerInstall();
            return;
        }
        currentView = v;
        refreshTabs();
        closeRail();
        if ("cam".equals(v)) { camFull = -1; startCam(); return; }
        stopCam();
        if ("bilder".equals(v)) { openGallery(); return; }
        loadView(viewUrl(v));
        publishView();
    }

    boolean launchDeezerApp() {
        String[] pkgs = { "com.deezer.android.app", "deezer.android.app" };
        for (String pkg : pkgs) {
            Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
            if (i != null) { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { startActivity(i); return true; } catch (Exception ignored) {} }
        }
        return false;
    }

    void openDeezerInstall() {
        Toast.makeText(this, "Deezer-App nicht gefunden – Play Store wird geöffnet", Toast.LENGTH_SHORT).show();
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.deezer.android.app")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.deezer.android.app")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
            catch (Exception ignored) {}
        }
    }

    ArrayList<String[]> camList() {   // je Eintrag: [url, name]
        ArrayList<String[]> list = new ArrayList<String[]>();
        for (int i = 1; i <= 4; i++) {
            String u = p.getString("cam_url" + i, "").trim();
            if (u.isEmpty()) continue;
            String nm = p.getString("cam_name" + i, "").trim();
            if (nm.isEmpty()) nm = "Kamera " + i;
            list.add(new String[]{ u, nm });
        }
        if (list.isEmpty()) {   // Rückwärtskompatibel zur alten Einzel-URL
            String u = p.getString("cam_url", "").trim();
            if (!u.isEmpty()) list.add(new String[]{ u, "Kamera 1" });
        }
        return list;
    }

    void ensureLibVlc() {
        if (libVlc != null) return;
        ArrayList<String> o = new ArrayList<String>();
        o.add("--rtsp-tcp");
        o.add("--network-caching=300");
        o.add("--no-drop-late-frames");
        o.add("--no-skip-frames");
        o.add("--no-audio");           // Überwachungs-Grid: stumm
        libVlc = new LibVLC(this, o);
    }

    void layoutCams(ArrayList<Integer> show, ArrayList<String[]> all) {
        camContainer.removeAllViews();
        for (int i = 0; i < 4; i++) { vlcSurfaces[i] = null; camStatus[i] = null; camDot[i] = null; camTs[i] = null; camCells[i] = null; }
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        camContainer.addView(box, new FrameLayout.LayoutParams(-1, -1));
        int n = show.size();
        int[] rowCols;                       // Spalten je Zeile – saubere Anordnung
        if (n <= 1) rowCols = new int[]{ 1 };
        else if (n == 2) rowCols = new int[]{ 1, 1 };   // übereinander: nutzt den Querbildschirm besser
        else if (n == 3) rowCols = new int[]{ 2, 1 };
        else rowCols = new int[]{ 2, 2 };
        int slot = 0;
        for (int cols : rowCols) {
            LinearLayout rowL = new LinearLayout(this);
            rowL.setOrientation(LinearLayout.HORIZONTAL);
            box.addView(rowL, new LinearLayout.LayoutParams(-1, 0, 1f));
            for (int c = 0; c < cols && slot < n; c++) {
                int global = show.get(slot);
                FrameLayout cell = makeCell(slot, global, all.get(global)[1]);
                LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(0, -1, 1f);
                clp.setMargins(dp(5), dp(5), dp(5), dp(5));
                rowL.addView(cell, clp);
                slot++;
            }
        }
    }

    void applyCamTheme() {
        boolean scene = ctC(T_MASCOT) != 0;   // Profi hat keine Szene
        if (camContainer != null) camContainer.setBackgroundColor(ctC(T_BG));
        if (camBar != null) {
            int top = withA(ctC(T_BARA), 0xF0), bot = withA(darken(ctC(T_BARA), 0.30f), 0xC0);
            camBar.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{ top, bot }));
        }
        if (camLiveDot != null) {
            GradientDrawable ld = new GradientDrawable(); ld.setShape(GradientDrawable.OVAL); ld.setColor(ctC(T_ACCENT));
            camLiveDot.setBackground(ld);
        }
        if (camLiveTx != null) camLiveTx.setTextColor(ctC(T_ACCENT));
        if (camBarTitle != null) camBarTitle.setTextColor(ctC(T_TITLE));
        if (camScene != null) {
            camScene.setVisibility((scene && camBar != null && camBar.getVisibility() == View.VISIBLE) ? View.VISIBLE : View.GONE);
            camScene.set(ctC(T_MASCOT), ctC(T_ACCENT), ctC(T_HILL1), ctC(T_HILL2), ctC(T_SUN), ctC(T_NIGHT) == 1);
        }
    }

    FrameLayout makeCell(int slot, final int global, String name) {
        FrameLayout cell = new FrameLayout(this);
        cell.setBackgroundColor(ctC(T_MATTE));
        camCells[slot] = cell;
        SurfaceView sv = new SurfaceView(this);
        FrameLayout.LayoutParams svlp = new FrameLayout.LayoutParams(-1, -1);   // wird nach dem Start auf das Videoformat zentriert
        svlp.gravity = Gravity.CENTER; svlp.setMargins(dp(4), dp(4), dp(4), dp(4));
        cell.addView(sv, svlp);
        vlcSurfaces[slot] = sv;

        // Verlauf unten für die Namensleiste
        View grad = new View(this);
        grad.setBackground(new GradientDrawable(GradientDrawable.Orientation.BOTTOM_TOP, new int[]{ 0xDD000000, 0x00000000 }));
        FrameLayout.LayoutParams glp = new FrameLayout.LayoutParams(-1, dp(54)); glp.gravity = Gravity.BOTTOM;
        cell.addView(grad, glp);

        // Live-Punkt + Kameraname
        LinearLayout nameRow = new LinearLayout(this);
        nameRow.setOrientation(LinearLayout.HORIZONTAL);
        nameRow.setGravity(Gravity.CENTER_VERTICAL);
        nameRow.setPadding(dp(13), 0, dp(13), dp(11));
        View dot = new View(this);
        GradientDrawable dg = new GradientDrawable(); dg.setShape(GradientDrawable.OVAL); dg.setColor(ST_ORANGE);
        dot.setBackground(dg);
        LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(dp(10), dp(10)); dlp.rightMargin = dp(9);
        nameRow.addView(dot, dlp);
        camDot[slot] = dot;
        TextView lbl = new TextView(this);
        lbl.setText(name == null ? "" : name.toUpperCase(java.util.Locale.GERMANY));
        lbl.setTextColor(0xFFFFFFFF);
        lbl.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        lbl.setTypeface(Typeface.DEFAULT_BOLD);
        lbl.setLetterSpacing(0.08f);
        lbl.setMaxLines(1); lbl.setEllipsize(TextUtils.TruncateAt.END);
        lbl.setShadowLayer(dp(4), 0, dp(1), 0xCC000000);
        nameRow.addView(lbl);
        FrameLayout.LayoutParams nrlp = new FrameLayout.LayoutParams(-1, -2); nrlp.gravity = Gravity.BOTTOM;
        cell.addView(nameRow, nrlp);

        // Zeitstempel oben rechts (CCTV-Look)
        TextView ts = new TextView(this);
        ts.setText("");
        ts.setTextColor(0xFFEDEFF7);
        ts.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        ts.setTypeface(Typeface.MONOSPACE);
        ts.setLetterSpacing(0.02f);
        ts.setShadowLayer(dp(3), 0, dp(1), 0xE6000000);
        ts.setPadding(dp(9), dp(4), dp(9), dp(4));
        GradientDrawable tsbg = new GradientDrawable();
        tsbg.setColor(0x73000000); tsbg.setCornerRadius(dp(6));
        ts.setBackground(tsbg);
        FrameLayout.LayoutParams tslp = new FrameLayout.LayoutParams(-2, -2);
        tslp.gravity = Gravity.TOP | Gravity.RIGHT; tslp.setMargins(0, dp(9), dp(9), 0);
        cell.addView(ts, tslp);
        camTs[slot] = ts;

        // Statusmeldung mittig
        TextView stt = new TextView(this);
        stt.setText("Verbinde …"); stt.setTextColor(0xFFE6E8F2);
        stt.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        stt.setBackground(pill(0xB3000000, 0x33FFFFFF, dp(20)));
        stt.setPadding(dp(14), dp(6), dp(14), dp(6));
        FrameLayout.LayoutParams stlp = new FrameLayout.LayoutParams(-2, -2); stlp.gravity = Gravity.CENTER;
        cell.addView(stt, stlp);
        camStatus[slot] = stt;

        // Tapper (Vollbild)
        View tapper = new View(this);
        tapper.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            camFull = (camFull == global) ? -1 : global;
            startCam();
        }});
        cell.addView(tapper, new FrameLayout.LayoutParams(-1, -1));

        // Rahmen über allem
        GradientDrawable frame = new GradientDrawable();
        frame.setColor(0x00000000);
        frame.setStroke(Math.max(1, Math.round(1.6f * getResources().getDisplayMetrics().density)), ctC(T_FRAME));
        frame.setCornerRadius(dp(8));
        cell.setForeground(frame);
        return cell;
    }

    void releasePlayers() {
        for (int i = 0; i < 4; i++) {
            org.videolan.libvlc.MediaPlayer mp = vlcPlayers[i];
            if (mp != null) {
                try { mp.setEventListener(null); } catch (Exception ignored) {}
                try { mp.stop(); } catch (Exception ignored) {}
                try { mp.getVLCVout().detachViews(); } catch (Exception ignored) {}
                try { mp.release(); } catch (Exception ignored) {}
                vlcPlayers[i] = null;
            }
        }
    }

    void releaseSlot(int slot) {
        if (slot < 0 || slot >= 4) return;
        org.videolan.libvlc.MediaPlayer mp = vlcPlayers[slot];
        if (mp != null) {
            try { mp.setEventListener(null); } catch (Exception ignored) {}
            try { mp.stop(); } catch (Exception ignored) {}
            try { mp.getVLCVout().detachViews(); } catch (Exception ignored) {}
            try { mp.release(); } catch (Exception ignored) {}
            vlcPlayers[slot] = null;
        }
    }

    void startCam() {
        wake();
        ArrayList<String[]> all = camList();
        camContainer.setVisibility(View.VISIBLE);
        if (camBar != null) { camBar.setVisibility(View.VISIBLE); updateKeepLabel(); applyCamTheme(); h.removeCallbacks(camClockTick); h.post(camClockTick); }
        releasePlayers();
        if (all.isEmpty()) {
            camMsg.setText("Keine Kamera-URL im Admin hinterlegt.");
            camMsg.setVisibility(View.VISIBLE);
            camContainer.removeAllViews();
            return;
        }
        camMsg.setVisibility(View.GONE);
        ensureLibVlc();
        ArrayList<Integer> show = new ArrayList<Integer>();
        if (camFull >= 0 && camFull < all.size()) show.add(camFull);         // Vollbild
        else for (int i = 0; i < Math.min(all.size(), 4); i++) show.add(i);  // Raster
        layoutCams(show, all);
        camActive = true;
        for (int i = 0; i < 4; i++) camSW[i] = false;   // jeder Stream startet mit Hardware-Decoding
        for (int slot = 0; slot < show.size(); slot++) {
            createPlayer(slot, all.get(show.get(slot))[0]);
        }
        publishView();
    }

    void createPlayer(final int slot, final String url) {
        try {
            org.videolan.libvlc.MediaPlayer mp = new org.videolan.libvlc.MediaPlayer(libVlc);
            vlcPlayers[slot] = mp;
            IVLCVout vout = mp.getVLCVout();
            vout.setVideoView(vlcSurfaces[slot]);
            vout.attachViews(new org.videolan.libvlc.interfaces.IVLCVout.OnNewVideoLayoutListener() {
                public void onNewVideoLayout(org.videolan.libvlc.interfaces.IVLCVout v,
                        final int width, final int height, final int vw, final int vh, final int sarN, final int sarD) {
                    if (width == 0 || height == 0) return;
                    h.post(new Runnable() { public void run() {
                        double dw = (vw > 0 ? vw : width), dh = (vh > 0 ? vh : height);
                        if (sarN > 0 && sarD > 0 && sarN != sarD) dw = dw * sarN / sarD;
                        fitSurfaceTo(slot, dw, dh);
                    }});
                }
            });
            mp.setEventListener(new org.videolan.libvlc.MediaPlayer.EventListener() {
                public void onEvent(org.videolan.libvlc.MediaPlayer.Event ev) {
                    final int t = ev.type;
                    h.post(new Runnable() { public void run() {
                        if (t == org.videolan.libvlc.MediaPlayer.Event.Playing) { camState(slot, ST_GREEN, null); fitSurface(slot, 0); }
                        else if (t == org.videolan.libvlc.MediaPlayer.Event.Vout) fitSurface(slot, 0);
                        else if (t == org.videolan.libvlc.MediaPlayer.Event.Opening) camState(slot, ST_ORANGE, "Verbinde …");
                        else if (t == org.videolan.libvlc.MediaPlayer.Event.EncounteredError
                                || t == org.videolan.libvlc.MediaPlayer.Event.EndReached) {
                            if (!camSW[slot]) {   // Hardware-Decoding gescheitert -> einmal in Software probieren (z. B. H.265)
                                camSW[slot] = true;
                                camState(slot, ST_ORANGE, "Verbinde (Software) …");
                                releaseSlot(slot);
                                if (camActive) h.postDelayed(new Runnable() { public void run() { if (camActive) createPlayer(slot, url); } }, 800);
                            } else {
                                camState(slot, ST_RED, "Offline – neuer Versuch …");
                                scheduleCamRetry();
                            }
                        }
                    }});
                }
            });
            Media m = new Media(libVlc, Uri.parse(url));
            m.setHWDecoderEnabled(!camSW[slot], false);
            m.addOption(":network-caching=300");
            m.addOption(":rtsp-tcp");
            mp.setMedia(m);
            m.release();
            mp.play();
            try { mp.setAspectRatio(null); mp.setScale(0f); } catch (Exception ignored) {}   // Originalformat (Letterbox), kein Beschnitt
        } catch (Exception e) {
            camMsg.setText("Kamera-Fehler: " + e.getMessage());
            camMsg.setVisibility(View.VISIBLE);
        }
    }

    // Surface auf das echte Videoformat zuschneiden und mittig in die Kachel setzen (echtes Letterbox, kein einseitiger Balken)
    void fitSurface(final int slot, final int tries) {
        if (slot < 0 || slot >= 4) return;
        final org.videolan.libvlc.MediaPlayer mp = vlcPlayers[slot];
        final SurfaceView sv = vlcSurfaces[slot];
        final FrameLayout cell = camCells[slot];
        if (mp == null || sv == null || cell == null) return;
        org.videolan.libvlc.Media.VideoTrack vt = null;
        try { vt = mp.getCurrentVideoTrack(); } catch (Exception ignored) {}
        int cw = cell.getWidth() - dp(8), chh = cell.getHeight() - dp(8);
        if (vt == null || vt.width == 0 || vt.height == 0 || cw <= 0 || chh <= 0) {
            if (tries < 12) h.postDelayed(new Runnable() { public void run() { fitSurface(slot, tries + 1); } }, 400);
            return;
        }
        double vw = vt.width, vh = vt.height;
        if (vt.sarNum > 0 && vt.sarDen > 0) vw = vw * vt.sarNum / vt.sarDen;
        double scale = Math.min(cw / vw, chh / vh);
        int w = (int) Math.round(vw * scale), hgt = (int) Math.round(vh * scale);
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) sv.getLayoutParams();
        if (lp.width == w && lp.height == hgt) return;
        lp.width = w; lp.height = hgt; lp.gravity = Gravity.CENTER; lp.setMargins(0, 0, 0, 0);
        sv.setLayoutParams(lp);
    }

    // Surface exakt auf die von libVLC gemeldeten Videomaße zentrieren
    void fitSurfaceTo(int slot, double vw, double vh) {
        if (slot < 0 || slot >= 4 || vw <= 0 || vh <= 0) return;
        SurfaceView sv = vlcSurfaces[slot];
        FrameLayout cell = camCells[slot];
        if (sv == null || cell == null) return;
        int cw = cell.getWidth() - dp(8), chh = cell.getHeight() - dp(8);
        if (cw <= 0 || chh <= 0) return;
        double scale = Math.min(cw / vw, chh / vh);
        int w = (int) Math.round(vw * scale), hgt = (int) Math.round(vh * scale);
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) sv.getLayoutParams();
        if (lp.width == w && lp.height == hgt) return;
        lp.width = w; lp.height = hgt; lp.gravity = Gravity.CENTER; lp.setMargins(0, 0, 0, 0);
        sv.setLayoutParams(lp);
    }

    void camState(int slot, int color, String status) {
        if (slot < 0 || slot >= 4) return;
        if (camDot[slot] != null && camDot[slot].getBackground() instanceof GradientDrawable)
            ((GradientDrawable) camDot[slot].getBackground()).setColor(color);
        if (camStatus[slot] != null) {
            if (status == null) camStatus[slot].setVisibility(View.GONE);
            else { camStatus[slot].setText(status); camStatus[slot].setVisibility(View.VISIBLE); }
        }
    }

    final Runnable camRetry = new Runnable() { public void run() {
        if (camActive && "cam".equals(currentView) && !asleep) startCam();
    }};
    void scheduleCamRetry() {
        if (!camActive) return;
        h.removeCallbacks(camRetry);
        h.postDelayed(camRetry, 6000);
    }

    void stopCam() {
        camActive = false;
        camFull = -1;
        h.removeCallbacks(camRetry);
        releasePlayers();
        if (camContainer != null) { camContainer.removeAllViews(); camContainer.setVisibility(View.GONE); }
        if (camMsg != null) camMsg.setVisibility(View.GONE);
        if (camBar != null) camBar.setVisibility(View.GONE);   // Timer läuft weiter, nur Leiste aus
        if (camScene != null) camScene.setVisibility(View.GONE);
        h.removeCallbacks(camClockTick);
    }

    final Runnable camClockTick = new Runnable() { public void run() {
        java.util.Date now = new java.util.Date();
        if (camClock != null) camClock.setText(new java.text.SimpleDateFormat("EEE  HH:mm:ss", java.util.Locale.GERMANY).format(now));
        String stamp = new java.text.SimpleDateFormat("dd.MM.yyyy  HH:mm:ss", java.util.Locale.GERMANY).format(now);
        for (int i = 0; i < camTs.length; i++) if (camTs[i] != null) camTs[i].setText(stamp);
        h.postDelayed(camClockTick, 1000);
    }};

    void showKeepDialog() {
        final boolean active = keepAwakeUntil > System.currentTimeMillis();
        final int[] mins = { 5, 10, 15, 30, 45, 60, 90, 120 };
        final String[] opts = new String[mins.length + (active ? 1 : 0)];
        for (int i = 0; i < mins.length; i++) opts[i] = mins[i] + " Minuten";
        if (active) opts[mins.length] = "Aus";
        new AlertDialog.Builder(this, DLG).setTitle("Display anlassen")
            .setItems(opts, new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                if (w < mins.length) {
                    keepAwakeUntil = System.currentTimeMillis() + mins[w] * 60000L;
                    wake();
                    h.removeCallbacks(keepTick); h.post(keepTick);
                    Toast.makeText(MainActivity.this, "Display bleibt " + mins[w] + " Min an", Toast.LENGTH_SHORT).show();
                } else {
                    keepAwakeUntil = 0; h.removeCallbacks(keepTick); updateKeepLabel();
                }
            }}).show();
    }

    final Runnable keepTick = new Runnable() { public void run() {
        if (keepAwakeUntil > System.currentTimeMillis()) {
            lastTouch = System.currentTimeMillis();
            updateKeepLabel();
            h.postDelayed(this, 1000);
        } else { keepAwakeUntil = 0; updateKeepLabel(); }
    }};

    void updateKeepLabel() {
        if (keepBtn == null) return;
        long rem = keepAwakeUntil - System.currentTimeMillis();
        if (rem > 0) {
            long s = rem / 1000;
            keepBtn.setText(String.format(java.util.Locale.GERMANY, "\u2600  %d:%02d", s / 60, s % 60));
            keepBtn.setBackground(pill(0xCC14321A, 0x8835C759, dp(18)));
        } else {
            keepBtn.setText("\u2600  Display anlassen");
            keepBtn.setBackground(pill(0xCC1A1230, 0x66A855F7, dp(18)));
        }
    }

    void openRail() {
        if (railOpen) return;
        railOpen = true;
        refreshTabs();
        scrim.setVisibility(View.VISIBLE);
        scrim.setAlpha(0f);
        scrim.animate().alpha(1f).setDuration(180).start();
        rail.setVisibility(View.VISIBLE);
        rail.animate().translationX(0).setDuration(220).start();
        scheduleRailHide();
    }

    void closeRail() {
        if (!railOpen) return;
        railOpen = false;
        h.removeCallbacks(railHide);
        scrim.animate().alpha(0f).setDuration(160).start();
        h.postDelayed(new Runnable(){ public void run(){ if (!railOpen) scrim.setVisibility(View.GONE); }}, 170);
        rail.animate().translationX(-railW).setDuration(200).start();
        h.postDelayed(new Runnable(){ public void run(){ if (!railOpen) rail.setVisibility(View.GONE); }}, 210);
    }

    final Runnable railHide = new Runnable(){ public void run(){ closeRail(); }};
    void scheduleRailHide() { h.removeCallbacks(railHide); h.postDelayed(railHide, 7000); }

    void setupWeb() {
        WebSettings s = web.getSettings();
        defaultUA = s.getUserAgentString();
        // Desktop-Kennung aus der ECHTEN Geräte-Kennung ableiten -> immer aktuelle Chrome-Version (Deezer akzeptiert so den Browser)
        try {
            desktopUA = defaultUA.replaceAll("\\([^)]*\\)", "(X11; Linux x86_64)").replace(" Mobile Safari", " Safari").replace("; wv", "");
        } catch (Exception e) { desktopUA = DESKTOP_UA; }
        if (desktopUA == null || desktopUA.length() < 20) desktopUA = DESKTOP_UA;
        // Cookies/Login für den Deezer-Webplayer erlauben
        try {
            CookieManager cm = CookieManager.getInstance();
            cm.setAcceptCookie(true);
            if (Build.VERSION.SDK_INT >= 21) cm.setAcceptThirdPartyCookies(web, true);
        } catch (Exception ignored) {}
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(true);                 // Login-Popups (Deezer) erlauben
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        if (Build.VERSION.SDK_INT >= 21) s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setBackgroundColor(BG);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith("http://") || url.startsWith("https://")) return false;
                return true;   // deezer://, intent://, market:// … blocken (kein App-Zwang)
            }
            @Override public void onReceivedError(WebView v, int code, String desc, String url) {
                v.loadData("<html><body style='background:#0a0a0f;color:#eee;font-family:sans-serif;text-align:center;padding-top:30%'>"
                        + "<h2>Keine Verbindung</h2><p>" + desc + "</p><p>" + url + "</p>"
                        + "<p>Neuer Versuch in 10 s …</p></body></html>", "text/html", "UTF-8");
                h.postDelayed(new Runnable() { public void run() { reloadCurrent(); } }, 10000);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) { r.grant(r.getResources()); }
            @Override public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                // Popup (z. B. Deezer-/Social-Login) ins Hauptfenster umleiten, statt zu blocken
                WebView tmp = new WebView(MainActivity.this);
                tmp.getSettings().setJavaScriptEnabled(true);
                tmp.setWebViewClient(new WebViewClient() {
                    @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { web.loadUrl(url); return true; }
                });
                WebView.WebViewTransport t = (WebView.WebViewTransport) resultMsg.obj;
                t.setWebView(tmp);
                resultMsg.sendToTarget();
                return true;
            }
        });
    }

    void openStart() {
        String sv = p.getString("start_view", "ha");
        if (!"ha".equals(sv) && !p.getBoolean("tab_vis_" + sv, true)) sv = "ha";
        if ("cam".equals(sv)) { currentView = "cam"; camFull = -1; refreshTabs(); startCam(); }
        else if ("ha".equals(sv)) loadConfiguredUrl();
        else { currentView = sv; refreshTabs(); loadView(viewUrl(sv)); }
    }

    void loadConfiguredUrl() {
        currentView = "ha";
        java.util.ArrayList<String> ru = rotUrls();
        if (p.getBoolean("rot_on", false) && !ru.isEmpty()) {
            rotIdx = 0; refreshTabs(); applyUA();
            web.loadUrl(ru.get(0)); lastNav = System.currentTimeMillis();
            return;
        }
        String url = p.getString("url", "");
        if (url == null || url.trim().isEmpty()) { openAdmin(true); return; }
        refreshTabs();
        applyUA();
        web.loadUrl(url.trim());
        lastNav = System.currentTimeMillis();
    }

    // ---- Rubrik „Bilder" ----
    void showImage(String spec) {
        final String url = resolveImage(spec);
        if (url == null) { runOnUiThread(new Runnable() { public void run() { hideImage(); } }); return; }
        runOnUiThread(new Runnable() { public void run() { wake(); } });
        new Thread(new Runnable() { public void run() {
            final Bitmap bmp = loadBitmap(url);
            runOnUiThread(new Runnable() { public void run() {
                if (bmp == null) { Toast.makeText(MainActivity.this, "Bild konnte nicht geladen werden", Toast.LENGTH_SHORT).show(); return; }
                imgView.setImageBitmap(bmp);
                imgOverlay.setVisibility(View.VISIBLE);
                imgOverlay.bringToFront();
                wake();
            } });
        } }).start();
    }
    void hideImage() {
        if (imgOverlay == null) return;
        imgOverlay.setVisibility(View.GONE);
        imgView.setImageBitmap(null);
    }
    String resolveImage(String spec) {
        if (spec == null) return null;
        String s = spec.trim();
        if (s.isEmpty() || s.equalsIgnoreCase("off") || s.equalsIgnoreCase("aus") || s.equalsIgnoreCase("hide")) return null;
        for (int i = 1; i <= 5; i++) {
            String nm = p.getString("img_name" + i, "Bild " + i);
            if (s.equalsIgnoreCase(nm)) { String u = p.getString("img_url" + i, "").trim(); return u.isEmpty() ? null : u; }
        }
        if (s.matches("[1-5]")) { String u = p.getString("img_url" + s, "").trim(); return u.isEmpty() ? null : u; }
        return s;
    }
    Bitmap loadBitmap(String url) {
        try {
            if (url.startsWith("/") || url.startsWith("file:")) return BitmapFactory.decodeFile(url.replaceFirst("^file://", ""));
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(true);
            c.setConnectTimeout(8000); c.setReadTimeout(12000);
            c.connect();
            java.io.InputStream in = c.getInputStream();
            Bitmap b = BitmapFactory.decodeStream(in);
            in.close(); c.disconnect();
            return b;
        } catch (Throwable e) { return null; }
    }
    void closeGallery() { if (galleryOverlay != null) { root.removeView(galleryOverlay); galleryOverlay = null; } }
    void openGallery() {
        closeGallery(); wake();
        ScrollView sc = new ScrollView(this);
        sc.setBackgroundColor(0xF2000000);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(28), dp(28), dp(28), dp(28));
        TextView h = new TextView(this); h.setText("Bilder"); h.setTextColor(0xFFFFFFFF);
        h.setTextSize(TypedValue.COMPLEX_UNIT_SP, 26); h.getPaint().setFakeBoldText(true); h.setPadding(0, 0, 0, dp(16));
        col.addView(h);
        int count = 0;
        for (int i = 1; i <= 5; i++) {
            final String u = p.getString("img_url" + i, "").trim();
            if (u.isEmpty()) continue;
            count++;
            final String nm = p.getString("img_name" + i, "Bild " + i);
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL); row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(dp(12), dp(12), dp(12), dp(12)); row.setBackgroundColor(0xFF1A1526);
            final ImageView th = new ImageView(this); th.setScaleType(ImageView.ScaleType.CENTER_CROP);
            th.setBackgroundColor(0xFF0E0B18);
            LinearLayout.LayoutParams tp = new LinearLayout.LayoutParams(dp(170), dp(104)); tp.rightMargin = dp(18);
            row.addView(th, tp);
            TextView lbl = new TextView(this); lbl.setText(nm); lbl.setTextColor(0xFFFFFFFF); lbl.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
            row.addView(lbl);
            LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(-1, -2); rp.bottomMargin = dp(12);
            col.addView(row, rp);
            row.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { showImage(u); } });
            new Thread(new Runnable() { public void run() {
                final Bitmap b = loadBitmap(u);
                runOnUiThread(new Runnable() { public void run() { if (b != null) th.setImageBitmap(b); } });
            } }).start();
        }
        if (count == 0) {
            TextView e = new TextView(this);
            e.setText("Noch keine Bilder hinterlegt.\nIm Admin / auf der PC-Seite unter \u201EBilder\u201C je einen Namen und eine Bild-URL eintragen.");
            e.setTextColor(0xFFB9B9C7); e.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
            col.addView(e);
        }
        TextView close = new TextView(this); close.setText("\u2715  Schlie\u00DFen");
        close.setTextColor(0xFFFF8080); close.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20); close.setPadding(0, dp(24), 0, 0);
        close.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { selectView("ha"); } });
        col.addView(close);
        sc.addView(col);
        galleryOverlay = sc;
        root.addView(galleryOverlay, new FrameLayout.LayoutParams(-1, -1));
        galleryOverlay.bringToFront();
    }

    void reloadCurrent() {
        String url = viewUrl(currentView);
        if (url != null && !url.trim().isEmpty()) { applyUA(); web.loadUrl(url.trim()); }
    }

    java.util.ArrayList<String> rotUrls() {
        java.util.ArrayList<String> l = new java.util.ArrayList<String>();
        for (String s : p.getString("rot_urls", "").split("\\n")) { s = s.trim(); if (!s.isEmpty()) l.add(s); }
        return l;
    }

    final Runnable rotateTick = new Runnable() { public void run() {
        int sec = p.getInt("rot_sec", 30);
        if (p.getBoolean("rot_on", false) && "ha".equals(currentView) && !asleep && sec > 0) {
            java.util.ArrayList<String> u = rotUrls();
            if (u.size() > 1 && System.currentTimeMillis() - lastNav >= sec * 1000L) {
                rotIdx = (rotIdx + 1) % u.size();
                applyUA(); web.loadUrl(u.get(rotIdx)); lastNav = System.currentTimeMillis();
            }
        }
        h.postDelayed(rotateTick, 1000);
    }};

    int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }

    GradientDrawable pill(int fill, int stroke, int radius) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(fill);
        g.setCornerRadius(radius);
        g.setStroke(dp(1), stroke);
        return g;
    }

    // ---------- Ansichten / Radio ----------
    void loadView(String url) {
        wake();
        if (url == null || url.trim().isEmpty()) {
            Toast.makeText(this, "Keine Adresse im Admin hinterlegt", Toast.LENGTH_SHORT).show();
            return;
        }
        applyUA();
        web.loadUrl(url.trim());
        lastNav = System.currentTimeMillis();
    }

    void applyUA() {
        if (web != null) web.getSettings().setUserAgentString("deezer".equals(currentView) ? (desktopUA != null ? desktopUA : DESKTOP_UA) : defaultUA);
    }

    // ----- Senderliste (im Admin erweiterbar) -----
    static final String DEF_STATIONS =
        "[{\"n\":\"89.0 RTL\",\"u\":\"http://webradio.89.0rtl.de/livestream128.m3u\"}," +
        "{\"n\":\"midnox Radio\",\"u\":\"https://radio.midnox.de/listen/midnox/radio.mp3\"}," +
        "{\"n\":\"Deutschlandfunk\",\"u\":\"https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3\"}," +
        "{\"n\":\"1LIVE\",\"u\":\"https://wdr-1live-live.icecast.wdr.de/wdr/1live/live/mp3/128/stream.mp3\"}," +
        "{\"n\":\"NDR 2\",\"u\":\"https://icecast.ndr.de/ndr/ndr2/niedersachsen/mp3/128/stream.mp3\"}]";

    org.json.JSONArray stations() {
        try { return new org.json.JSONArray(p.getString("stations", DEF_STATIONS)); }
        catch (Exception e) { try { return new org.json.JSONArray(DEF_STATIONS); } catch (Exception x) { return new org.json.JSONArray(); } }
    }
    void saveStations(org.json.JSONArray a) { p.edit().putString("stations", a.toString()).apply(); }

    void showRadioPicker() {
        wake();
        final org.json.JSONArray st = stations();
        final java.util.ArrayList<String> labels = new java.util.ArrayList<String>();
        final java.util.ArrayList<Runnable> acts = new java.util.ArrayList<Runnable>();
        final String lastName = p.getString("last_name", "");
        final String lastUrl = p.getString("last_url", "");
        if (!radioOn && !lastName.isEmpty() && !lastUrl.isEmpty()) {
            labels.add("▶  Weiter: " + lastName);
            acts.add(new Runnable() { public void run() { playStation(lastName, lastUrl); } });
        }
        for (int i = 0; i < st.length(); i++) {
            final String nm = st.optJSONObject(i).optString("n", "Sender");
            final String u = st.optJSONObject(i).optString("u", "");
            labels.add((radioOn && u.equals(curUrl) ? "▶  " : "       ") + nm);
            acts.add(new Runnable() { public void run() { playStation(nm, u); } });
        }
        if (radioOn) { labels.add("■  Radio aus"); acts.add(new Runnable() { public void run() { stopRadio(); } }); }
        labels.add("⏱  Sleep-Timer …"); acts.add(new Runnable() { public void run() { sleepTimerDialog(); } });
        labels.add("＋  Sender hinzufügen …"); acts.add(new Runnable() { public void run() { addStationDialog(); } });
        labels.add("✎  Sender verwalten …"); acts.add(new Runnable() { public void run() { manageStationsDialog(); } });
        new AlertDialog.Builder(this, DLG).setTitle("Radiosender")
            .setItems(labels.toArray(new String[0]), new DialogInterface.OnClickListener() {
                public void onClick(DialogInterface d, int w) { acts.get(w).run(); }
            }).show();
    }

    final Runnable radioSleep = new Runnable() { public void run() { stopRadio(); } };
    void sleepTimerDialog() {
        final int[] mins = { 15, 30, 45, 60, 90, 120 };
        final String[] opts = { "15 Minuten", "30 Minuten", "45 Minuten", "60 Minuten", "90 Minuten", "120 Minuten", "Aus" };
        new AlertDialog.Builder(this, DLG).setTitle("Sleep-Timer")
            .setItems(opts, new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                h.removeCallbacks(radioSleep);
                if (w < mins.length) {
                    h.postDelayed(radioSleep, mins[w] * 60000L);
                    Toast.makeText(MainActivity.this, "Radio stoppt in " + opts[w], Toast.LENGTH_SHORT).show();
                } else {
                    Toast.makeText(MainActivity.this, "Sleep-Timer aus", Toast.LENGTH_SHORT).show();
                }
            }}).show();
    }

    void addStationDialog() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(18); box.setPadding(pad, pad, pad, pad);
        final EditText name = add(box, "Name", "");
        final EditText u = add(box, "Stream-URL (mp3/aac/m3u8)", "http://");
        u.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        new AlertDialog.Builder(this, DLG).setTitle("Sender hinzufügen").setView(wrapScroll(box))
            .setPositiveButton("Speichern", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                String nm = name.getText().toString().trim(), ur = u.getText().toString().trim();
                if (nm.isEmpty() || ur.isEmpty() || ur.equals("http://")) return;
                org.json.JSONArray a = stations();
                try { org.json.JSONObject o = new org.json.JSONObject(); o.put("n", nm); o.put("u", ur); a.put(o); } catch (Exception ignored) {}
                saveStations(a);
                playStation(nm, ur);
            }})
            .setNegativeButton("Abbrechen", null).show();
    }

    void manageStationsDialog() {
        final org.json.JSONArray st = stations();
        final int n = st.length();
        final String[] names = new String[n];
        final boolean[] checked = new boolean[n];
        for (int i = 0; i < n; i++) names[i] = st.optJSONObject(i).optString("n", "Sender");
        new AlertDialog.Builder(this, DLG).setTitle("Sender löschen")
            .setMultiChoiceItems(names, checked, new DialogInterface.OnMultiChoiceClickListener() {
                public void onClick(DialogInterface d, int which, boolean isChecked) { checked[which] = isChecked; }
            })
            .setPositiveButton("Löschen", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                org.json.JSONArray a = new org.json.JSONArray();
                for (int i = 0; i < n; i++) if (!checked[i]) a.put(st.optJSONObject(i));
                saveStations(a);
            }})
            .setNegativeButton("Abbrechen", null).show();
    }

    void playStation(String name, String url) {
        if (url == null || url.trim().isEmpty()) return;
        stationName = name;
        curUrl = url.trim();
        p.edit().putString("last_name", name).putString("last_url", curUrl).apply();
        startRadio();
    }

    void toggleRadio() { if (radioOn) stopRadio(); else startRadio(); }

    void startRadio() {
        if (curUrl == null || curUrl.isEmpty()) {
            curUrl = p.getString("last_url", "https://radio.midnox.de/listen/midnox/radio.mp3");
            stationName = p.getString("last_name", "midnox Radio");
        }
        final String raw = curUrl;
        stopRadioPlayer();
        radioOn = true;
        npText.setVisibility(View.VISIBLE);
        npText.setText("♪ " + stationName);
        if (stationLabel != null) stationLabel.setText(stationName);
        if (radioPanel != null) radioPanel.setVisibility(View.VISIBLE);
        refreshTabs();
        String low = raw.toLowerCase();
        if (low.endsWith(".m3u") || low.endsWith(".pls")) {   // echte Playlists auflösen (.m3u8 = HLS bleibt direkt)
            new Thread(new Runnable() { public void run() {
                final String real = resolvePlaylist(raw);
                h.post(new Runnable() { public void run() { if (radioOn) playStream(real != null ? real : raw, raw); } });
            }}).start();
        } else {
            playStream(raw, raw);
        }
    }

    void playStream(final String url, final String raw) {
        if (!radioOn) return;
        stopRadioPlayer();
        try {
            radio = new MediaPlayer();
            radio.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            radio.setDataSource(url);
            radio.setOnPreparedListener(new MediaPlayer.OnPreparedListener() { public void onPrepared(MediaPlayer mp) { mp.setVolume(radioVol / 100f, radioVol / 100f); mp.start(); } });
            radio.setOnErrorListener(new MediaPlayer.OnErrorListener() { public boolean onError(MediaPlayer mp, int what, int extra) {
                if (radioOn) h.postDelayed(new Runnable() { public void run() { if (radioOn) startRadio(); } }, 5000);
                return true;
            }});
            radio.setOnCompletionListener(new MediaPlayer.OnCompletionListener() { public void onCompletion(MediaPlayer mp) {
                if (radioOn) h.postDelayed(new Runnable() { public void run() { if (radioOn) startRadio(); } }, 3000);
            }});
            radio.prepareAsync();
            h.removeCallbacks(npTick);
            if (raw.contains("radio.midnox.de")) h.post(npTick);
        } catch (Exception e) {
            if (radioOn) h.postDelayed(new Runnable() { public void run() { if (radioOn) startRadio(); } }, 5000);
        }
    }

    /** Liest aus einer .m3u/.pls-Playlist die erste echte Stream-URL. */
    String resolvePlaylist(String url) {
        java.io.BufferedReader br = null;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(8000); c.setReadTimeout(8000);
            c.setInstanceFollowRedirects(true);
            c.setRequestProperty("User-Agent", "midnox-wand");
            br = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream()));
            String line;
            while ((line = br.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty() || line.startsWith("#")) continue;
                if (line.regionMatches(true, 0, "http", 0, 4)) return line;        // .m3u
                int eq = line.toLowerCase().indexOf("=http");
                if (eq >= 0) return line.substring(eq + 1).trim();                  // .pls: FileN=http...
            }
        } catch (Exception ignored) {
        } finally {
            if (br != null) try { br.close(); } catch (Exception ignored) {}
        }
        return null;
    }

    void stopRadioPlayer() {
        h.removeCallbacks(npTick);
        if (radio != null) { try { radio.stop(); } catch (Exception ignored) {} radio.release(); radio = null; }
    }

    void stopRadio() {
        radioOn = false;
        stopRadioPlayer();
        if (npText != null) npText.setVisibility(View.GONE);
        if (radioPanel != null) radioPanel.setVisibility(View.GONE);
        refreshTabs();
    }

    void applyVolume() {
        if (radio != null) { try { radio.setVolume(radioVol / 100f, radioVol / 100f); } catch (Exception ignored) {} }
    }

    final Runnable reloadTick = new Runnable() { public void run() {
        int m = p.getInt("reload_min", 0);
        if (m > 0 && "ha".equals(currentView) && !asleep
                && System.currentTimeMillis() - lastNav >= m * 60000L) {
            web.reload();
            lastNav = System.currentTimeMillis();
        }
        h.postDelayed(reloadTick, 30000);
    }};

    final Runnable npTick = new Runnable() { public void run() {
        if (!radioOn) return;
        fetchNowPlaying();
        h.postDelayed(npTick, 15000);
    }};

    void fetchNowPlaying() {
        final String api = p.getString("radio_np", "https://radio.midnox.de/api/nowplaying/midnox");
        if (api == null || api.isEmpty()) return;
        new Thread(new Runnable() { public void run() {
            String text = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(api).openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000);
                c.setRequestProperty("User-Agent", "midnox-wand");
                java.io.InputStream is = c.getInputStream();
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n;
                while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
                is.close();
                JSONObject song = new JSONObject(bo.toString("UTF-8")).getJSONObject("now_playing").getJSONObject("song");
                String t = song.optString("text", "");
                if (t.isEmpty()) {
                    String ar = song.optString("artist", ""), ti = song.optString("title", "");
                    t = (ar.isEmpty() ? "" : ar + " – ") + ti;
                }
                text = t;
            } catch (Exception ignored) {}
            final String show = text;
            h.post(new Runnable() { public void run() {
                if (radioOn) npText.setText("♪ " + (show == null || show.isEmpty() ? "midnox Radio" : show));
            }});
        }}).start();
    }

    // ---------- Anzeige-Modus ----------
    void applyMode() {
        boolean always = p.getBoolean("always_on", false);
        if (always) wake();
        registerWake();
    }

    void registerWake() {
        if (sm != null) {
            sm.unregisterListener(this);
            if (prox != null && p.getBoolean("wake_prox", true)) sm.registerListener(this, prox, SensorManager.SENSOR_DELAY_NORMAL);
            if (light != null && mqtt != null) sm.registerListener(this, light, SensorManager.SENSOR_DELAY_NORMAL);
        }
        if (p.getBoolean("wake_cam", true) && hasCameraPermission()) motion.start();
        else motion.stop();
    }

    final Runnable saverTick = new Runnable() { public void run() {
        if (!p.getBoolean("always_on", false) && keepAwakeUntil < System.currentTimeMillis()) {
            int mins = p.getInt("saver_min", 2);
            if (!asleep && mins > 0 && System.currentTimeMillis() - lastTouch >= mins * 60000L) sleep();
        }
        if (!asleep && isNight() != nightApplied) { nightApplied = isNight(); applyBrightness(); }
        h.postDelayed(saverTick, 1000);
    }};

    void sleep() {
        if (asleep) return;
        asleep = true;
        if (mqtt != null) mqtt.pub("screen", "OFF", true);
        if (railOpen) closeRail();
        if ("cam".equals(currentView)) stopCam();
        boolean clock = p.getBoolean("saver_clock", true);
        clockBox.setVisibility(clock ? View.VISIBLE : View.GONE);
        saver.setVisibility(View.VISIBLE);
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.screenBrightness = clock ? 0.12f : 0.01f;   // Uhr dezent sichtbar, sonst fast aus
        getWindow().setAttributes(lp);
        if (clock) { updateClock(); h.removeCallbacks(clockTick); h.post(clockTick); }
        h.removeCallbacks(funTick);
        if (clock && p.getBoolean("saver_fun", true)) h.postDelayed(funTick, 1500);
        else if (saverFun != null) saverFun.setVisibility(View.GONE);
    }

    void wake() {
        lastTouch = System.currentTimeMillis();
        if (!asleep) return;
        asleep = false;
        h.removeCallbacks(clockTick);
        h.removeCallbacks(funTick);
        if (saverFun != null) saverFun.setVisibility(View.GONE);
        saver.setVisibility(View.GONE);
        nightApplied = isNight();
        applyBrightness();
        if (mqtt != null) mqtt.pub("screen", "ON", true);
        if ("cam".equals(currentView) && !camActive) startCam();
    }

    final Runnable clockTick = new Runnable() { public void run() {
        if (!asleep) return;
        updateClock();
        h.postDelayed(clockTick, 10000);
    }};

    final Runnable funTick = new Runnable() { public void run() {
        if (!asleep || saverFun == null) return;
        if (!p.getBoolean("saver_fun", true) || !p.getBoolean("saver_clock", true)) { saverFun.setVisibility(View.GONE); return; }
        saverFun.setText(FUN[funRnd.nextInt(FUN.length)]);
        saverFun.setTextColor(FUN_COLORS[funRnd.nextInt(FUN_COLORS.length)]);
        saverFun.setRotation(funRnd.nextInt(49) - 24);   // schräg: -24°..+24°
        saverFun.setVisibility(View.VISIBLE);
        saverFun.post(new Runnable() { public void run() {
            if (saver == null || saverFun == null) return;
            int sw = saver.getWidth(), sh = saver.getHeight();
            int fw = saverFun.getWidth(), fh = saverFun.getHeight();
            int maxX = Math.max(0, sw - fw - dp(16)), maxY = Math.max(0, sh - fh - dp(16));
            FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) saverFun.getLayoutParams();
            lp.leftMargin = dp(8) + (maxX > 0 ? funRnd.nextInt(maxX) : 0);
            lp.topMargin = dp(8) + (maxY > 0 ? funRnd.nextInt(maxY) : 0);
            saverFun.setLayoutParams(lp);
        }});
        h.postDelayed(funTick, 180000);   // alle 3 Minuten neuer Spruch & neue Stelle
    }};

    void updateClock() {
        java.util.Date now = new java.util.Date();
        clockBig.setText(new java.text.SimpleDateFormat("HH:mm", java.util.Locale.GERMAN).format(now));
        clockDate.setText(new java.text.SimpleDateFormat("EEEE, d. MMMM", java.util.Locale.GERMAN).format(now));
        if (p.getBoolean("saver_weather", false)) {
            clockWeather.setVisibility(View.VISIBLE);
            if (System.currentTimeMillis() - lastWeather > 900000L) { lastWeather = System.currentTimeMillis(); fetchWeather(); }
        } else {
            clockWeather.setVisibility(View.GONE);
        }
        // Anti-Einbrennen: Uhr leicht versetzen
        clockBox.setTranslationX((float) ((Math.random() - 0.5) * dp(48)));
        clockBox.setTranslationY((float) ((Math.random() - 0.5) * dp(48)));
    }

    void fetchWeather() {
        final String lat = p.getString("weather_lat", "53.92");
        final String lon = p.getString("weather_lon", "10.70");
        new Thread(new Runnable() { public void run() {
            String out = null;
            try {
                String api = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&current=temperature_2m,weather_code";
                HttpURLConnection c = (HttpURLConnection) new URL(api).openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000);
                c.setRequestProperty("User-Agent", "midnox-wand");
                java.io.InputStream is = c.getInputStream();
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n;
                while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
                is.close();
                JSONObject cur = new JSONObject(bo.toString("UTF-8")).getJSONObject("current");
                int t = (int) Math.round(cur.getDouble("temperature_2m"));
                out = t + "°  ·  " + wmo(cur.optInt("weather_code", 0));
            } catch (Exception ignored) {}
            final String show = out;
            h.post(new Runnable() { public void run() { if (show != null && clockWeather != null) clockWeather.setText(show); } });
        }}).start();
    }

    static String wmo(int c) {
        if (c == 0) return "klar";
        if (c <= 2) return "leicht bewölkt";
        if (c == 3) return "bewölkt";
        if (c <= 48) return "Nebel";
        if (c <= 57) return "Niesel";
        if (c <= 67) return "Regen";
        if (c <= 77) return "Schnee";
        if (c <= 82) return "Schauer";
        if (c <= 86) return "Schneeschauer";
        return "Gewitter";
    }

    boolean isNight() {
        if (!p.getBoolean("night_on", false)) return false;
        int from = p.getInt("night_from", 22), to = p.getInt("night_to", 6);
        if (from == to) return false;
        int hh = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
        return (from < to) ? (hh >= from && hh < to) : (hh >= from || hh < to);
    }

    void applyBrightness() {
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.screenBrightness = isNight() ? Math.max(0.02f, p.getInt("night_bright", 25) / 100f) : -1f;
        getWindow().setAttributes(lp);
    }

    // ---------- MQTT / Home Assistant ----------
    void startMqtt() {
        try {
            stopMqtt();
            if (!p.getBoolean("mqtt_on", false)) return;
            final String host = p.getString("mqtt_host", "").trim();
            if (host.isEmpty()) return;
            int port = parseInt(p.getString("mqtt_port", "1883"), 1883);
            mqtt = new MqttBridge(host, port, p.getString("mqtt_user", ""), p.getString("mqtt_pass", ""),
                    p.getString("mqtt_base", "midnox-wand"), new MqttBridge.Listener() {
                public void onCommand(final String what, final String value) {
                    h.post(new Runnable() { public void run() { onMqttCommand(what, value); } });
                }
            });
            mqtt.start();
            h.postDelayed(mqttStateTick, 4000);
            registerWake();
        } catch (Throwable e) { mqtt = null; }
    }

    void stopMqtt() {
        h.removeCallbacks(mqttStateTick);
        if (mqtt != null) { mqtt.stop(); mqtt = null; }
    }

    final Runnable mqttStateTick = new Runnable() { public void run() {
        if (mqtt != null) {
            publishBattery();
            publishView();
            mqtt.pub("screen", asleep ? "OFF" : "ON", true);
            if (lastLux >= 0) mqtt.pub("illuminance", String.valueOf(Math.round(lastLux)), true);
        }
        h.postDelayed(mqttStateTick, 60000);
    }};

    void publishBattery() {
        if (mqtt == null) return;
        try {
            android.content.Intent bi = registerReceiver(null, new android.content.IntentFilter(android.content.Intent.ACTION_BATTERY_CHANGED));
            if (bi != null) {
                int l = bi.getIntExtra("level", -1), s = bi.getIntExtra("scale", 100);
                if (l >= 0 && s > 0) mqtt.pub("battery", String.valueOf(Math.round(l * 100f / s)), true);
            }
        } catch (Exception ignored) {}
    }

    String viewLabel() {
        if ("cam".equals(currentView)) return camFull >= 0 ? "Kamera " + (camFull + 1) : "Kamera";
        if ("nzb".equals(currentView)) return "NZB";
        if ("media".equals(currentView)) return "Media";
        if ("deezer".equals(currentView)) return "Deezer";
        return "Home";
    }
    void publishView() { if (mqtt != null) mqtt.pub("view", viewLabel(), true); }

    final Runnable motionOff = new Runnable() { public void run() { if (mqtt != null) mqtt.pub("motion", "OFF", false); } };
    void mqttMotion() {
        if (mqtt == null) return;
        mqtt.pub("motion", "ON", false);
        mqtt.pub("motion_dir", motion != null ? motion.lastDir : "—", false);
        h.removeCallbacks(motionOff);
        h.postDelayed(motionOff, 8000);
    }

    void onMqttCommand(String what, String value) {
        if ("view".equals(what)) {
            if (value.startsWith("Kamera")) {
                String num = value.replaceAll("[^0-9]", "");
                currentView = "cam";
                camFull = num.isEmpty() ? -1 : (parseInt(num, 1) - 1);
                refreshTabs();
                startCam();
            } else {
                String key = "NZB".equals(value) ? "nzb" : "Media".equals(value) ? "media"
                        : "Deezer".equals(value) ? "deezer" : "ha";
                selectView(key);
            }
            wake();
        } else if ("screen".equals(what)) {
            if ("ON".equalsIgnoreCase(value)) wake(); else sleep();
        } else if ("reload".equals(what)) {
            reloadCurrent();
        } else if ("notify".equals(what)) {
            showNotify(value);
        } else if ("image".equals(what) || "bild".equals(what)) {
            showImage(value);
        }
        publishView();
    }

    final Runnable notifyHide = new Runnable() { public void run() { if (notifyBanner != null) notifyBanner.setVisibility(View.GONE); } };
    void showNotify(String text) {
        if (notifyBanner == null || text == null || text.isEmpty()) return;
        wake();
        notifyBanner.setText(text);
        notifyBanner.setVisibility(View.VISIBLE);
        notifyBanner.bringToFront();
        h.removeCallbacks(notifyHide);
        h.postDelayed(notifyHide, 12000);
    }

    // ---------- Eingaben / Wecken / Wisch-Geste ----------
    @Override public boolean dispatchTouchEvent(MotionEvent ev) {
        int a = ev.getAction();
        if (a == MotionEvent.ACTION_DOWN) {
            lastTouch = System.currentTimeMillis();
            downX = ev.getX(); downY = ev.getY();
            if (asleep) { wake(); return true; }
            if (railOpen) scheduleRailHide();
        } else if (a == MotionEvent.ACTION_MOVE) {
            if (!railOpen && !asleep && downX < dp(32)
                    && ev.getX() - downX > dp(48)
                    && Math.abs(ev.getY() - downY) < dp(90)) {
                openRail();
            }
            if (railOpen) scheduleRailHide();
        }
        return super.dispatchTouchEvent(ev);
    }

    @Override public void onSensorChanged(SensorEvent e) {
        int type = e.sensor.getType();
        if (type == Sensor.TYPE_PROXIMITY) {
            if (e.values[0] < (prox != null ? prox.getMaximumRange() : 5f)) wake();
        } else if (type == Sensor.TYPE_LIGHT) {
            lastLux = e.values[0];
        }
    }
    @Override public void onAccuracyChanged(Sensor s, int acc) {}

    @Override public void onBackPressed() { if (railOpen) closeRail(); else wake(); }
    @Override public boolean onKeyDown(int code, KeyEvent e) {
        if (code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_HOME || code == KeyEvent.KEYCODE_MENU) {
            if (railOpen) closeRail(); else wake();
            return true;
        }
        return super.onKeyDown(code, e);
    }

    // ---------- Admin ----------
    void askPin() {
        final EditText in = new EditText(this);
        in.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
        in.setHint("Admin-PIN");
        new AlertDialog.Builder(this, DLG)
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
        int pad = dp(18);
        box.setPadding(pad, pad, pad, pad);

        TextView webCfg = new TextView(this);
        String ip = localIp();
        webCfg.setText(ip != null
            ? "⚙ Einstellungen bequem am PC:\nhttp://" + ip + ":" + CFG_PORT + "   (gleiche PIN)"
            : "⚙ PC-Einstellungen: Tablet-IP im WLAN, dann  http://<IP>:" + CFG_PORT);
        webCfg.setTextColor(0xFF22D3EE);
        webCfg.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        webCfg.setPadding(0, 0, 0, dp(12));
        webCfg.setTextIsSelectable(true);
        box.addView(webCfg);

        final EditText url = add(box, "Home Assistant (http/https)", p.getString("url", "http://homeassistant.local:8123"));
        url.setInputType(InputType.TYPE_TEXT_VARIATION_URI);

        final EditText nzb = add(box, "midnox NZB-Adresse (optional)", p.getString("nzb_url", "http://192.168.178.53:8742"));
        nzb.setInputType(InputType.TYPE_TEXT_VARIATION_URI);

        final EditText media = add(box, "Media / Emby-Web (optional, z. B. http://192.168.178.x:8096/web)", p.getString("media_url", ""));
        media.setInputType(InputType.TYPE_TEXT_VARIATION_URI);

        final EditText deezer = add(box, "Deezer-Web (optional)", p.getString("deezer_url", "https://www.deezer.com/"));
        deezer.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        final CheckBox cDeezerApp = new CheckBox(this);
        cDeezerApp.setText("Deezer als App öffnen (falls installiert)");
        cDeezerApp.setChecked(p.getBoolean("deezer_app", true));
        box.addView(cDeezerApp);

        TextView camHead = new TextView(this);
        camHead.setText("Kameras (RTSP, bis zu 4 – z. B. rtsp://user:pass@192.168.x.x:554/pfad)");
        box.addView(camHead);
        final EditText[] cams = new EditText[4];
        final EditText[] camNm = new EditText[4];
        for (int ci = 0; ci < 4; ci++) {
            String def = p.getString("cam_url" + (ci + 1), ci == 0 ? p.getString("cam_url", "") : "");
            cams[ci] = add(box, "Kamera " + (ci + 1) + " – URL", def);
            cams[ci].setInputType(InputType.TYPE_TEXT_VARIATION_URI);
            camNm[ci] = add(box, "Kamera " + (ci + 1) + " – Name", p.getString("cam_name" + (ci + 1), ""));
        }

        TextView camThemeHead = new TextView(this); camThemeHead.setText("\nKamera-Design (Theme)"); box.addView(camThemeHead);
        final Spinner camThemeSpin = new Spinner(this);
        camThemeSpin.setAdapter(new ArrayAdapter<String>(this, android.R.layout.simple_spinner_dropdown_item, CAM_THEME_LABELS));
        camThemeSpin.setSelection(camThemeIdx < CAM_THEME_LABELS.length ? camThemeIdx : 0);
        box.addView(camThemeSpin);

        final EditText radioUrl = add(box, "Radio-Stream Fallback (optional)", p.getString("radio_url", "https://radio.midnox.de/listen/midnox/radio.mp3"));
        radioUrl.setInputType(InputType.TYPE_TEXT_VARIATION_URI);

        final RadioGroup mode = new RadioGroup(this);
        final RadioButton rAlways = new RadioButton(this); rAlways.setText("Immer an");
        final RadioButton rSaver = new RadioButton(this); rSaver.setText("Bildschirmschoner nach Minuten:");
        mode.addView(rAlways); mode.addView(rSaver);
        box.addView(mode);
        (p.getBoolean("always_on", false) ? rAlways : rSaver).setChecked(true);

        final EditText mins = add(box, "", String.valueOf(p.getInt("saver_min", 2)));
        mins.setInputType(InputType.TYPE_CLASS_NUMBER);

        final CheckBox cClock = new CheckBox(this); cClock.setText("Uhr im Bildschirmschoner anzeigen");
        cClock.setChecked(p.getBoolean("saver_clock", true)); box.addView(cClock);
        final CheckBox cFun = new CheckBox(this); cFun.setText("Lustige Sprüche im Schoner (schräg & wechselnd)");
        cFun.setChecked(p.getBoolean("saver_fun", true)); box.addView(cFun);
        final CheckBox cLock = new CheckBox(this); cLock.setText("Kiosk-Sperre (App anheften) – aus, um andere Apps (z. B. Deezer) öffnen zu können");
        cLock.setChecked(p.getBoolean("lock", true)); box.addView(cLock);

        final EditText reload = add(box, "HA-Seite neu laden alle X Min (0 = aus)", String.valueOf(p.getInt("reload_min", 0)));
        reload.setInputType(InputType.TYPE_CLASS_NUMBER);

        final CheckBox cCam = new CheckBox(this); cCam.setText("Wecken per Kamera-Bewegung");
        cCam.setChecked(p.getBoolean("wake_cam", true)); box.addView(cCam);
        final CheckBox cProx = new CheckBox(this); cProx.setText("Wecken per Näherungssensor (falls vorhanden)");
        cProx.setChecked(p.getBoolean("wake_prox", true)); box.addView(cProx);

        // Startansicht
        TextView svHead = new TextView(this); svHead.setText("\nStartansicht beim App-Start"); box.addView(svHead);
        final String[] svKeys = { "ha", "nzb", "media", "deezer", "cam" };
        final String[] svLabels = { "Home Assistant", "midnox NZB", "Media", "Deezer", "Kamera" };
        final Spinner svSpin = new Spinner(this);
        svSpin.setAdapter(new ArrayAdapter<String>(this, android.R.layout.simple_spinner_dropdown_item, svLabels));
        String svCur = p.getString("start_view", "ha");
        for (int i = 0; i < svKeys.length; i++) if (svKeys[i].equals(svCur)) svSpin.setSelection(i);
        box.addView(svSpin);

        // Tableiste – sichtbar / Name / Reihenfolge
        TextView tabHead = new TextView(this); tabHead.setText("\nTableiste – ✓ sichtbar · Name · Reihenfolge"); box.addView(tabHead);
        final CheckBox[] tvis = new CheckBox[TAB_KEYS.length];
        final EditText[] tname = new EditText[TAB_KEYS.length];
        final EditText[] torder = new EditText[TAB_KEYS.length];
        for (int i = 0; i < TAB_KEYS.length; i++) {
            LinearLayout rowT = new LinearLayout(this); rowT.setOrientation(LinearLayout.HORIZONTAL);
            rowT.setGravity(Gravity.CENTER_VERTICAL);
            tvis[i] = new CheckBox(this); tvis[i].setChecked(p.getBoolean("tab_vis_" + TAB_KEYS[i], true));
            rowT.addView(tvis[i]);
            tname[i] = new EditText(this); tname[i].setText(p.getString("tab_name_" + TAB_KEYS[i], TAB_DEF[i]));
            rowT.addView(tname[i], new LinearLayout.LayoutParams(0, -2, 1f));
            torder[i] = new EditText(this); torder[i].setText(String.valueOf(p.getInt("tab_order_" + TAB_KEYS[i], i)));
            torder[i].setInputType(InputType.TYPE_CLASS_NUMBER);
            rowT.addView(torder[i], new LinearLayout.LayoutParams(dp(48), -2));
            box.addView(rowT);
        }

        // Wetter in der Standby-Uhr
        final CheckBox cWeather = new CheckBox(this); cWeather.setText("Wetter in der Standby-Uhr anzeigen");
        cWeather.setChecked(p.getBoolean("saver_weather", false)); box.addView(cWeather);
        final EditText wlat = add(box, "Wetter – Breitengrad", p.getString("weather_lat", "53.92"));
        wlat.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED);
        final EditText wlon = add(box, "Wetter – Längengrad", p.getString("weather_lon", "10.70"));
        wlon.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED);

        // Nacht-Helligkeit (Zeitplan)
        final CheckBox cNight = new CheckBox(this); cNight.setText("Nachts dimmen (Zeitplan)");
        cNight.setChecked(p.getBoolean("night_on", false)); box.addView(cNight);
        final EditText nFrom = add(box, "Nacht von (Stunde 0–23)", String.valueOf(p.getInt("night_from", 22)));
        nFrom.setInputType(InputType.TYPE_CLASS_NUMBER);
        final EditText nTo = add(box, "Nacht bis (Stunde 0–23)", String.valueOf(p.getInt("night_to", 6)));
        nTo.setInputType(InputType.TYPE_CLASS_NUMBER);
        final EditText nBright = add(box, "Nacht-Helligkeit (0–100 %)", String.valueOf(p.getInt("night_bright", 25)));
        nBright.setInputType(InputType.TYPE_CLASS_NUMBER);

        // Home Assistant (MQTT)
        TextView mqHead = new TextView(this); mqHead.setText("\nHome Assistant (MQTT)"); box.addView(mqHead);
        final CheckBox cMqtt = new CheckBox(this); cMqtt.setText("MQTT aktivieren (Auto-Discovery)");
        cMqtt.setChecked(p.getBoolean("mqtt_on", false)); box.addView(cMqtt);
        final EditText mqHost = add(box, "Broker (IP/Host)", p.getString("mqtt_host", ""));
        mqHost.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        final EditText mqPort = add(box, "Port", p.getString("mqtt_port", "1883"));
        mqPort.setInputType(InputType.TYPE_CLASS_NUMBER);
        final EditText mqUser = add(box, "Benutzer (optional)", p.getString("mqtt_user", ""));
        final EditText mqPass = add(box, "Passwort (optional)", p.getString("mqtt_pass", ""));
        final EditText mqBase = add(box, "Basis-Topic", p.getString("mqtt_base", "midnox-wand"));

        // Dashboard-Rotation (nur Home-Ansicht)
        TextView rotHead = new TextView(this); rotHead.setText("\nDashboard-Rotation (Home-Ansicht) – URLs eine pro Zeile"); box.addView(rotHead);
        final CheckBox cRot = new CheckBox(this); cRot.setText("Rotation aktivieren");
        cRot.setChecked(p.getBoolean("rot_on", false)); box.addView(cRot);
        final EditText rotUrlsE = new EditText(this);
        rotUrlsE.setText(p.getString("rot_urls", ""));
        rotUrlsE.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        rotUrlsE.setMinLines(3);
        box.addView(rotUrlsE);
        final EditText rotSec = add(box, "Wechsel alle X Sekunden", String.valueOf(p.getInt("rot_sec", 30)));
        rotSec.setInputType(InputType.TYPE_CLASS_NUMBER);

        final EditText pin = add(box, "Admin-PIN", p.getString("pin", "0000"));
        pin.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);

        Button updateBtn = new Button(this);
        updateBtn.setText("Nach Update suchen / installieren");
        updateBtn.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            if (updateVer != null) confirmInstallUpdate();
            else { Toast.makeText(MainActivity.this, "Suche nach Update …", Toast.LENGTH_SHORT).show(); fetchUpdateInfo(); }
        }});
        box.addView(updateBtn);

        Button launcher = new Button(this);
        launcher.setText("Als Standard-Startbildschirm setzen");
        launcher.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            startActivity(new Intent(Settings.ACTION_HOME_SETTINGS));
        }});
        box.addView(launcher);

        AlertDialog.Builder bld = new AlertDialog.Builder(this, DLG)
            .setTitle("midnox Wand – Admin")
            .setView(wrapScroll(box))
            .setPositiveButton("Speichern", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                p.edit()
                    .putString("url", url.getText().toString().trim())
                    .putString("nzb_url", nzb.getText().toString().trim())
                    .putString("media_url", media.getText().toString().trim())
                    .putString("deezer_url", deezer.getText().toString().trim())
                    .putBoolean("deezer_app", cDeezerApp.isChecked())
                    .putString("cam_url1", cams[0].getText().toString().trim())
                    .putString("cam_url2", cams[1].getText().toString().trim())
                    .putString("cam_url3", cams[2].getText().toString().trim())
                    .putString("cam_url4", cams[3].getText().toString().trim())
                    .putString("cam_name1", camNm[0].getText().toString().trim())
                    .putString("cam_name2", camNm[1].getText().toString().trim())
                    .putString("cam_name3", camNm[2].getText().toString().trim())
                    .putString("cam_name4", camNm[3].getText().toString().trim())
                    .putString("cam_url", "")
                    .putString("radio_url", radioUrl.getText().toString().trim())
                    .putBoolean("always_on", rAlways.isChecked())
                    .putInt("saver_min", parseInt(mins.getText().toString(), 2))
                    .putBoolean("saver_clock", cClock.isChecked())
                    .putBoolean("saver_fun", cFun.isChecked())
                    .putBoolean("lock", cLock.isChecked())
                    .putInt("reload_min", parseInt(reload.getText().toString(), 0))
                    .putBoolean("wake_cam", cCam.isChecked())
                    .putBoolean("wake_prox", cProx.isChecked())
                    .putString("pin", pin.getText().toString().isEmpty() ? "0000" : pin.getText().toString())
                    .apply();
                SharedPreferences.Editor te = p.edit();
                te.putString("start_view", svKeys[svSpin.getSelectedItemPosition()]);
                for (int i = 0; i < TAB_KEYS.length; i++) {
                    te.putBoolean("tab_vis_" + TAB_KEYS[i], tvis[i].isChecked());
                    String nm = tname[i].getText().toString().trim();
                    te.putString("tab_name_" + TAB_KEYS[i], nm.isEmpty() ? TAB_DEF[i] : nm);
                    te.putInt("tab_order_" + TAB_KEYS[i], parseInt(torder[i].getText().toString(), i));
                }
                te.putBoolean("saver_weather", cWeather.isChecked());
                te.putString("weather_lat", wlat.getText().toString().trim());
                te.putString("weather_lon", wlon.getText().toString().trim());
                te.putBoolean("night_on", cNight.isChecked());
                te.putInt("night_from", parseInt(nFrom.getText().toString(), 22));
                te.putInt("night_to", parseInt(nTo.getText().toString(), 6));
                te.putInt("night_bright", parseInt(nBright.getText().toString(), 25));
                te.putBoolean("mqtt_on", cMqtt.isChecked());
                te.putString("mqtt_host", mqHost.getText().toString().trim());
                te.putString("mqtt_port", mqPort.getText().toString().trim());
                te.putString("mqtt_user", mqUser.getText().toString().trim());
                te.putString("mqtt_pass", mqPass.getText().toString());
                te.putString("mqtt_base", mqBase.getText().toString().trim());
                te.putBoolean("rot_on", cRot.isChecked());
                te.putString("rot_urls", rotUrlsE.getText().toString());
                te.putInt("rot_sec", parseInt(rotSec.getText().toString(), 30));
                te.apply();
                camThemeIdx = camThemeSpin.getSelectedItemPosition();
                p.edit().putInt("cam_theme", camThemeIdx).apply();
                try { if (cLock.isChecked()) tryLockTask(); else stopLockTask(); } catch (Exception ignored) {}
                applyCamTheme();
                if ("cam".equals(currentView)) startCam();
                lastWeather = 0;
                nightApplied = !isNight();
                ensureCameraPermission();
                applyMode();
                rebuildRail();
                startMqtt();
                loadConfiguredUrl();
            }});
        if (!firstRun) bld.setNeutralButton("Kiosk verlassen", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
            exitKiosk();
        }});
        bld.setNegativeButton("Zu", null);
        AlertDialog dlg = bld.create();
        dlg.setCanceledOnTouchOutside(false);   // Tippen daneben verwirft nicht mehr alles
        if (dlg.getWindow() != null)
            dlg.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);   // Dialog schrumpft über der Tastatur -> „Speichern" bleibt erreichbar
        dlg.show();
    }

    View wrapScroll(View v) {
        android.widget.ScrollView sv = new android.widget.ScrollView(this);
        sv.setFillViewport(true);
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
        if ("cam".equals(currentView) && !camActive) startCam();
    }
    @Override protected void onPause() {
        super.onPause();
        if (sm != null) sm.unregisterListener(this);
        if (motion != null) motion.stop();
        if ("cam".equals(currentView)) stopCam();
    }
    @Override protected void onDestroy() {
        super.onDestroy();
        stopRadio();
        stopCam();
        stopMqtt();
        if (libVlc != null) { try { libVlc.release(); } catch (Exception ignored) {} libVlc = null; }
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

    // Farb-Helfer
    static int lighten(int c, float t) { return android.graphics.Color.rgb(
        (int)(android.graphics.Color.red(c)   + (255 - android.graphics.Color.red(c))   * t),
        (int)(android.graphics.Color.green(c) + (255 - android.graphics.Color.green(c)) * t),
        (int)(android.graphics.Color.blue(c)  + (255 - android.graphics.Color.blue(c))  * t)); }
    static int darken(int c, float t) { return android.graphics.Color.rgb(
        (int)(android.graphics.Color.red(c)   * (1 - t)),
        (int)(android.graphics.Color.green(c) * (1 - t)),
        (int)(android.graphics.Color.blue(c)  * (1 - t))); }
    static int withA(int c, int a) { return (c & 0x00FFFFFF) | (a << 24); }

    // Gezeichnetes Tier (Canvas, keine Bild-Assets) – kind: 1 Katze, 2 Hund, 3 Fisch, 4 Eule, 5 Fuchs
    static void drawAnimal(Canvas cv, int kind, float cx, float cy, float s, int color, Paint fill, Paint line, Paint eye) {
        fill.setStyle(Paint.Style.FILL); fill.setColor(color);
        line.setStyle(Paint.Style.STROKE); line.setStrokeCap(Paint.Cap.ROUND);
        line.setStrokeWidth(s * 0.055f); line.setColor(color);
        float r = s * 0.30f;
        if (kind == 1) {                       // Katze
            Path ears = new Path();
            ears.moveTo(cx - r * 0.85f, cy - r * 0.55f); ears.lineTo(cx - r * 1.15f, cy - r * 1.5f); ears.lineTo(cx - r * 0.15f, cy - r * 0.85f); ears.close();
            ears.moveTo(cx + r * 0.85f, cy - r * 0.55f); ears.lineTo(cx + r * 1.15f, cy - r * 1.5f); ears.lineTo(cx + r * 0.15f, cy - r * 0.85f); ears.close();
            cv.drawPath(ears, fill);
            cv.drawCircle(cx, cy + r * 0.18f, r, fill);
            cv.drawCircle(cx - r * 0.4f, cy, r * 0.14f, eye);
            cv.drawCircle(cx + r * 0.4f, cy, r * 0.14f, eye);
            float ny = cy + r * 0.34f;
            cv.drawLine(cx - s * 0.33f, cy + r * 0.12f, cx - r * 0.18f, ny, line);
            cv.drawLine(cx - s * 0.33f, ny + r * 0.18f, cx - r * 0.18f, ny, line);
            cv.drawLine(cx + s * 0.33f, cy + r * 0.12f, cx + r * 0.18f, ny, line);
            cv.drawLine(cx + s * 0.33f, ny + r * 0.18f, cx + r * 0.18f, ny, line);
        } else if (kind == 2) {                // Hund
            RectF le = new RectF(cx - r * 1.45f, cy - r * 0.6f, cx - r * 0.5f, cy + r * 1.1f);
            RectF re = new RectF(cx + r * 0.5f, cy - r * 0.6f, cx + r * 1.45f, cy + r * 1.1f);
            cv.drawRoundRect(le, r * 0.5f, r * 0.5f, fill);
            cv.drawRoundRect(re, r * 0.5f, r * 0.5f, fill);
            cv.drawCircle(cx, cy + r * 0.05f, r, fill);
            cv.drawCircle(cx - r * 0.42f, cy - r * 0.05f, r * 0.14f, eye);
            cv.drawCircle(cx + r * 0.42f, cy - r * 0.05f, r * 0.14f, eye);
            cv.drawCircle(cx, cy + r * 0.42f, r * 0.17f, eye);
        } else if (kind == 3) {                // Fisch
            RectF body = new RectF(cx - r * 1.2f, cy - r * 0.8f, cx + r * 0.8f, cy + r * 0.8f);
            cv.drawOval(body, fill);
            Path tail = new Path();
            tail.moveTo(cx + r * 0.75f, cy); tail.lineTo(cx + r * 1.5f, cy - r * 0.7f); tail.lineTo(cx + r * 1.5f, cy + r * 0.7f); tail.close();
            cv.drawPath(tail, fill);
            cv.drawCircle(cx - r * 0.55f, cy - r * 0.15f, r * 0.14f, eye);
        } else if (kind == 4) {                // Eule
            RectF body = new RectF(cx - r, cy - r * 1.1f, cx + r, cy + r * 1.2f);
            cv.drawRoundRect(body, r * 0.8f, r * 0.8f, fill);
            Path tufts = new Path();
            tufts.moveTo(cx - r * 0.9f, cy - r * 0.9f); tufts.lineTo(cx - r * 1.15f, cy - r * 1.6f); tufts.lineTo(cx - r * 0.35f, cy - r * 1.05f); tufts.close();
            tufts.moveTo(cx + r * 0.9f, cy - r * 0.9f); tufts.lineTo(cx + r * 1.15f, cy - r * 1.6f); tufts.lineTo(cx + r * 0.35f, cy - r * 1.05f); tufts.close();
            cv.drawPath(tufts, fill);
            cv.drawCircle(cx - r * 0.42f, cy - r * 0.35f, r * 0.34f, eye);
            cv.drawCircle(cx + r * 0.42f, cy - r * 0.35f, r * 0.34f, eye);
            Path beak = new Path();
            beak.moveTo(cx, cy - r * 0.05f); beak.lineTo(cx - r * 0.2f, cy + r * 0.2f); beak.lineTo(cx + r * 0.2f, cy + r * 0.2f); beak.close();
            cv.drawPath(beak, eye);
        } else if (kind == 5) {                // Fuchs
            Path ears = new Path();
            ears.moveTo(cx - r * 0.8f, cy - r * 0.5f); ears.lineTo(cx - r * 1.1f, cy - r * 1.55f); ears.lineTo(cx - r * 0.1f, cy - r * 0.8f); ears.close();
            ears.moveTo(cx + r * 0.8f, cy - r * 0.5f); ears.lineTo(cx + r * 1.1f, cy - r * 1.55f); ears.lineTo(cx + r * 0.1f, cy - r * 0.8f); ears.close();
            cv.drawPath(ears, fill);
            Path face = new Path();                 // spitzes Fuchsgesicht
            face.moveTo(cx - r, cy - r * 0.35f); face.lineTo(cx + r, cy - r * 0.35f);
            face.lineTo(cx, cy + r * 1.15f); face.close();
            cv.drawPath(face, fill);
            cv.drawCircle(cx - r * 0.4f, cy, r * 0.13f, eye);
            cv.drawCircle(cx + r * 0.4f, cy, r * 0.13f, eye);
            cv.drawCircle(cx, cy + r * 0.72f, r * 0.12f, eye);
        }
    }

    // Gemalte Landschaft als Bodenband (Verläufe, Schatten, lebendige Details) – unten im Kamerabild
    static class SceneView extends View {
        int animal = 0, accent = 0xFFFFFFFF, hill1 = 0xFF3A5A2A, hill2 = 0xFF2A451F, sun = 0xFFFFE08A;
        boolean night = false;
        final Paint p  = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint st = new Paint(Paint.ANTI_ALIAS_FLAG);
        final java.util.Random rnd = new java.util.Random(11);
        android.graphics.Bitmap bmp; int bmpFor = -1;
        SceneView(android.content.Context c) { super(c); p.setFilterBitmap(true); }
        void set(int animal, int accent, int hill1, int hill2, int sun, boolean night) {
            this.animal = animal; this.accent = accent; this.hill1 = hill1; this.hill2 = hill2; this.sun = sun; this.night = night; invalidate();
        }
        android.graphics.Bitmap animalBmp() {
            if (bmpFor != animal) {
                int res = animal == 1 ? R.drawable.scene_cat : animal == 5 ? R.drawable.scene_fox
                        : animal == 4 ? R.drawable.scene_owl : animal == 3 ? R.drawable.scene_fish : 0;
                try { bmp = res == 0 ? null : android.graphics.BitmapFactory.decodeResource(getResources(), res); }
                catch (Exception e) { bmp = null; }
                bmpFor = animal;
            }
            return bmp;
        }
        protected void onDraw(Canvas cv) {
            float w = getWidth(), h = getHeight();
            if (w <= 0 || h <= 0) return;
            rnd.setSeed(11);
            p.setStyle(Paint.Style.FILL); p.setShader(null); p.setColor(0xFFFFFFFF);
            st.setStyle(Paint.Style.STROKE); st.setStrokeCap(Paint.Cap.ROUND);
            boolean winter = animal == 5, sea = animal == 3;

            // weicher Boden (oben transparent -> unten getönt)
            int tint = night ? 0xFF0B0E1E : darken(hill1, 0.30f);
            p.setShader(new LinearGradient(0, 0, 0, h,
                new int[]{ withA(tint, 0), withA(tint, 0), withA(tint, 0xDE) },
                new float[]{ 0f, 0.45f, 1f }, Shader.TileMode.CLAMP));
            cv.drawRect(0, 0, w, h, p); p.setShader(null);

            // sanfter Hügel + Lichtkante
            Path g = new Path(); g.moveTo(0, h);
            g.cubicTo(w * 0.16f, h * 0.70f, w * 0.40f, h * 0.78f, w * 0.60f, h * 0.72f);
            g.cubicTo(w * 0.80f, h * 0.66f, w * 0.90f, h * 0.80f, w, h * 0.74f); g.lineTo(w, h); g.close();
            p.setShader(new LinearGradient(0, h * 0.55f, 0, h,
                sea ? lighten(hill1, 0.10f) : lighten(hill1, 0.14f), darken(hill1, 0.12f), Shader.TileMode.CLAMP));
            cv.drawPath(g, p); p.setShader(null);
            st.setStrokeWidth(h * 0.012f); st.setColor(withA(lighten(hill1, 0.5f), 0x99));
            Path crest = new Path(); crest.moveTo(0, h);
            crest.cubicTo(w * 0.16f, h * 0.70f, w * 0.40f, h * 0.78f, w * 0.60f, h * 0.72f);
            crest.cubicTo(w * 0.80f, h * 0.66f, w * 0.90f, h * 0.80f, w, h * 0.74f);
            cv.drawPath(crest, st);

            // dezente Details
            if (sea) {                       // Blasen
                for (int i = 0; i < 9; i++) { p.setColor(withA(0xFFBFEFE6, 50 + rnd.nextInt(70)));
                    cv.drawCircle(rnd.nextFloat() * w, h * (0.45f + rnd.nextFloat() * 0.4f), h * (0.015f + rnd.nextFloat() * 0.03f), p); }
            } else if (winter) {             // Schnee
                for (int i = 0; i < 16; i++) { p.setColor(withA(0xFFFFFFFF, 120 + rnd.nextInt(90)));
                    cv.drawCircle(rnd.nextFloat() * w, rnd.nextFloat() * h, h * (0.01f + rnd.nextFloat() * 0.016f), p); }
            } else {                         // Gras + Blumen bzw. Glühwürmchen
                st.setStrokeWidth(h * 0.012f);
                for (int i = 0; i < 26; i++) {
                    float gx = rnd.nextFloat() * w, gyy = h * (0.82f + rnd.nextFloat() * 0.14f), gh = h * (0.09f + rnd.nextFloat() * 0.12f);
                    st.setColor(withA(lighten(hill1, 0.1f + rnd.nextFloat() * 0.35f), 0xCC));
                    float sway = (rnd.nextFloat() - 0.5f) * gh * 0.7f;
                    Path bl = new Path(); bl.moveTo(gx, gyy); bl.quadTo(gx + sway * 0.5f, gyy - gh * 0.6f, gx + sway, gyy - gh); cv.drawPath(bl, st);
                }
                if (night || animal == 4) {
                    for (int i = 0; i < 7; i++) { float fx = rnd.nextFloat() * w, fy = h * (0.4f + rnd.nextFloat() * 0.4f), fr = h * 0.018f;
                        p.setShader(new RadialGradient(fx, fy, fr * 3f, withA(0xFFFFE89A, 0xBB), withA(0xFFFFE89A, 0), Shader.TileMode.CLAMP));
                        cv.drawCircle(fx, fy, fr * 3f, p); p.setShader(null); p.setColor(0xFFFFF3C4); cv.drawCircle(fx, fy, fr, p); }
                } else {
                    int[] petals = { 0xFFFFFFFF, 0xFFFFE07A, 0xFFF4A6C0 };
                    for (int i = 0; i < 7; i++) { float fx = rnd.nextFloat() * w, fy = h * (0.84f + rnd.nextFloat() * 0.12f), fr = h * (0.016f + rnd.nextFloat() * 0.012f);
                        int col = petals[rnd.nextInt(petals.length)];
                        for (int k = 0; k < 5; k++) { double a = k * 2 * Math.PI / 5; p.setColor(col);
                            cv.drawCircle(fx + (float) Math.cos(a) * fr, fy + (float) Math.sin(a) * fr, fr * 0.68f, p); }
                        p.setColor(0xFFFFD23B); cv.drawCircle(fx, fy, fr * 0.5f, p); }
                }
            }

            // Held: echtes gezeichnetes Tier unten rechts, vollständig sichtbar
            android.graphics.Bitmap b = animalBmp();
            if (b != null) {
                float destH = h * 0.98f, destW = b.getWidth() * destH / (float) b.getHeight();
                float maxW = w * 0.3f;
                if (destW > maxW) { destH = destH * maxW / destW; destW = maxW; }
                float right = w - w * 0.025f, left = right - destW, top = h - destH;
                p.setColor(withA(0xFF000000, 0x3A));
                cv.drawOval(left + destW * 0.14f, h - destH * 0.08f, right - destW * 0.08f, h + destH * 0.015f, p);
                p.setColor(0xFFFFFFFF);
                cv.drawBitmap(b, null, new RectF(left, top, right, h), p);
            }
        }

        // gemeinsamer Schatten + Körper für sitzende Tiere, dann Kopf/Gesicht je Art
        void paintSitter(Canvas cv, float cx, float gy, float s, int c1, int kind) {
            float bw = s * 0.40f;
            // Schatten
            p.setColor(withA(0xFF000000, 0x50));
            cv.drawOval(cx - bw * 1.2f, gy - s * 0.04f, cx + bw * 1.2f, gy + s * 0.05f, p);
            // Schweif (hinter dem Körper)
            Path tail = new Path();
            tail.moveTo(cx + bw * 0.5f, gy - s * 0.05f);
            tail.cubicTo(cx + bw * 2.0f, gy - s * 0.02f, cx + bw * 2.1f, gy - s * 0.55f, cx + bw * 1.3f, gy - s * 0.60f);
            tail.cubicTo(cx + bw * 1.7f, gy - s * 0.42f, cx + bw * 1.5f, gy - s * 0.12f, cx + bw * 0.5f, gy - s * 0.18f);
            tail.close();
            p.setColor(darken(c1, 0.12f)); cv.drawPath(tail, p);
            // Körper mit Verlauf
            Path body = new Path();
            body.moveTo(cx, gy - s * 0.82f);
            body.cubicTo(cx - bw * 0.95f, gy - s * 0.80f, cx - bw * 1.25f, gy - s * 0.30f, cx - bw, gy - s * 0.02f);
            body.cubicTo(cx - bw * 0.7f, gy + s * 0.05f, cx + bw * 0.7f, gy + s * 0.05f, cx + bw, gy - s * 0.02f);
            body.cubicTo(cx + bw * 1.25f, gy - s * 0.30f, cx + bw * 0.95f, gy - s * 0.80f, cx, gy - s * 0.82f);
            body.close();
            p.setShader(new LinearGradient(0, gy - s * 0.85f, 0, gy, lighten(c1, 0.26f), darken(c1, 0.20f), Shader.TileMode.CLAMP));
            cv.drawPath(body, p); p.setShader(null);
            // Pfoten
            p.setColor(kind == 5 ? darken(c1, 0.45f) : darken(c1, 0.10f));
            cv.drawOval(cx - bw * 0.62f, gy - s * 0.10f, cx - bw * 0.14f, gy + s * 0.03f, p);
            cv.drawOval(cx + bw * 0.14f, gy - s * 0.10f, cx + bw * 0.62f, gy + s * 0.03f, p);
            // heller Bauch / Brust
            p.setColor(withA(lighten(c1, 0.55f), kind == 5 ? 0xFF : 0x66));
            cv.drawOval(cx - bw * 0.5f, gy - s * 0.48f, cx + bw * 0.5f, gy - s * 0.02f, p);

            float hy = gy - s * 0.92f, hr = s * 0.30f;
            // Ohren
            Path ears = new Path();
            float eo = kind == 5 ? 1.15f : 0.95f, eh = kind == 5 ? 1.7f : 1.4f;
            ears.moveTo(cx - hr * eo, hy - hr * 0.2f); ears.lineTo(cx - hr * (eo + 0.3f), hy - hr * eh); ears.lineTo(cx - hr * 0.1f, hy - hr * 0.6f); ears.close();
            ears.moveTo(cx + hr * eo, hy - hr * 0.2f); ears.lineTo(cx + hr * (eo + 0.3f), hy - hr * eh); ears.lineTo(cx + hr * 0.1f, hy - hr * 0.6f); ears.close();
            p.setColor(darken(c1, 0.10f)); cv.drawPath(ears, p);
            // Innenohr
            Path inner = new Path();
            inner.moveTo(cx - hr * 0.75f, hy - hr * 0.5f); inner.lineTo(cx - hr * (eo + 0.1f), hy - hr * (eh - 0.35f)); inner.lineTo(cx - hr * 0.3f, hy - hr * 0.7f); inner.close();
            inner.moveTo(cx + hr * 0.75f, hy - hr * 0.5f); inner.lineTo(cx + hr * (eo + 0.1f), hy - hr * (eh - 0.35f)); inner.lineTo(cx + hr * 0.3f, hy - hr * 0.7f); inner.close();
            p.setColor(0xFFE9A6AE); cv.drawPath(inner, p);
            // Kopf mit Verlauf
            p.setShader(new LinearGradient(0, hy - hr, 0, hy + hr, lighten(c1, 0.22f), darken(c1, 0.12f), Shader.TileMode.CLAMP));
            cv.drawCircle(cx, hy, hr, p); p.setShader(null);
            if (kind == 5) {   // Fuchs: helle Wangen + spitze Schnauze
                Path cheeks = new Path();
                cheeks.moveTo(cx - hr * 0.9f, hy + hr * 0.1f); cheeks.lineTo(cx, hy + hr * 1.15f); cheeks.lineTo(cx + hr * 0.9f, hy + hr * 0.1f);
                cheeks.quadTo(cx, hy + hr * 0.45f, cx - hr * 0.9f, hy + hr * 0.1f); cheeks.close();
                p.setColor(0xFFFFF4E8); cv.drawPath(cheeks, p);
            }
            // Augen (mandelförmig) + Glanz
            float ey = hy + hr * 0.02f, ex = hr * 0.42f;
            int eyeCol = night ? lighten(c1, 0.5f) : 0xFF23262E;
            p.setColor(eyeCol);
            cv.drawOval(cx - ex - hr * 0.16f, ey - hr * 0.22f, cx - ex + hr * 0.16f, ey + hr * 0.22f, p);
            cv.drawOval(cx + ex - hr * 0.16f, ey - hr * 0.22f, cx + ex + hr * 0.16f, ey + hr * 0.22f, p);
            p.setColor(0xFFFFFFFF);
            cv.drawCircle(cx - ex + hr * 0.06f, ey - hr * 0.08f, hr * 0.06f, p);
            cv.drawCircle(cx + ex + hr * 0.06f, ey - hr * 0.08f, hr * 0.06f, p);
            // Nase + Mund
            Path nose = new Path(); float ny = hy + hr * 0.42f;
            nose.moveTo(cx - hr * 0.13f, ny); nose.lineTo(cx + hr * 0.13f, ny); nose.lineTo(cx, ny + hr * 0.16f); nose.close();
            p.setColor(0xFFE98FA0); cv.drawPath(nose, p);
            st.setStrokeWidth(hr * 0.05f); st.setColor(darken(c1, 0.3f));
            Path mouth = new Path(); mouth.moveTo(cx, ny + hr * 0.16f);
            mouth.quadTo(cx - hr * 0.18f, ny + hr * 0.42f, cx - hr * 0.3f, ny + hr * 0.3f);
            mouth.moveTo(cx, ny + hr * 0.16f);
            mouth.quadTo(cx + hr * 0.18f, ny + hr * 0.42f, cx + hr * 0.3f, ny + hr * 0.3f);
            cv.drawPath(mouth, st);
            // Schnurrhaare
            st.setStrokeWidth(hr * 0.035f); st.setColor(withA(0xFFFFFFFF, 0xCC));
            for (int k = -1; k <= 1; k++) {
                cv.drawLine(cx - hr * 0.2f, ny + k * hr * 0.12f, cx - hr * 1.1f, ny + k * hr * 0.22f - hr * 0.05f, st);
                cv.drawLine(cx + hr * 0.2f, ny + k * hr * 0.12f, cx + hr * 1.1f, ny + k * hr * 0.22f - hr * 0.05f, st);
            }
            // Lichtkante
            st.setStrokeWidth(hr * 0.10f); st.setColor(withA(lighten(c1, 0.5f), 0x99));
            Path rim = new Path(); rim.addArc(cx - hr, hy - hr, cx + hr, hy + hr, 150, 120);
            cv.drawPath(rim, st);
        }

        void paintOwl(Canvas cv, float cx, float gy, float s, int c1) {
            float bw = s * 0.36f, by = gy - s * 0.42f;
            p.setColor(withA(0xFF000000, 0x50)); cv.drawOval(cx - bw * 1.1f, gy - s * 0.04f, cx + bw * 1.1f, gy + s * 0.05f, p);
            // Körper
            p.setShader(new LinearGradient(0, gy - s * 0.85f, 0, gy, lighten(c1, 0.26f), darken(c1, 0.20f), Shader.TileMode.CLAMP));
            cv.drawOval(cx - bw, gy - s * 0.85f, cx + bw, gy + s * 0.02f, p); p.setShader(null);
            // Ohrbüschel
            Path tufts = new Path();
            tufts.moveTo(cx - bw * 0.7f, gy - s * 0.78f); tufts.lineTo(cx - bw * 0.95f, gy - s * 0.98f); tufts.lineTo(cx - bw * 0.25f, gy - s * 0.80f); tufts.close();
            tufts.moveTo(cx + bw * 0.7f, gy - s * 0.78f); tufts.lineTo(cx + bw * 0.95f, gy - s * 0.98f); tufts.lineTo(cx + bw * 0.25f, gy - s * 0.80f); tufts.close();
            p.setColor(darken(c1, 0.15f)); cv.drawPath(tufts, p);
            // Bauch heller
            p.setColor(withA(lighten(c1, 0.5f), 0x88)); cv.drawOval(cx - bw * 0.55f, gy - s * 0.5f, cx + bw * 0.55f, gy - s * 0.02f, p);
            // große Augen
            float ey = gy - s * 0.58f, ex = bw * 0.42f, er = bw * 0.38f;
            p.setColor(0xFFF7F3E8); cv.drawCircle(cx - ex, ey, er, p); cv.drawCircle(cx + ex, ey, er, p);
            p.setColor(0xFF23262E); cv.drawCircle(cx - ex, ey, er * 0.5f, p); cv.drawCircle(cx + ex, ey, er * 0.5f, p);
            p.setColor(0xFFFFFFFF); cv.drawCircle(cx - ex + er * 0.18f, ey - er * 0.18f, er * 0.14f, p); cv.drawCircle(cx + ex + er * 0.18f, ey - er * 0.18f, er * 0.14f, p);
            // Schnabel
            Path beak = new Path(); beak.moveTo(cx, ey + er * 0.2f); beak.lineTo(cx - bw * 0.14f, ey + er * 0.7f); beak.lineTo(cx + bw * 0.14f, ey + er * 0.7f); beak.close();
            p.setColor(0xFFF0A94A); cv.drawPath(beak, p);
            st.setStrokeWidth(bw * 0.10f); st.setColor(withA(lighten(c1, 0.5f), 0x99));
            Path rim = new Path(); rim.addArc(cx - bw, gy - s * 0.85f, cx + bw, gy + s * 0.02f, 160, 110); cv.drawPath(rim, st);
        }

        void paintFish(Canvas cv, float w, float h) {
            float[][] f = { { 0.80f, 0.60f, 1.0f }, { 0.66f, 0.80f, 0.7f }, { 0.90f, 0.82f, 0.6f } };
            for (int i = 0; i < f.length; i++) {
                float fx = w * f[i][0], fy = h * f[i][1], fs = h * 0.34f * f[i][2];
                p.setColor(withA(0xFF000000, 0x40)); cv.drawOval(fx - fs * 0.9f, fy + fs * 0.5f, fx + fs * 0.9f, fy + fs * 0.75f, p);
                p.setShader(new LinearGradient(fx, fy - fs, fx, fy + fs, lighten(accent, 0.3f), darken(accent, 0.2f), Shader.TileMode.CLAMP));
                cv.drawOval(fx - fs, fy - fs * 0.6f, fx + fs * 0.7f, fy + fs * 0.6f, p); p.setShader(null);
                Path tail = new Path(); tail.moveTo(fx + fs * 0.6f, fy); tail.lineTo(fx + fs * 1.25f, fy - fs * 0.55f); tail.lineTo(fx + fs * 1.25f, fy + fs * 0.55f); tail.close();
                p.setColor(darken(accent, 0.1f)); cv.drawPath(tail, p);
                p.setColor(0xFFF7F3E8); cv.drawCircle(fx - fs * 0.45f, fy - fs * 0.12f, fs * 0.16f, p);
                p.setColor(0xFF23262E); cv.drawCircle(fx - fs * 0.45f, fy - fs * 0.12f, fs * 0.08f, p);
            }
        }
    }
}
