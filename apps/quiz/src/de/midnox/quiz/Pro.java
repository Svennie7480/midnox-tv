package de.midnox.quiz;

import android.app.Activity;
import java.lang.reflect.Method;

/** Brücke zur Amazon-Vollversion (de.midnox.shop.Shop). In der midnox-Store-Ausgabe fehlt Shop -> immer Vollversion. */
final class Pro {
    static final int FREE_PLAYERS = 3;
    static Class<?> shop;
    static void attach(Activity a, Runnable onChange) {
        try {
            shop = Class.forName("de.midnox.shop.Shop");
            shop.getMethod("attach", Activity.class, android.webkit.WebView.class).invoke(null, a, null);
            shop.getMethod("onChange", Runnable.class).invoke(null, onChange);
        } catch (Throwable t) { shop = null; }
    }
    static boolean edition() { return shop != null; }      // true = Amazon-Ausgabe mit Kaufoption
    static boolean is() { try { return shop == null || (Boolean) shop.getMethod("isPro").invoke(null); } catch (Throwable t) { return true; } }
    static String price() { try { return shop == null ? "" : (String) shop.getMethod("price").invoke(null); } catch (Throwable t) { return ""; } }
    static void buy() { try { if (shop != null) shop.getMethod("buy").invoke(null); } catch (Throwable ignored) {} }
}
