package de.midnox.shop;

import android.app.Activity;
import android.app.Application;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.amazon.device.iap.PurchasingListener;
import com.amazon.device.iap.PurchasingService;
import com.amazon.device.iap.model.FulfillmentResult;
import com.amazon.device.iap.model.Product;
import com.amazon.device.iap.model.ProductDataResponse;
import com.amazon.device.iap.model.PurchaseResponse;
import com.amazon.device.iap.model.PurchaseUpdatesResponse;
import com.amazon.device.iap.model.Receipt;
import com.amazon.device.iap.model.UserDataResponse;

import org.json.JSONObject;

import java.io.InputStream;
import java.util.Collections;

/**
 * Vollversion per Amazon In-App-Kauf (nur in der Amazon-Ausgabe enthalten).
 * Die midnox-Store-Ausgabe hat diese Klasse nicht – dort ist alles frei.
 *
 * Einbindung (per Reflection, damit die Store-Ausgabe ohne SDK baut):
 *   Shop.attach(activity, webView)  – WebView-Apps bekommen window.Shop und Rückruf window.onShop(pro)
 *   Shop.attach(activity, null)     – native Apps fragen Shop.isPro() / rufen Shop.buy()
 */
public final class Shop implements PurchasingListener {
    static final String TAG = "midnox-shop";
    static Shop me;

    final Activity act;
    final WebView web;
    final SharedPreferences prefs;
    String sku = "vollversion", fallbackPrice = "", userId = "";
    String price = "";
    boolean pro, letterbox;
    Runnable onChange;

    private Shop(Activity a, WebView w) {
        act = a; web = w;
        prefs = a.getSharedPreferences("midnox_shop", Context.MODE_PRIVATE);
        try (InputStream in = a.getAssets().open("shop.json")) {
            byte[] b = new byte[in.available()]; int n = in.read(b);
            JSONObject j = new JSONObject(new String(b, 0, Math.max(0, n), "UTF-8"));
            sku = j.optString("sku", sku); fallbackPrice = j.optString("price", ""); letterbox = j.optBoolean("letterbox", false);
        } catch (Exception e) { Log.w(TAG, "shop.json fehlt", e); }
        pro = prefs.getBoolean("pro_" + sku, false);    // zuletzt bekannter Stand (offline nutzbar)
        price = fallbackPrice;
    }

