package de.midnox.pilot;
import java.text.SimpleDateFormat;import java.util.*;
public final class AlarmPlanTest {
 static final TimeZone Z=TimeZone.getTimeZone("Europe/Berlin");
 static long t(String s)throws Exception{SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.ROOT);f.setTimeZone(Z);f.setLenient(false);return f.parse(s).getTime();}
 static void eq(boolean v,String m){if(!v)throw new AssertionError(m);}
 public static void main(String[] args)throws Exception{List<AlarmPlan.Shift> list=Arrays.asList(new AlarmPlan.Shift("2026-12-17","06:00","zweiter Dienst"),new AlarmPlan.Shift("2026-12-16","05:00","erster Dienst"),new AlarmPlan.Shift("2026-12-16","15:00","geteilt"),new AlarmPlan.Shift("2026-12-14","04:00","Vergangenheit"));
 AlarmPlan.Next next=AlarmPlan.next(list,480,t("2026-12-15 20:00"),Z);eq(next.at==t("2026-12-15 21:00"),"lead on previous day");eq(next.shiftStart==t("2026-12-16 05:00"),"shift start");eq(AlarmPlan.next(list,480,t("2026-12-15 22:00"),Z).at==t("2026-12-16 07:00"),"past alarm skipped");eq(AlarmPlan.next(list,0,t("2026-12-16 05:00"),Z).at==t("2026-12-16 15:00"),"due alarm skipped");eq(AlarmPlan.next(list,60,t("2026-12-31 12:00"),Z)==null,"no future alarm");eq(AlarmPlan.next(Collections.singletonList(new AlarmPlan.Shift("2027-03-28","02:30","invalid DST")),60,t("2027-03-27 12:00"),Z)==null,"invalid DST skipped");eq(AlarmPlan.next(Collections.singletonList(new AlarmPlan.Shift("2027-03-29","05:30","DST")),90,t("2027-03-28 12:00"),Z).at==t("2027-03-29 04:00"),"DST future");try{AlarmPlan.next(list,2881,0,Z);throw new AssertionError("lead cap");}catch(IllegalArgumentException expected){}System.out.println("ALARM PLAN PASS: previous day, earliest shift, split shift, overdue skip, DST, lead cap");}
}
