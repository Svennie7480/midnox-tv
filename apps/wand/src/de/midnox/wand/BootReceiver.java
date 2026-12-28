package de.midnox.wand;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Startet die Wand-App nach dem Hochfahren automatisch. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (a != null && (a.equals(Intent.ACTION_BOOT_COMPLETED) || a.equals("android.intent.action.QUICKBOOT_POWERON"))) {
            Intent launch = new Intent(c, MainActivity.class);
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(launch);
        }
    }
}
