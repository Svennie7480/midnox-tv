package de.midnox.pilot;

import java.util.*;
import java.util.regex.*;
import java.text.SimpleDateFormat;

/** Small, inert parser for WebComm's calendar cells and login form. No remote script execution. */
public final class PerdisSnapshot {
    private static final Pattern ATTR=Pattern.compile("([A-Za-z_:][A-Za-z0-9_:.-]*)\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'=<>`]+))",Pattern.DOTALL);
    private static final Pattern ENTITY=Pattern.compile("&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp|bull|ndash|mdash|auml|ouml|uuml|Auml|Ouml|Uuml|szlig);");
    private static final Pattern TAG=Pattern.compile("<[^>]+>",Pattern.DOTALL);
    private static final Pattern INPUT=Pattern.compile("<(?:input|button)\\b((?:[^<>\"']+|\"[^\"]*\"|'[^']*')*+)>",Pattern.CASE_INSENSITIVE|Pattern.DOTALL);
    private static final Pattern CELL=Pattern.compile("<td\\b((?:[^<>\"']+|\"[^\"]*\"|'[^']*')*+)>",Pattern.CASE_INSENSITIVE|Pattern.DOTALL);
    private static final Pattern END_CELL=Pattern.compile("</td\\s*>",Pattern.CASE_INSENSITIVE);
    private static final Pattern LINK=Pattern.compile("<a\\b((?:[^<>\"']+|\"[^\"]*\"|'[^']*')*+)>",Pattern.CASE_INSENSITIVE|Pattern.DOTALL);
    private static final Pattern SPAN=Pattern.compile("<span\\b[^>]*>(.*?)</span\\s*>",Pattern.CASE_INSENSITIVE|Pattern.DOTALL);
    private static final Pattern DATE=Pattern.compile("\\b(\\d{4}-\\d{2}-\\d{2})\\b");
    static final Set<String> CODES=new HashSet<>(Arrays.asList("U","UF","F","AB","FA","FM","K","KOS","STR","ET"));
    static String decode(String s) {
        Matcher m=ENTITY.matcher(s);StringBuffer out=new StringBuffer();
        while(m.find()){String e=m.group(1),v=m.group();try {
            if(e.startsWith("#x"))v=new String(Character.toChars(Integer.parseInt(e.substring(2),16)));
            else if(e.startsWith("#"))v=new String(Character.toChars(Integer.parseInt(e.substring(1))));
            else {String[] keys={"amp","lt","gt","quot","apos","nbsp","bull","ndash","mdash","auml","ouml","uuml","Auml","Ouml","Uuml","szlig"};String[] vals={"&","<",">","\"","'"," ","•","–","—","ä","ö","ü","Ä","Ö","Ü","ß"};for(int i=0;i<keys.length;i++)if(keys[i].equals(e))v=vals[i];}
        }catch(Exception ignored){}m.appendReplacement(out,Matcher.quoteReplacement(v));}m.appendTail(out);return out.toString();
    }
    static String clean(String s,int max){String v=s.replace('\u00a0',' ').replaceAll("\\s+"," ").trim();return v.length()>max?v.substring(0,max):v;}
    static Map<String,String> attrs(String s){Map<String,String> r=new HashMap<>();Matcher m=ATTR.matcher(s);while(m.find())r.put(m.group(1).toLowerCase(Locale.ROOT),decode(m.group(2)!=null?m.group(2):m.group(3)!=null?m.group(3):m.group(4)));return r;}
    static String get(Map<String,String> a,String k,String fallback){String v=a.get(k);return v==null?fallback:v;}
    static boolean hasClass(String classes,String wanted){return Arrays.asList(classes.split("\\s+")).contains(wanted);}
    static final class Login {
        final Map<String,String> hidden=new LinkedHashMap<>();
        String user,pass,button="ctl00$cntMainBody$lgnView$lgnLogin$LoginButton",value="Anmelden";
    }
    static Login loginFields(String html){
        Login l=new Login();Matcher m=INPUT.matcher(html);while(m.find()){
            Map<String,String> a=attrs(m.group(1));String name=a.get("name");if(name==null)continue;String n=name.toLowerCase(Locale.ROOT),type=get(a,"type","").toLowerCase(Locale.ROOT);
            if(n.contains("username"))l.user=name;
            if(n.contains("password")&&("password".equals(type)||l.pass==null))l.pass=name;
            if("hidden".equals(type))l.hidden.put(name,get(a,"value",""));
            if(n.contains("loginbutton")){l.button=name;l.value=get(a,"value","Anmelden");}
        }if(l.user==null||l.pass==null)throw new IllegalStateException("WebComm-Anmeldung nicht erkannt.");return l;
    }
    static boolean isLogin(String html){boolean user=false,pass=false;Matcher m=INPUT.matcher(html);while(m.find()){Map<String,String> a=attrs(m.group(1));String n=get(a,"name","").toLowerCase(Locale.ROOT);if(n.contains("username"))user=true;if(n.contains("password")&&"password".equalsIgnoreCase(a.get("type")))pass=true;}return user&&pass;}
    static final class Cell {
        final String date,title,code;
        Cell(String d,String t,String c){date=d;title=t;code=c;}
        boolean hasDuty(){return Pattern.compile("Zeit\\s*:",Pattern.CASE_INSENSITIVE).matcher(title).find()||CODES.contains(code);}
        String signature(){return CODES.contains(code)?code:hasDuty()?title+"\n"+code:"";}
        String display(){return signature().isEmpty()?"Kein erkannter Dienst":CODES.contains(code)||title.isEmpty()?code:(title.length()>300?title.substring(0,300)+"…":title);}
    }
    static Map<String,Cell> month(String html,String month){
        if(isLogin(html))throw new SecurityException("Anmeldung fehlgeschlagen oder Sitzung abgelaufen.");
        Map<String,Cell> out=new TreeMap<>();Matcher m=CELL.matcher(html);while(m.find()){
            Map<String,String> a=attrs(m.group(1));String classes=get(a,"class","");
            if(!hasClass(classes,"calDay")||hasClass(classes,"calOther"))continue;
            Matcher end=END_CELL.matcher(html);if(!end.find(m.end()))continue;String body=html.substring(m.end(),end.start());
            Matcher link=LINK.matcher(body);String date=null;while(link.find()){Matcher d=DATE.matcher(get(attrs(link.group(1)),"href",""));if(d.find()&&d.group(1).startsWith(month+"-")&&validDate(d.group(1))){date=d.group(1);break;}}if(date==null)continue;
            String title=clean(get(a,"title",""),1500);Matcher sm=SPAN.matcher(body);String code="";while(sm.find()){String value=clean(decode(TAG.matcher(sm.group(1)).replaceAll("")),20).toUpperCase(Locale.ROOT);if(code.isEmpty())code=value;if(CODES.contains(value)){code=value;break;}}
            if(code.isEmpty()){Matcher lm=Pattern.compile("<a\\b[^>]*>(.*?)</a\\s*>",Pattern.CASE_INSENSITIVE|Pattern.DOTALL).matcher(body);while(lm.find()){String value=clean(decode(TAG.matcher(lm.group(1)).replaceAll("")),20).toUpperCase(Locale.ROOT);if(CODES.contains(value)||value.matches("[0-9]{2,5}[A-Z]?"))code=value;}}
            if(!out.containsKey(date))out.put(date,new Cell(date,title,code));
        }return out;
    }
    static boolean validDate(String s){try{SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT);f.setLenient(false);return f.format(f.parse(s)).equals(s);}catch(Exception e){return false;}}
    static boolean changed(Cell old,Cell current){return old!=null&&current!=null&&!old.signature().equals(current.signature());}
}
