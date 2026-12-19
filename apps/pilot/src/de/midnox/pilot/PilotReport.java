package de.midnox.pilot;
import android.graphics.*;
import android.graphics.pdf.PdfDocument;
import java.io.ByteArrayOutputStream;
import org.json.*;
final class PilotReport{
    static byte[] build(String year,String raw)throws Exception{
        if(!year.matches("[0-9]{4}")||raw==null||raw.length()>80000)throw new IllegalArgumentException();
        JSONObject data=new JSONObject(raw);JSONArray lines=data.getJSONArray("lines");if(lines.length()>240)throw new IllegalArgumentException();
        PdfDocument doc=new PdfDocument();Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);int pageNo=0,index=0;try{
            while(index<lines.length()||pageNo==0){
                PdfDocument.Page page=doc.startPage(new PdfDocument.PageInfo.Builder(595,842,++pageNo).create());Canvas c=page.getCanvas();
                p.setColor(Color.rgb(20,54,76));c.drawRect(0,0,595,105,p);p.setColor(Color.WHITE);p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));p.setTextSize(13);c.drawText("MIDNOX SCHICHTPILOT",36,35,p);p.setTextSize(26);c.drawText("Jahresbericht "+year,36,68,p);p.setTextSize(10);c.drawText("Lokale Auswertung · gespeicherte Plan- und Ist-Daten",36,88,p);
                float y=135;while(index<lines.length()&&y<780){
                    JSONObject row=lines.getJSONObject(index++);String label=row.optString("label",""),value=row.optString("value","");label=label.substring(0,Math.min(label.length(),120));value=value.substring(0,Math.min(value.length(),180));
                    boolean heading=value.isEmpty();p.setColor(Color.rgb(26,52,68));p.setTypeface(Typeface.create("sans-serif",heading?Typeface.BOLD:Typeface.NORMAL));p.setTextSize(heading?14:11);float max=heading?523:270;label=fit(label,p,max);c.drawText(label,36,y,p);
                    if(!heading){p.setColor(Color.rgb(15,118,110));p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));value=fit(value,p,245);c.drawText(value,559-p.measureText(value),y,p);p.setColor(Color.rgb(220,229,232));p.setStrokeWidth(.6f);c.drawLine(36,y+6,559,y+6,p);}y+=heading?26:21;
                }
                p.setColor(Color.rgb(95,112,123));p.setTextSize(9);p.setTypeface(Typeface.DEFAULT);c.drawText("Keine amtliche Arbeitszeit- oder Lohnabrechnung · Seite "+pageNo,36,815,p);doc.finishPage(page);
            }ByteArrayOutputStream out=new ByteArrayOutputStream();doc.writeTo(out);return out.toByteArray();
        }finally{doc.close();}
    }
    private static String fit(String s,Paint p,float width){if(p.measureText(s)<=width)return s;int n=p.breakText(s,true,width-p.measureText("…"),null);return s.substring(0,Math.max(0,n))+"…";}
}
