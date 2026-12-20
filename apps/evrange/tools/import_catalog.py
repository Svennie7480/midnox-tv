#!/usr/bin/env python3
"""Import only upstream-verified, sourced German-market variants from a pinned Gaia EVDB SQLite release.
Usage: python tools/import_catalog.py /path/to/evdb.db
Factual manually researched priority models are appended separately; no inferred net values stored as facts.
"""
import json,sqlite3,sys,math,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
con=sqlite3.connect(sys.argv[1]);con.row_factory=sqlite3.Row
data=[]
def bounded(x,lo,hi):return x if isinstance(x,(int,float)) and math.isfinite(x) and lo<=x<=hi else None
for r in con.execute("""select v.*,m.brand,m.name,m.drag_coefficient,m.width_mm as model_width,m.height_mm as model_height
from vehicle_variants v join vehicle_models m on m.id=v.model_id
where v.data_quality='verified' and exists (select 1 from market_availability a where a.variant_id=v.id and a.market_code='DE')"""):
    sources=[s for s in json.loads(r['sources'] or '[]') if isinstance(s,str) and s.startswith(('https://','http://'))]
    if not sources:continue
    nominal=bounded(r['battery_capacity_kwh'],5,250);net=bounded(r['battery_usable_kwh'],5,250)
    wltp=bounded(r['range_wltp_km'],100,1200)
    if not net or not wltp or (nominal and net>nominal+.15):continue
    row={'id':'gaia-'+r['id'],'brand':r['brand'],'model':r['name']+' '+r['variant_name'],'modelBase':r['name'],'variant':r['variant_name'],'year':r['model_year'],'nominal':nominal,'net':net,'wltp':wltp,'wltpConsumption':bounded(r['consumption_wltp_kwh_100km'],5,60),
         'mass':bounded(r['weight_curb_kg'],700,4500),'dc':bounded(r['dc_charge_power_kw'],1,500),'dcMinutes':bounded(r['dc_charge_time_10_80_min'],5,180),'ac':bounded(r['ac_charge_power_kw'],1,44),'motor':bounded(r['total_power_kw'],10,1500),'chemistry':r['battery_chemistry'],'cd':bounded(r['drag_coefficient'],.15,.7),'width':bounded(r['width_mm'] or r['model_width'],1000,3000),'height':bounded(r['height_mm'] or r['model_height'],1000,3500),'source':sources[0],'sources':sources[:12],'checked':r['updated_at'],'quality':'upstream-verified','dataset':'gaia-charge/evdb','license':'CC BY-SA 4.0','licenseUrl':'https://creativecommons.org/licenses/by-sa/4.0/','datasetVersion':'2026.08.14-1800'}
    data.append({k:v for k,v in row.items() if v is not None})
# Individually compiled manufacturer facts: the official BYD sheet calls battery capacity (not net).
byd25='https://www.byd.com/material/byd-site/de/pdfs/dolphin-surf/Dolphin-surf-0525-BPS-DE-V2_Web.pdf'
byd26='https://www.byd.com/material/__EU/byd-site/de/preview/DOLPHIN-SURF-2026_Brochure_DE.pdf'
for year,source in [(2025,byd25),(2026,byd26)]:
    for variant,nominal,wltp,cons,mass,dc,motor in [('Active',30,220,15.5,1294,65,65),('Boost',43.2,322,15.6,1370,85,65),('Comfort',43.2,310,16,1390,85,115)]:
        row={'id':f'byd-surf-{variant.lower()}-{year}','brand':'BYD','model':'Dolphin Surf '+variant,'modelBase':'Dolphin Surf','variant':variant,'year':year,'nominal':nominal,'wltp':wltp,'wltpConsumption':cons,'mass':mass,'massEU':True,'dc':dc,'dcMinutes':30,'ac':11,'motor':motor,'chemistry':'LFP','width':1720,'height':1590,'source':source,'sources':[source],'checked':'2026-12-20','quality':'manufacturer'}
        if year==2025 and variant=='Boost':
            row.update(net=43.2,netSource='https://assets.adac.de/image/upload/v1763736815/ADAC-eV/KOR/Text/PDF/byd-dolphin-surf-boost__1__gabiju.pdf')
            row['sources'].append(row['netSource'])
        data.append(row)
