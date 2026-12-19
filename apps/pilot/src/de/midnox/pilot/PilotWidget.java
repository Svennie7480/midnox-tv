package de.midnox.pilot;
import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import org.json.*;
import java.util.*;
import java.text.SimpleDateFormat;

public final class PilotWidget extends AppWidgetProvider{
    private static final String STORE="pilot_widget";
    static void save(Context c,String raw){try{if(raw==null||raw.length()>180000)return;JSONArray arr=new JSONArray(raw);if(arr.length()>1200)return;c.getSharedPreferences(STORE,Context.MODE_PRIVATE).edit().putString("shifts",arr.toString()).apply();update(c);}catch(Exception ignored){}}
    static void update(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);int[] ids=m.getAppWidgetIds(new ComponentName(c,PilotWidget.class));if(ids.length>0)render(c,m,ids);}
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){render(c,m,ids);}
    @Override public void onReceive(Context c,Intent i){super.onReceive(c,i);String action=i.getAction();if(Intent.ACTION_DATE_CHANGED.equals(action)||Intent.ACTION_TIME_CHANGED.equals(action)||Intent.ACTION_TIMEZONE_CHANGED.equals(action)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(action))update(c);}
    private static void render(Context c,AppWidgetManager m,int[] ids){
        String date="Kein geplanter Dienst",name="SchichtPilot öffnen";try{
            JSONArray list=new JSONArray(c.getSharedPreferences(STORE,Context.MODE_PRIVATE).getString("shifts","[]"));SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.ROOT);f.setLenient(false);long now=System.currentTimeMillis(),earliest=Long.MAX_VALUE;JSONObject best=null;
            for(int j=0;j<list.length();j++){JSONObject x=list.getJSONObject(j);long at=f.parse(x.getString("date")+" "+x.getString("start")).getTime();if(at>=now&&at<earliest){earliest=at;best=x;}}
            if(best!=null){date=new SimpleDateFormat("EEE, dd.MM. · HH:mm",Locale.GERMANY).format(new Date(earliest));name=best.optString("label","Dienst");}
        }catch(Exception ignored){}
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.pilot_widget);v.setTextViewText(R.id.widget_date,date);v.setTextViewText(R.id.widget_name,name);
        PendingIntent pi=PendingIntent.getActivity(c,6004,new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);v.setOnClickPendingIntent(R.id.widget_root,pi);
        for(int id:ids)m.updateAppWidget(id,v);
    }
}
