package de.midnox.preise;

import android.Manifest;
import android.app.Activity;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONObject;

/** midnox Preise: Angebote aller Maerkte, Suche, Merkliste und Preisalarm (WebView-Huelle). */
public class MainActivity extends Activity {
    WebView wv;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        de.midnox.common.MidnoxIntro.show(this);
        makeWebView();
    }

    void makeWebView() {
        if (wv != null) { try { wv.destroy(); } catch (Exception ignored) {} }
        wv = new WebView(this);
        wv.setBackgroundColor(0xFF0A0816);
        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true); s.setSupportZoom(false); s.setBuiltInZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " MidnoxPreise/1.0");
        wv.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        wv.addJavascriptInterface(new Bridge(), "Android");
        wv.setWebChromeClient(new WebChromeClient());
        wv.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("file:")) return false;
                open(u); return true;
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                runOnUiThread(new Runnable() { public void run() { makeWebView(); } }); return true;
            }
        });
        setContentView(wv);
        wv.loadUrl("file:///android_asset/index.html");
    }

    void open(String u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception e) { Toast.makeText(this, "Keine App zum Öffnen gefunden", Toast.LENGTH_SHORT).show(); }
    }

    @Override public boolean onKeyDown(int k, KeyEvent e) {
        if (k == KeyEvent.KEYCODE_BACK) {
            wv.evaluateJavascript("window.onBack&&window.onBack()", new android.webkit.ValueCallback<String>() {
                public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); } });
            return true;
        }
        return super.onKeyDown(k, e);
    }

    @Override protected void onPause() { super.onPause(); wv.onPause(); }
    @Override protected void onResume() { super.onResume(); wv.onResume(); }

    class Bridge {
        @JavascriptInterface public void openUrl(final String u) { runOnUiThread(new Runnable() { public void run() { open(u); } }); }
        @JavascriptInterface public boolean tv() { return getPackageManager().hasSystemFeature("android.software.leanback"); }
        @JavascriptInterface public void askNotif() {
            if (Build.VERSION.SDK_INT >= 33) runOnUiThread(new Runnable() { public void run() { requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 5); } });
        }
        /** Speichert Server + Alarme fuer die Hintergrundpruefung und plant sie (alle 6 Stunden). */
        @JavascriptInterface public void setAlerts(String server, String json) {
            SharedPreferences sp = getSharedPreferences("mp", 0);
            sp.edit().putString("server", server).putString("alerts", json).apply();
            JobScheduler js = (JobScheduler) getSystemService(Context.JOB_SCHEDULER_SERVICE);
            boolean any = false;
            try { any = new JSONObject(json).getJSONArray("alerts").length() > 0; } catch (Exception ignored) {}
            if (any && server != null && server.length() > 0) {
                JobInfo.Builder jb = new JobInfo.Builder(11, new ComponentName(MainActivity.this, AlertJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setPeriodic(6 * 60 * 60 * 1000L);
                js.schedule(jb.build());
            } else js.cancel(11);
        }
    }
}