# Explicit manufacturer capacities for prioritized variants with no independent net confirmation.
extra=[
 {'id':'leap-t03','brand':'Leapmotor','model':'T03','modelBase':'T03','variant':'BEV','year':2025,'nominal':37.3,'net':36,'wltp':275,'wltpConsumption':15.7,'source':'https://www.leapmotor.net/de-de/modelle/t03','netSource':'https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/leapmotor/t03/1generation/337001/'},
 {'id':'leap-b10-pro-2026','brand':'Leapmotor','model':'B10 BEV Pro','modelBase':'B10','variant':'Pro','year':2026,'nominal':56.2,'wltp':361,'dc':140,'motor':160,'source':'https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/leapmotor/leapmotor-b10/'},
 {'id':'leap-b10-promax-2026','brand':'Leapmotor','model':'B10 BEV ProMax','modelBase':'B10','variant':'ProMax','year':2026,'nominal':67.1,'wltp':434,'dc':168,'motor':160,'source':'https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/leapmotor/leapmotor-b10/'},
 {'id':'leap-c10-pro-2026','brand':'Leapmotor','model':'C10 BEV Pro','modelBase':'C10','variant':'Pro','year':2026,'nominal':69.9,'wltp':425,'wltpConsumption':18.5,'motor':160,'source':'https://www.leapmotor.net/docs/lpmiwebsitededelibraries/c10-documents/preisliste_leapmotor_c10_my25-26_d_20260701_v20260701.pdf'},
 {'id':'leap-c10-promax-2026','brand':'Leapmotor','model':'C10 BEV ProMax 800V','modelBase':'C10','variant':'ProMax 800V','year':2026,'nominal':81.9,'motor':220,'wltp':510,'wltpConsumption':18,'dc':180,'ac':11,'source':'https://www.leapmotor.net/docs/lpmiwebsitededelibraries/c10-documents/preisliste_leapmotor_c10_my25-26_d_20260701_v20260701.pdf'}
]
for variant,nominal,wltp,cons,dc,mins in [('Comfort',82.5,482,19.9,150,32),('Design AWD',82.5,456,21.4,150,32),('Excellence AWD',91.3,502,21.9,230,24)]:
    extra.append({'id':'byd-sealion7-'+variant.lower().replace(' ','-')+'-2025','brand':'BYD','model':'Sealion 7 '+variant,'modelBase':'Sealion 7','variant':variant,'year':2025,'nominal':nominal,'wltp':wltp,'wltpConsumption':cons,'dc':dc,'dcMinutes':mins,'ac':11,'chemistry':'LFP','source':'https://www.byd.com/material/byd-site/de/pdfs/sealion-7/BYD-SEALION-7-1124-BPS-DE-V2-web.pdf'})
extra.extend([
 {'id':'byd-tang-2024','brand':'BYD','model':'Tang AWD','modelBase':'Tang','variant':'AWD','year':2024,'nominal':108.8,'wltp':530,'wltpConsumption':24,'source':'https://www.byd.com/de/konfiguration/tang'},
 {'id':'byd-atto2-64-8-2026','brand':'BYD','model':'Atto 2 64,8 kWh','modelBase':'Atto 2','variant':'64,8 kWh','year':2026,'nominal':64.8,'wltp':430,'source':'https://www.byd.com/de/konfiguration/atto-2'}
])
for row in extra:row.update(quality='manufacturer',checked='2026-12-20',sources=[row['source']]+([row['netSource']] if 'netSource' in row else []));data.append(row)
data.sort(key=lambda r:(r['brand'].casefold(),r['modelBase'].casefold(),-r['year'],r['variant'].casefold()))
assert len({r['id'] for r in data})==len(data)
payload=json.dumps(data,ensure_ascii=False,separators=(',',':'))
(ROOT/'assets/catalog.js').write_text('/* Imported factual catalog; attribution and license in data/GAIA-LICENSE.txt. */\nwindow.CATALOG_VERSION="2026.12.20-r2";\nwindow.CATALOG='+payload+';\n',encoding='utf-8')
(ROOT/'backend/catalog.json').write_text(payload+'\n',encoding='utf-8')
(ROOT/'assets/catalog-license.js').write_text('window.CATALOG_LICENSE='+json.dumps((ROOT/'data/GAIA-LICENSE.txt').read_text(),ensure_ascii=False)+';\n',encoding='utf-8')
print(f"{len(data)} variants, {len({x['brand'] for x in data})} brands, {sum('net' in x for x in data)} with documented upstream/individually sourced net, {sum(x.get('dataset')=='gaia-charge/evdb' for x in data)} Gaia records")
