package de.midnox.shop;

import android.app.Activity;

/**
 * Brücke für Godot-Spiele (midnox Escape). Godot ruft diese statischen Methoden über
 * JavaClassWrapper auf; die Amazon-Aufrufe laufen auf dem UI-Thread.
 * Nur in der Amazon-Ausgabe enthalten – fehlt die Klasse, ist das Spiel frei.
 */
public final class GodotShop {
    private GodotShop() {}

    public static void start(final Activity a) {
        if (a == null) return;
        a.runOnUiThread(new Runnable() { public void run() {
            try { Shop.attach(a, null); } catch (Throwable t) { android.util.Log.w(Shop.TAG, "attach", t); }
        } });
    }

    public static boolean isPro() { return Shop.me != null && Shop.me.pro; }

    public static String price() { return Shop.price(); }

    public static void buy() {
        final Shop s = Shop.me;
        if (s == null) return;
        s.act.runOnUiThread(new Runnable() { public void run() { s.startPurchase(); } });
    }

    public static void refresh() {
        final Shop s = Shop.me;
        if (s == null) return;
        s.act.runOnUiThread(new Runnable() { public void run() { s.refresh(); } });
    }
}
