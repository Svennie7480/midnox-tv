package de.midnox.pilot;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
/** The system wakes the process for an opted-in alarm; reboot/time changes replan only. */
public final class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent){if(intent==null)return;if(AlarmScheduler.FIRE.equals(intent.getAction()))AlarmScheduler.fire(c,intent.getLongExtra("when",0));else AlarmScheduler.reschedule(c);}
}
