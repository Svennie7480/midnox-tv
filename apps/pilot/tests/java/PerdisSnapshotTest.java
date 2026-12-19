package de.midnox.pilot;
import java.util.*;
public class PerdisSnapshotTest {
 public static void main(String[] args){
  String login="<form><input type='hidden' name='__VIEWSTATE' value='a&amp;b'><input name='ctl$UserName'><input type='password' name='ctl$Password'/><input name='ctl$LoginButton' value='Anmelden' type='submit'></form>";
  PerdisSnapshot.Login l=PerdisSnapshot.loginFields(login);if(!"a&b".equals(l.hidden.get("__VIEWSTATE"))||!"ctl$UserName".equals(l.user)||!PerdisSnapshot.isLogin(login))throw new AssertionError("Login parse");
  String html="<table><tr><td class='calDay' title='Dienst: 315 &#8226; Zeit: 06:00 – 14:00 • Pause: 30 min'><a href='?2026-12-19'><span>315</span></a></td><td class='calDay' title=''><a href='?2026-12-20'><span>F</span></a></td><td class='calDay calOther'><a href='?2026-12-21'><span>F</span></a></td></tr></table>";
  Map<String,PerdisSnapshot.Cell> a=PerdisSnapshot.month(html,"2026-12");if(a.size()!=2||!a.get("2026-12-19").hasDuty()||!a.get("2026-12-20").hasDuty())throw new AssertionError("Month parse");
  Map<String,PerdisSnapshot.Cell> b=PerdisSnapshot.month(html.replace("14:00","15:00").replace(">F</span>","></span>"),"2026-12");
  if(!PerdisSnapshot.changed(a.get("2026-12-19"),b.get("2026-12-19"))||!PerdisSnapshot.changed(a.get("2026-12-20"),b.get("2026-12-20"))||PerdisSnapshot.changed(a.get("2026-12-19"),null)||PerdisSnapshot.changed(a.get("2026-12-19"),a.get("2026-12-19")))throw new AssertionError("Diff");
  try{PerdisSnapshot.month(login,"2026-12");throw new AssertionError("login detected");}catch(SecurityException expected){}
  String big=login.replace("a&amp;b",String.join("",Collections.nCopies(100000,"a")));if(PerdisSnapshot.loginFields(big).hidden.get("__VIEWSTATE").length()!=100000)throw new AssertionError("long token");
  System.out.println("AUTO SYNC PARSER PASS: form tokens, month cells, change detection, missing days, login expiry");
 }
}
