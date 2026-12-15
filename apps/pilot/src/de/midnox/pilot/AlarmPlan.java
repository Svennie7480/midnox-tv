package de.midnox.pilot;

import java.text.ParsePosition;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/** Pure local wall-clock scheduling; no network and no inferred shift times. */
public final class AlarmPlan {
    public static final class Shift {
        public final String date, start, label;
        public Shift(String date,String start,String label){this.date=date;this.start=start;this.label=label;}
    }
    public static final class Next {
        public final long at, shiftStart;
        public final String label;
        Next(long at,long shiftStart,String label){this.at=at;this.shiftStart=shiftStart;this.label=label;}
    }
    public static Next next(List<Shift> shifts,int lead,long now,TimeZone zone){
        if(lead<0||lead>2880)throw new IllegalArgumentException("Vorlauf muss zwischen 0 und 48 Stunden liegen.");
        SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.ROOT);fmt.setLenient(false);fmt.setTimeZone(zone);
        Next earliest=null;for(Shift shift:shifts){
            if(shift.date==null||shift.start==null||!shift.date.matches("\\d{4}-\\d{2}-\\d{2}")||!shift.start.matches("(?:[01]\\d|2[0-3]):[0-5]\\d"))continue;
            String raw=shift.date+" "+shift.start;ParsePosition pos=new ParsePosition(0);Date date=fmt.parse(raw,pos);if(date==null||pos.getIndex()!=raw.length())continue;
            long at=date.getTime()-lead*60000L;if(at<=now||date.getTime()<=now)continue;
            if(earliest==null||at<earliest.at)earliest=new Next(at,date.getTime(),shift.label==null?"Dienst":shift.label);
        }
        return earliest;
    }
}
