package de.midnox.einkauf;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/** Nox Einkaufszettel: Einkaufsliste + Essensplaner (WebView-Shell, lokale App in assets, mit In-App-Update). */
public class MainActivity extends Activity {
    WebView wv;
    String updateVer, updateUrl;
    PermissionRequest pendingPerm;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        de.midnox.common.MidnoxIntro.show(this);
        wv = new WebView(this);
        wv.setBackgroundColor(0xFFF5F7FB);
        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setUserAgentString(s.getUserAgentString() + " NoxEinkauf/1.0");
        s.setMediaPlaybackRequiresUserGesture(false);
        wv.addJavascriptInterface(new Bridge(), "Android");
        wv.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("file:")) return false;
                open(u); return true;
            }
        });
        // Kamera-Freigabe fuer den Barcode-Scanner (getUserMedia im WebView)
        wv.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() { public void run() {
                    if (android.os.Build.VERSION.SDK_INT < 23
                            || checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(request.getResources());
                    } else {
                        pendingPerm = request;
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, 7);
                    }
                }});
            }
        });
        setContentView(wv);
        wv.loadUrl("file:///android_asset/index.html");
        handleInstallResult(getIntent());
        fetchUpdateInfo();
    }

    // Nach dem Download meldet das System „Bestätigung nötig" per Intent – abfangen und Installieren-Dialog zeigen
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

    void open(String u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception e) { Toast.makeText(this, "Keine App zum Öffnen gefunden", Toast.LENGTH_SHORT).show(); }
    }

    @Override public boolean onKeyDown(int k, KeyEvent e) {
        if (k == KeyEvent.KEYCODE_BACK) {
            wv.evaluateJavascript("window.onBack&&window.onBack()", new android.webkit.ValueCallback<String>() {
                public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
            });
            return true;
        }
        return super.onKeyDown(k, e);
    }

    @Override public void onRequestPermissionsResult(int rc, String[] perms, int[] res) {
        if (rc == 7 && pendingPerm != null) {
            final PermissionRequest r = pendingPerm; pendingPerm = null;
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources());
            else r.deny();
        } else super.onRequestPermissionsResult(rc, perms, res);
    }

    @Override protected void onPause() { super.onPause(); wv.onPause(); }
    @Override protected void onResume() { super.onResume(); wv.onResume(); }

    // --- In-App-Update (gleiche Signatur => echtes Update) ---------------------
    void fetchUpdateInfo() {
        new Thread(new Runnable() { public void run() {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL("https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/store.json").openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setRequestProperty("User-Agent", "midnox-einkaufszettel");
                InputStream is = c.getInputStream();
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n; while ((n = is.read(buf)) > 0) bo.write(buf, 0, n); is.close();
                JSONObject app = findApp(new org.json.JSONTokener(bo.toString("UTF-8")).nextValue(), "midnox-einkaufszettel");
                if (app == null) return;
                final String rv = app.optString("version", ""), ru = app.optString("url", "");
                String local = "0";
                try { local = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception ignored) {}
                if (!rv.isEmpty() && newer(rv, local)) {
                    updateVer = rv; updateUrl = ru;
                    runOnUiThread(new Runnable() { public void run() {
                        wv.evaluateJavascript("window.__update&&window.__update(" + JSONObject.quote(rv) + ")", null);
                    }});
                }
            } catch (Exception ignored) {}
        }}).start();
    }

    JSONObject findApp(Object o, String id) {
        try {
            if (o instanceof JSONObject) {
                JSONObject j = (JSONObject) o;
                if (id.equals(j.optString("id"))) return j;
                java.util.Iterator<String> it = j.keys();
                while (it.hasNext()) { JSONObject r = findApp(j.get(it.next()), id); if (r != null) return r; }
            } else if (o instanceof JSONArray) {
                JSONArray a = (JSONArray) o;
                for (int i = 0; i < a.length(); i++) { JSONObject r = findApp(a.get(i), id); if (r != null) return r; }
            }
        } catch (Exception ignored) {}
        return null;
    }

    boolean newer(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int xa = i < x.length ? parseInt(x[i]) : 0, ya = i < y.length ? parseInt(y[i]) : 0;
            if (xa != ya) return xa > ya;
        }
        return false;
    }
    int parseInt(String s) { try { return Integer.parseInt(s.replaceAll("[^0-9]", "")); } catch (Exception e) { return 0; } }

    class Bridge {
        /** HTTP ohne CORS-Hürden (z. B. Chefkoch vom Handy aus). Antwort: window.__http(id, status, body) */
        @JavascriptInterface public void http(final int id, final String url) {
            new Thread(new Runnable() { public void run() {
                int code = 0; String out = "";
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(true);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36");
                    c.setRequestProperty("Accept", "text/html,application/json");
                    c.setRequestProperty("Accept-Language", "de-DE,de;q=0.9");
                    code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (in != null) { java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n; while ((n = in.read(buf)) > 0) bo.write(buf, 0, n); out = bo.toString("UTF-8"); }
                } catch (Exception e) { code = 0; out = String.valueOf(e.getMessage()); }
                final int fc = code; final String fo = out;
                final String js = "window.__http && window.__http(" + id + "," + fc + "," + JSONObject.quote(fo) + ")";
                runOnUiThread(new Runnable() { public void run() { wv.evaluateJavascript(js, null); } });
            }}).start();
        }
        @JavascriptInterface public String appVersion() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public String updateVersion() { return updateVer == null ? "" : updateVer; }
        @JavascriptInterface public void checkUpdate() { fetchUpdateInfo(); }
        @JavascriptInterface public void installUpdate() {
            final String url = updateUrl;
            if (url == null || url.isEmpty()) { runOnUiThread(new Runnable() { public void run() { Toast.makeText(MainActivity.this, "Kein Update verfügbar", Toast.LENGTH_SHORT).show(); } }); return; }
            runOnUiThread(new Runnable() { public void run() { Toast.makeText(MainActivity.this, "Update wird geladen …", Toast.LENGTH_SHORT).show(); } });
            new Thread(new Runnable() { public void run() {
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(15000); c.setReadTimeout(60000); c.setInstanceFollowRedirects(true);
                    c.setRequestProperty("User-Agent", "midnox-einkaufszettel");
                    int len = c.getContentLength();
                    InputStream is = c.getInputStream();
                    android.content.pm.PackageInstaller pi = getPackageManager().getPackageInstaller();
                    android.content.pm.PackageInstaller.SessionParams params =
                        new android.content.pm.PackageInstaller.SessionParams(android.content.pm.PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                    if (len > 0) params.setSize(len);
                    final int sid = pi.createSession(params);
                    android.content.pm.PackageInstaller.Session session = pi.openSession(sid);
                    OutputStream out = session.openWrite("einkauf.apk", 0, len > 0 ? len : -1);
                    byte[] buf = new byte[65536]; int n; while ((n = is.read(buf)) > 0) out.write(buf, 0, n);
                    session.fsync(out); out.close(); is.close();
                    Intent it = new Intent(MainActivity.this, MainActivity.class).setAction("de.midnox.einkauf.INSTALL");
                    android.app.PendingIntent pend = android.app.PendingIntent.getActivity(MainActivity.this, sid, it, android.app.PendingIntent.FLAG_UPDATE_CURRENT);
                    session.commit(pend.getIntentSender());
                    session.close();
                } catch (final Exception e) {
                    runOnUiThread(new Runnable() { public void run() {
                        Toast.makeText(MainActivity.this, "Update fehlgeschlagen – öffne Browser", Toast.LENGTH_LONG).show();
                        open(url);
                    }});
                }
            }}).start();
        }
    }
}
