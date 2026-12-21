package de.midnox.pilot;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.View;
import android.webkit.ValueCallback;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Local WebView shell. Explicit PERDIS HTTPS access via native read-only sessions. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/index.html";
    private static final int EXPORT = 901, IMPORT = 902, PHOTO = 903, CSV = 904, ALARM_NOTIFICATIONS = 905, PDF = 906, SYNC_NOTIFICATIONS = 907, LIMIT = 8 * 1024 * 1024;
    private static final int BACKGROUND = Color.rgb(247, 248, 252);
    private WebView web;
    private FrameLayout rootView;
    private String pendingExport;
    private byte[] pendingPdf;
    private final ExecutorService perdisExecutor=Executors.newSingleThreadExecutor();
    private PerdisSession perdisSession;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);rootView=root;
        root.setBackgroundColor(BACKGROUND);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override public WindowInsets onApplyWindowInsets(View view, WindowInsets insets) {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                view.setPadding(Math.max(bars.left, ime.left), bars.top,
                        Math.max(bars.right, ime.right), Math.max(bars.bottom, ime.bottom));
                return insets;
                }
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(BACKGROUND);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view,String url){if(HOME.equals(url)&&getIntent()!=null){if(AlarmScheduler.SHOW.equals(getIntent().getAction()))web.evaluateJavascript("window.PilotOpenAlarm&&window.PilotOpenAlarm()",null);else if(PerdisAuto.SHOW.equals(getIntent().getAction()))web.evaluateJavascript("window.PilotOpenSync&&window.PilotOpenSync()",null);}}
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                return !HOME.equals(request.getUrl().toString());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w, String url) {
                return !HOME.equals(url);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                return serve(request.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, String url) {
                return serve(Uri.parse(url));
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new LocalDocuments(), "AndroidPilot");
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        root.requestApplyInsets();
        web.loadUrl(HOME);
    }

    private WebResourceResponse serve(Uri uri) {
        if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost()) ||
                uri.getPort() != -1 || uri.getQuery() != null || uri.getFragment() != null)
            return denied();
        String path = uri.getPath();
        String mime;
        if ("/assets/index.html".equals(path)) mime = "text/html";
        else if ("/assets/style.css".equals(path)) mime = "text/css";
        else if ("/assets/model.js".equals(path) || "/assets/app.js".equals(path) || "/assets/roster.js".equals(path) || "/assets/perdis.js".equals(path) || "/assets/csv-import.js".equals(path) || "/assets/insights.js".equals(path) || "/assets/punch.js".equals(path) ||
            "/assets/ocr/tesseract.min.js".equals(path) || "/assets/ocr/worker.min.js".equals(path) || "/assets/ocr/tesseract-core-lstm.wasm.js".equals(path)) mime = "application/javascript";
        else if ("/assets/ocr/deu.traineddata.gz".equals(path)) mime = "application/octet-stream";
        else return denied();
        try {
            Map<String,String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            headers.put("Content-Security-Policy", "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
            return new WebResourceResponse(mime, mime.equals("application/octet-stream") ? null : "UTF-8", 200, "OK", headers, getAssets().open(path.substring(8)));
        } catch (Exception ex) { return denied(); }
    }

    private void perdisReply(final String id,final String data,final boolean error){
        runOnUiThread(new Runnable(){@Override public void run(){
            if(web==null)return;
            for(int i=0;i<Math.max(1,data.length());i+=32000){
                int end=Math.min(i+32000,data.length());
                web.evaluateJavascript("window.PilotPerdisReply&&window.PilotPerdisReply("+JSONObject.quote(id)+","+JSONObject.quote(data.substring(i,end))+","+(end==data.length())+","+error+")",null);
            }
        }});
    }
    private static WebResourceResponse denied() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", new HashMap<>(),
                new ByteArrayInputStream(new byte[0]));
    }

    private void result(boolean ok, String message) {
        if (web != null) web.evaluateJavascript("window.PilotNativeResult&&window.PilotNativeResult(" + ok + "," + JSONObject.quote(message) + ")", null);
        else Toast.makeText(this, message, Toast.LENGTH_SHORT).show();
    }

    private final class LocalDocuments {
        @JavascriptInterface public void exportFile(String name, String content, String mime) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                if (name == null || !name.matches("schichtpilot-(backup-)?[0-9]{4}-[0-9]{2}(-[0-9]{2})?\\.(csv|json)") ||
                        content == null || content.getBytes(StandardCharsets.UTF_8).length > LIMIT ||
                        !("application/json".equals(mime) || "text/csv".equals(mime))) {
                    result(false, "Export nicht möglich: Datei ungültig oder zu groß."); return;
                }
                if (pendingExport != null) { result(false, "Ein Export ist bereits geöffnet."); return; }
                pendingExport = content;
                try {
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType(mime);
                    intent.putExtra(Intent.EXTRA_TITLE, name);
                    startActivityForResult(intent, EXPORT);
                } catch (Exception ex) {
                    pendingExport = null; result(false, "Kein Dateidialog verfügbar.");
                }
                }
            });
        }

        @JavascriptInterface public void perdisRequest(final String id, final String action, final String json) {
            if(id==null||!id.matches("[0-9]{1,14}")||action==null||json==null||json.length()>2100000)return;
            if(perdisExecutor.isShutdown())return;
            perdisExecutor.execute(new Runnable(){@Override public void run(){
                try{
                    JSONObject input=new JSONObject(json); PerdisSession.Page page=null;
                    if("begin".equals(action)){
                        if(perdisSession!=null)perdisSession.close();
                        perdisSession=new PerdisSession(input.getString("url"),input.getString("username"),input.getString("password"));
                        page=perdisSession.begin();
                    } else if("end".equals(action)){
                        if(perdisSession!=null)perdisSession.close();perdisSession=null;
                    } else {
                        if(perdisSession==null)throw new IllegalStateException("Bitte neu anmelden.");
                        if("login".equals(action)){
                            JSONObject raw=input.getJSONObject("hidden"); Map<String,String> fields=new LinkedHashMap<>();Iterator<String> it=raw.keys();
                            while(it.hasNext()){String k=it.next();fields.put(k,raw.getString(k));}
                            page=perdisSession.login(fields,input.getString("userField"),input.getString("passField"),input.getString("buttonField"),input.optString("buttonValue","Anmelden"));
                        }else if("month".equals(action))page=perdisSession.month(input.getString("month"));
                        else throw new IllegalArgumentException("Ungültiger Importvorgang.");
                    }
                    if(page==null)perdisReply(id,"",false);
                    else perdisReply(id,page.html,false);
                }catch(Exception e){
                    if(perdisSession!=null)perdisSession.close();perdisSession=null;
                    String message=e instanceof javax.net.ssl.SSLException?"HTTPS-Prüfung fehlgeschlagen. Gerätezeit, Netzwerk und Fire-OS prüfen.":e instanceof java.net.SocketTimeoutException?"Zeitüberschreitung beim Portal.":e instanceof java.net.UnknownHostException?"Portalname nicht erreichbar. Internet und Adresse prüfen.":(e instanceof IllegalArgumentException||e instanceof IllegalStateException||e instanceof PerdisSession.AccessFailure)?e.getMessage():"Verbindung zum Portal fehlgeschlagen. Prüfe Adresse und Internet.";
                    perdisReply(id,message==null?"PERDIS-Import fehlgeschlagen.":message,true);
                }
            }});
        }
        @JavascriptInterface public void themeDark(final boolean dark){runOnUiThread(new Runnable(){@Override public void run(){int c=dark?Color.rgb(17,26,37):BACKGROUND;if(rootView!=null)rootView.setBackgroundColor(c);if(web!=null)web.setBackgroundColor(c);View decor=getWindow().getDecorView();int mask=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|(Build.VERSION.SDK_INT>=26?View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR:0);decor.setSystemUiVisibility(dark?decor.getSystemUiVisibility()&~mask:decor.getSystemUiVisibility()|mask);}});}
        @JavascriptInterface public String autoStatus(){return PerdisAuto.status(MainActivity.this).toString();}
        @JavascriptInterface public String autoConfigure(String json){try{if(json==null||json.length()>4096)throw new IllegalArgumentException();return PerdisAuto.configure(MainActivity.this,json).toString();}catch(Exception e){return "{\"error\":\"Automatischer Abgleich konnte nicht eingerichtet werden. Prüfe Eingabe und Gerätesicherheit.\"}";}}
        @JavascriptInterface public boolean autoNow(){return PerdisAuto.now(MainActivity.this);}
        @JavascriptInterface public void autoDisable(){PerdisAuto.disable(MainActivity.this);}
        @JavascriptInterface public void autoRead(){PerdisAuto.read(MainActivity.this);}
        @JavascriptInterface public void autoNotifications(){runOnUiThread(new Runnable(){@Override public void run(){try{if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},SYNC_NOTIFICATIONS);else if(!AlarmScheduler.notificationsAllowed(MainActivity.this)){Intent i=Build.VERSION.SDK_INT>=26?new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()):new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()));startActivity(i);}}catch(Exception e){result(false,"Benachrichtigungseinstellungen nicht verfügbar.");}}});}
        @JavascriptInterface public void widgetSync(String raw){PilotWidget.save(MainActivity.this,raw);}
        @JavascriptInterface public void exportReport(String year,String raw){try{final byte[] pdf=PilotReport.build(year,raw);runOnUiThread(new Runnable(){@Override public void run(){if(pendingPdf!=null){result(false,"Ein PDF-Export ist bereits geöffnet.");return;}pendingPdf=pdf;try{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/pdf").putExtra(Intent.EXTRA_TITLE,"schichtpilot-jahresbericht-"+year+".pdf");startActivityForResult(i,PDF);}catch(Exception e){pendingPdf=null;result(false,"Kein PDF-Dateidialog verfügbar.");}}});}catch(Exception e){runOnUiThread(new Runnable(){@Override public void run(){result(false,"PDF-Bericht konnte nicht erstellt werden.");}});}}
        @JavascriptInterface public boolean isTv(){return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_TYPE_MASK)==android.content.res.Configuration.UI_MODE_TYPE_TELEVISION || getPackageManager().hasSystemFeature("android.software.leanback");}
        @JavascriptInterface public void pickCsv(){runOnUiThread(new Runnable(){@Override public void run(){try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("*/*");i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"text/csv","text/comma-separated-values","text/plain","application/vnd.ms-excel","application/octet-stream"});startActivityForResult(i,CSV);}catch(Exception e){result(false,"CSV-Dateidialog nicht verfügbar.");}}});}
        @JavascriptInterface public void syncAlarms(final boolean enabled,final int lead,final String shifts){runOnUiThread(new Runnable(){@Override public void run(){try{AlarmScheduler.sync(MainActivity.this,enabled,lead,shifts);}catch(Exception e){result(false,"Schichtwecker konnte nicht gespeichert werden.");}sendAlarmStatus();}});}
        @JavascriptInterface public void alarmStatus(){runOnUiThread(new Runnable(){@Override public void run(){sendAlarmStatus();}});}
        @JavascriptInterface public void alarmPermissions(){runOnUiThread(new Runnable(){@Override public void run(){requestAlarmPermissions();}});}
        @JavascriptInterface public void testAlarm(){runOnUiThread(new Runnable(){@Override public void run(){if(!AlarmScheduler.notificationsAllowed(MainActivity.this)){requestAlarmPermissions();return;}try{AlarmSoundService.start(MainActivity.this,"Test",0,true);result(true,"Testalarm für maximal 15 Sekunden gestartet.");}catch(Exception e){result(false,"Testalarm konnte nicht gestartet werden.");}sendAlarmStatus();}});}
        @JavascriptInterface public void stopAlarm(){runOnUiThread(new Runnable(){@Override public void run(){stopService(new Intent(MainActivity.this,AlarmSoundService.class));result(true,"Alarm gestoppt.");sendAlarmStatus();}});}
        @JavascriptInterface public void pickRosterImage() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try {
                        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        intent.addCategory(Intent.CATEGORY_OPENABLE);
                        intent.setType("image/*");
                        startActivityForResult(intent, PHOTO);
                    } catch (Exception ex) { result(false, "Kein Foto-Dateidialog verfügbar."); }
                }
            });
        }
        @JavascriptInterface public void importBackup() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                try {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    startActivityForResult(intent, IMPORT);
                } catch (Exception ex) { result(false, "Kein Dateidialog verfügbar."); }
                }
            });
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PDF) {
            byte[] pdf=pendingPdf;pendingPdf=null;if(resultCode!=RESULT_OK||data==null||data.getData()==null)return;
            try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){if(pdf==null||out==null)throw new IllegalStateException();out.write(pdf);result(true,"PDF-Jahresbericht gespeichert.");}catch(Exception e){result(false,"PDF konnte nicht gespeichert werden.");}
        } else if (requestCode == EXPORT) {
            String content = pendingExport;
            pendingExport = null;
            if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
            if (content == null) { result(false, "Export wurde unterbrochen. Bitte wiederholen."); return; }
            try (OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                if (out == null) throw new IllegalStateException();
                out.write(content.getBytes(StandardCharsets.UTF_8));
                out.flush();
                result(true, "Datei gespeichert.");
            } catch (Exception ex) { result(false, "Datei konnte nicht gespeichert werden."); }
        } else if (requestCode == CSV && resultCode == RESULT_OK && data != null && data.getData() != null) {
            final Uri uri=data.getData();new Thread(new Runnable(){@Override public void run(){try(InputStream in=getContentResolver().openInputStream(uri);ByteArrayOutputStream out=new ByteArrayOutputStream()){
                if(in==null)throw new IllegalStateException();byte[] buf=new byte[8192];int count;while((count=in.read(buf))!=-1){if(out.size()+count>4000000)throw new IllegalStateException();out.write(buf,0,count);}byte[] bytes=out.toByteArray();String decoded=new String(bytes,StandardCharsets.UTF_8);if(decoded.indexOf('\uFFFD')>=0)decoded=new String(bytes,java.nio.charset.Charset.forName("windows-1252"));final String raw=decoded;runOnUiThread(new Runnable(){@Override public void run(){if(web==null)return;web.evaluateJavascript("window.PilotCsvBegin()",null);for(int i=0;i<raw.length();i+=32000)web.evaluateJavascript("window.PilotCsvChunk("+JSONObject.quote(raw.substring(i,Math.min(i+32000,raw.length())))+")",null);web.evaluateJavascript("window.PilotCsvEnd()",null);}});
            }catch(Exception e){runOnUiThread(new Runnable(){@Override public void run(){result(false,"CSV-Datei konnte nicht gelesen werden (maximal 4 MB).");}});}}},"pilot-csv").start();
        } else if (requestCode == PHOTO && resultCode == RESULT_OK && data != null && data.getData() != null) {
            final Uri uri = data.getData();
            new Thread(new Runnable() {
                @Override public void run() {
                    try {
                        BitmapFactory.Options opts = new BitmapFactory.Options();
                        opts.inJustDecodeBounds = true;
                        try (InputStream in = getContentResolver().openInputStream(uri)) { BitmapFactory.decodeStream(in, null, opts); }
                        if (opts.outWidth <= 0 || opts.outHeight <= 0) throw new IllegalStateException();
                        opts.inJustDecodeBounds = false;
                        opts.inSampleSize = 1;
                        while (Math.max(opts.outWidth, opts.outHeight) / opts.inSampleSize > 3500) opts.inSampleSize *= 2;
                        Bitmap bmp;
                        try (InputStream in = getContentResolver().openInputStream(uri)) { bmp = BitmapFactory.decodeStream(in, null, opts); }
                        if (bmp == null) throw new IllegalStateException();
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        bmp.compress(Bitmap.CompressFormat.JPEG, 88, out); bmp.recycle();
                        final String encoded = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                        runOnUiThread(new Runnable() {
                            @Override public void run() {
                                if (web == null) return;
                                web.evaluateJavascript("window.PilotImageBegin()", null);
                                for(int i=0;i<encoded.length();i+=48000) {
                                    web.evaluateJavascript("window.PilotImageChunk("+JSONObject.quote(encoded.substring(i, Math.min(i+48000,encoded.length())))+")", null);
                                }
                                web.evaluateJavascript("window.PilotImageEnd()", null);
                            }
                        });
                    } catch (Exception ex) {runOnUiThread(new Runnable() {@Override public void run(){result(false,"Foto konnte nicht gelesen werden.");}});}
                }
            },"pilot-roster").start();
        } else if (requestCode == IMPORT && resultCode == RESULT_OK && data != null && data.getData() != null) {
            final Uri uri = data.getData();
            new Thread(new Runnable() {
                @Override public void run() {
                try (InputStream in = getContentResolver().openInputStream(uri);
                     ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                    if (in == null) throw new IllegalStateException();
                    byte[] chunk = new byte[8192]; int n;
                    while ((n = in.read(chunk)) != -1) {
                        if (out.size() + n > LIMIT) throw new IllegalStateException("too large");
                        out.write(chunk, 0, n);
                    }
                    String content = new String(out.toByteArray(), StandardCharsets.UTF_8);
                    runOnUiThread(new Runnable() {
                @Override public void run() {
                        if (web != null) web.evaluateJavascript("window.PilotNativeImport&&window.PilotNativeImport(" + JSONObject.quote(content) + ")", null);
                        }
                    });
                } catch (Exception ex) {
                    runOnUiThread(new Runnable() {
                        @Override public void run() { result(false, "Sicherung konnte nicht gelesen werden (maximal 8 MB)."); }
                    });
                }
                }
            }, "pilot-import").start();
        }
    }

    private void sendAlarmStatus(){if(web!=null)web.evaluateJavascript("window.PilotAlarmStatus&&window.PilotAlarmStatus("+AlarmScheduler.status(this).toString()+")",null);}
    private void requestAlarmPermissions(){try{
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},ALARM_NOTIFICATIONS);return;}
        if(!AlarmScheduler.notificationsAllowed(this)){Intent i=Build.VERSION.SDK_INT>=26?new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()):new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()));startActivity(i);return;}
        if(Build.VERSION.SDK_INT>=31&&!AlarmScheduler.exactAllowed(this)){startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));return;}
        AlarmScheduler.reschedule(this);sendAlarmStatus();
    }catch(Exception e){result(false,"Gerät bietet diese Wecker-Berechtigung nicht an. Bitte System-Einstellungen prüfen.");sendAlarmStatus();}}
    @Override protected void onResume(){super.onResume();AlarmScheduler.reschedule(this);sendAlarmStatus();PerdisAuto.schedule(this,false);PerdisAuto.due(this);PilotWidget.update(this);if(web!=null)web.evaluateJavascript("window.PilotSyncRefresh&&window.PilotSyncRefresh()",null);}
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants){super.onRequestPermissionsResult(code,permissions,grants);if(code==ALARM_NOTIFICATIONS){AlarmScheduler.reschedule(this);sendAlarmStatus();}}
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);if(intent!=null&&AlarmScheduler.SHOW.equals(intent.getAction())&&web!=null)web.evaluateJavascript("window.PilotOpenAlarm&&window.PilotOpenAlarm()",null);else if(intent!=null&&PerdisAuto.SHOW.equals(intent.getAction())&&web!=null)web.evaluateJavascript("window.PilotOpenSync&&window.PilotOpenSync()",null);}
    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("window.pilotBack?window.pilotBack():false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) MainActivity.super.onBackPressed();
            }
        });
    }

    @Override protected void onDestroy() {
        if(!perdisExecutor.isShutdown()){perdisExecutor.execute(new Runnable(){@Override public void run(){if(perdisSession!=null)perdisSession.close();perdisSession=null;}});perdisExecutor.shutdown();}
        if (web != null) {
            web.removeJavascriptInterface("AndroidPilot");
            web.destroy(); web = null;
        }
        super.onDestroy();
    }
}