    // ---------------------------------------------------------------- Einstieg
    /** Fire-Tablets haben 16:10 – die Spiele sind für 16:9 gebaut. Bild mittig in 16:9 mit schwarzen Rändern. */
    static void letterbox(final Activity a) {
        a.getWindow().getDecorView().post(new Runnable() { public void run() {
            View root = a.findViewById(android.R.id.content);
            if (!(root instanceof FrameLayout)) return;
            root.setBackgroundColor(0xFF000000);
            root.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
                public void onLayoutChange(View v, int l, int t, int r, int b, int ol, int ot, int or, int ob) {
                    FrameLayout f = (FrameLayout) v; if (f.getChildCount() == 0) return;
                    final View c = f.getChildAt(0); int W = r - l, H = b - t; if (W <= 0 || H <= 0) return;
                    int w = W, h = H;
                    if (Math.abs(W * 9 - H * 16) > W / 40) { if (W * 9 > H * 16) w = H * 16 / 9; else h = W * 9 / 16; }
                    if (c.getWidth() == w && c.getHeight() == h) return;
                    final FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(w, h, Gravity.CENTER);
                    c.post(new Runnable() { public void run() { c.setLayoutParams(lp); } });
                }
            });
            root.requestLayout();
        } });
    }

    public static void attach(Activity a, WebView w) {
        if (me != null) return;
        me = new Shop(a, w);
        if (me.letterbox) letterbox(a);
        if (w != null) w.addJavascriptInterface(new Js(), "Shop");
        try {
            PurchasingService.registerListener(a.getApplicationContext(), me);
            PurchasingService.enablePendingPurchases();
        } catch (Throwable t) { Log.w(TAG, "IAP nicht verfügbar", t); }
        a.getApplication().registerActivityLifecycleCallbacks(new Application.ActivityLifecycleCallbacks() {
            public void onActivityResumed(Activity x) { if (x == me.act) me.refresh(); }
            public void onActivityCreated(Activity x, Bundle b) {}
            public void onActivityStarted(Activity x) {}
            public void onActivityPaused(Activity x) {}
            public void onActivityStopped(Activity x) {}
            public void onActivitySaveInstanceState(Activity x, Bundle b) {}
            public void onActivityDestroyed(Activity x) { if (x == me.act) me = null; }
        });
        me.refresh();
    }
    public static boolean isPro() { return me == null || me.pro; }
    public static String price() { return me == null ? "" : me.price; }
    public static void buy() { if (me != null) me.startPurchase(); }
    public static void onChange(Runnable r) { if (me != null) me.onChange = r; }

    void refresh() {
        try {
            PurchasingService.getUserData();
            PurchasingService.getPurchaseUpdates(false);
            PurchasingService.getProductData(Collections.singleton(sku));
        } catch (Throwable t) { Log.w(TAG, "refresh", t); }
    }
    void startPurchase() {
        try { PurchasingService.purchase(sku); }
        catch (Throwable t) { Log.w(TAG, "purchase", t); notifyJs("Kauf gerade nicht möglich"); }
    }

    void setPro(boolean p) {
        boolean changed = p != pro;
        pro = p; prefs.edit().putBoolean("pro_" + sku, p).apply();
        if (changed) notifyJs(null);
    }
    void notifyJs(final String error) {
        act.runOnUiThread(new Runnable() { public void run() {
            if (onChange != null) onChange.run();
            if (web != null) web.evaluateJavascript("window.onShop&&window.onShop(" + pro + "," + JSONObject.quote(error == null ? "" : error) + ")", null);
        } });
    }

    // ---------------------------------------------------------------- Amazon-Rückrufe
    @Override public void onUserDataResponse(UserDataResponse r) {
        if (r.getRequestStatus() == UserDataResponse.RequestStatus.SUCCESSFUL && r.getUserData() != null) {
            String uid = r.getUserData().getUserId();
            if (uid != null && !uid.equals(prefs.getString("uid", uid))) setPro(false);   // anderes Amazon-Konto
            userId = uid == null ? "" : uid; prefs.edit().putString("uid", userId).apply();
        }
    }
    @Override public void onProductDataResponse(ProductDataResponse r) {
        if (r.getRequestStatus() != ProductDataResponse.RequestStatus.SUCCESSFUL) return;
        Product p = r.getProductData().get(sku);
        if (p != null && p.getPrice() != null && !p.getPrice().isEmpty()) { price = p.getPrice(); notifyJs(null); }
    }
    @Override public void onPurchaseUpdatesResponse(PurchaseUpdatesResponse r) {
        if (r.getRequestStatus() != PurchaseUpdatesResponse.RequestStatus.SUCCESSFUL) return;
        for (Receipt rc : r.getReceipts()) handle(rc);
        if (r.hasMore()) PurchasingService.getPurchaseUpdates(false);
    }
    @Override public void onPurchaseResponse(PurchaseResponse r) {
        switch (r.getRequestStatus()) {
            case SUCCESSFUL: handle(r.getReceipt()); break;
            case ALREADY_PURCHASED: setPro(true); notifyJs(null); break;
            case PENDING: notifyJs("Kauf wird noch bestätigt …"); break;
            case FAILED: notifyJs(""); break;   // abgebrochen
            default: notifyJs("Kauf gerade nicht möglich"); break;
        }
    }
    void handle(Receipt rc) {
        if (rc == null || !sku.equals(rc.getSku())) return;
        if (rc.isCanceled()) { setPro(false); return; }
        if (rc.isDeferred()) return;
        setPro(true);
        try { PurchasingService.notifyFulfillment(rc.getReceiptId(), FulfillmentResult.FULFILLED); } catch (Throwable ignored) {}
    }

    // ---------------------------------------------------------------- JS-Brücke
    static final class Js {
        @JavascriptInterface public boolean isPro() { return Shop.isPro(); }
        @JavascriptInterface public String price() { return Shop.price(); }
        @JavascriptInterface public void buy() { Shop.buy(); }
    }
}
