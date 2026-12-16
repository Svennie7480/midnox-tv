extends RefCounted
# Langzeit-Ziele: Dorfstufe (Wert des Dorfes aus Gebäuden, Vielfalt und Bewohnern),
# Epochen-Wunder in Bauabschnitten und der Rückkehr-Bericht nach einer Spielpause.
# Alles arbeitet auf dem Spielstand (city.w) und liefert Ergebnisse im Format von city.result().

# ---------------------------------------------------------------- Dorfstufe
const MAX_LEVEL := 40
# Mindest-Dorfstufe, um von Epoche i in Epoche i+1 zu wechseln
const ERA_REQ := [1,4,6,8,11,14,17,20]
const CATS := {"wohnen":"Wohnen","versorgung":"Versorgung","handwerk":"Handwerk","schoenheit":"Schönheit","wunder":"Wunder"}
const SUPPLY := ["lager","garten","brunnen","speicher","raeucherei","baeckerei","acker","regenfass","bew_graben","kompost","trockenspeicher","wassermuehle","gewaechshaus","markt","warenhaus"]
const CRAFT := ["werkstatt","saegewerk","schule","fabrik","labor","buero","kuppel","meiler","kupferofen","bronzegiesserei","eisenschmiede","aufbereitung","bergwerk"]

static func threshold(level:int) -> int:
	# Punkte, die für eine Stufe insgesamt nötig sind (Stufe 1 = 0)
	var n=level-1
	return 12*n+3*n*n

static func category(city,k:String) -> String:
	var b:Dictionary=city.data.BUILD.get(k,{})
	if b.get("wonder",false): return "wunder"
	if city.HOUSING.has(k): return "wohnen"
	if k in SUPPLY: return "versorgung"
	if k in CRAFT: return "handwerk"
	return "schoenheit"

static func score(city) -> Dictionary:
	var cats={"wohnen":0.0,"versorgung":0.0,"handwerk":0.0,"schoenheit":0.0,"wunder":0.0}
	var counts={}
	var keys:Array=city.w.tiles.keys()
	keys.sort()
	for key in keys:
		var t:Dictionary=city.w.tiles[key]
		var k=str(t.get("build",""))
		if k=="" or not city.data.BUILD.has(k): continue
		var b:Dictionary=city.data.BUILD[k]
		var cat=category(city,k)
		if cat=="wunder":
			cats.wunder+=30.0*float(int(t.get("stage",1)))+(50.0 if int(t.get("stage",1))>=stages_total() else 0.0)
			continue
		counts[k]=int(counts.get(k,0))+1
		var base=float(1+int(b.era) if b.get("decor",false) else 3+2*int(b.era))
		if int(b.get("footprint",1))>1: base*=2.0
		var lvl=int(t.get("level",1))
		base*=1.0+.6*float(lvl-1)
		# die erste Ausfertigung zählt voll, jede weitere weniger – Vielfalt lohnt sich
		cats[cat]+=base/float(counts[k])
	var variety=counts.size()*4
	var residents=0
	if city.w.has("residents"): residents=city.w.residents.size()
	var total=int(round(cats.wohnen+cats.versorgung+cats.handwerk+cats.schoenheit+cats.wunder))+variety+residents*2
	var level=1
	while level<MAX_LEVEL and total>=threshold(level+1): level+=1
	return {"total":total,"cats":cats,"variety":counts.size(),"residents":residents,"level":level,
		"from":threshold(level),"to":threshold(mini(level+1,MAX_LEVEL)) if level<MAX_LEVEL else total}

static func level(city) -> int: return int(score(city).level)

static func era_requirement(era:int) -> int:
	return int(ERA_REQ[clampi(era,0,ERA_REQ.size()-1)])

# Neue Stufen seit dem letzten Aufruf (gemerkt in w.vlevel). Beim ersten Aufruf wird nur der Stand gemerkt.
static func new_levels(city) -> Array:
	if city.creative(): return []
	var now=level(city)
	if not city.w.has("vlevel"):
		city.w.vlevel=now
		return []
	var ups=[]
	for l in range(int(city.w.vlevel)+1,now+1): ups.append(l)
	if now>int(city.w.vlevel): city.w.vlevel=now
	return ups

static func level_reward(city,lv:int) -> String:
	var era=int(city.w.era)
	var gifts={"Holz":4+lv,"Stein":3+lv,"Früchte":4+lv}
	if era>=2: gifts["Metall"]=2+int(lv/3.0)
	if era>=4: gifts["Münzen"]=5*lv
	if lv%4==0: gifts["Wissen"]=2+int(lv/4.0)
	var parts=PackedStringArray()
	for r in gifts:
		city.add(r,int(gifts[r]))
		parts.append("+%d %s"%[int(gifts[r]),r])
	if lv%3==0:
		for res in city.w.residents.values(): res.mood=mini(100,int(res.mood)+15)
		parts.append("Dorffest: alle Bewohner freuen sich")
	city.record_event("Dorfstufe","Das Dorf erreicht Stufe %d."%lv)
	return ", ".join(parts)

static func level_title(lv:int) -> String:
	var names=["Lagerplatz","Weiler","Siedlung","Dorf","Großes Dorf","Marktflecken","Kleinstadt","Stadt","Großstadt","Metropole"]
	return names[clampi(int((lv-1)/4.0),0,names.size()-1)]

# ---------------------------------------------------------------- Epochen-Wunder
const STAGES := 5   # 1 = Fundament (wird gebaut), 2..5 = Bauabschnitte per Lieferung
static func stages_total() -> int: return STAGES

const WONDERS := {
	"wunder_ahnenfeuer":{"bonus":"Jeden Tag: Bewohner zufriedener (+5 Laune)","daily":{},"mood":5,
		"parts":[["Steinring setzen",{"Stein":8,"Holz":6}],["Ahnenpfähle schnitzen",{"Holz":12,"Früchte":6}],["Festplatz stampfen",{"Stein":10,"Früchte":10}],["Das große Feuer entzünden",{"Holz":16,"Früchte":10,"Stein":6}]]},
	"wunder_steinkreis":{"bonus":"Pflanzen wachsen dauerhaft schneller","daily":{},"growth":1,
		"parts":[["Steine heranrollen",{"Stein":16,"Holz":8}],["Die großen Tore aufrichten",{"Stein":20,"Holz":10}],["Den Kreis schließen",{"Stein":16,"Früchte":12}],["Sonnwendfest",{"Stein":24,"Holz":10,"Mahlzeiten":6}]]},
	"wunder_sternwarte":{"bonus":"Jeden Tag: +2 Wissen","daily":{"Wissen":2},
		"parts":[["Kreisgraben ausheben",{"Holz":14,"Stein":10}],["Palisade setzen",{"Holz":18,"Metall":4}],["Turm errichten",{"Holz":14,"Stein":10,"Metall":6}],["Himmelsscheibe gießen",{"Metall":12,"Früchte":12,"Holz":10}]]},
	"wunder_fuerstenburg":{"bonus":"Jeden Tag: +3 Holz und +3 Stein","daily":{"Holz":3,"Stein":3},
		"parts":[["Wall aufschütten",{"Holz":20,"Stein":10}],["Palisaden schlagen",{"Holz":26,"Metall":4}],["Fürstenhalle bauen",{"Holz":18,"Stein":14,"Metall":8}],["Torhaus und Banner",{"Metall":12,"Mahlzeiten":10,"Holz":14}]]},
	"wunder_amphitheater":{"bonus":"Ruhm wächst um die Hälfte schneller","daily":{},"fame":.5,
		"parts":[["Ränge mauern",{"Stein":26,"Holz":8}],["Arkaden setzen",{"Stein":24,"Münzen":20}],["Arena bereiten",{"Holz":14,"Wissen":6,"Stein":16}],["Eröffnungsspiele",{"Stein":30,"Münzen":30,"Mahlzeiten":12}]]},
	"wunder_kathedrale":{"bonus":"Alle Bauzeiten ein Viertel kürzer","daily":{},"build":.25,
		"parts":[["Langhaus mauern",{"Stein":30,"Holz":12}],["Gewölbe schließen",{"Stein":24,"Metall":12}],["Türme und Fensterrose",{"Wissen":10,"Münzen":30,"Stein":16}],["Glocken gießen",{"Stein":36,"Metall":14,"Waren":6}]]},
	"wunder_bahnhof":{"bonus":"Jeden Tag: +6 Münzen und +2 Waren","daily":{"Münzen":6,"Waren":2},
		"parts":[["Bahnhofshalle",{"Metall":18,"Holz":16}],["Glasdach",{"Werkzeuge":8,"Stein":20}],["Uhrturm",{"Kohle":12,"Metall":14}],["Die erste Lok",{"Waren":10,"Münzen":50,"Metall":16}]]},
	"wunder_fernsehturm":{"bonus":"Jeden Tag: +4 Wissen und +4 Münzen","daily":{"Wissen":4,"Münzen":4},
		"parts":[["Schaft betonieren",{"Metall":24,"Stein":24}],["Turmkugel montieren",{"Werkzeuge":12,"Wissen":10}],["Aussichtsetage",{"Waren":14,"Münzen":60}],["Antenne und erste Sendung",{"Metall":30,"Wissen":16,"Münzen":80}]]},
	"wunder_raumhafen":{"bonus":"Jeden Tag: +5 Holz, Stein, Metall und Wissen","daily":{"Holz":5,"Stein":5,"Metall":5,"Wissen":5},
		"parts":[["Startrampe",{"Metall":36,"Werkzeuge":12}],["Wohnkuppeln",{"Wissen":20,"Waren":16}],["Startturm",{"Metall":40,"Werkzeuge":16}],["Countdown!",{"Münzen":120,"Wissen":24,"Waren":20}]]},
}

static func is_wonder(city,k:String) -> bool: return bool(city.data.BUILD.get(k,{}).get("wonder",false))
static func wonder_stage(city,p:Vector2i) -> int: return int(city.tile(p).get("stage",1))
static func wonder_done(city,p:Vector2i) -> bool: return wonder_stage(city,p)>=STAGES
static func wonder_next(city,p:Vector2i) -> Array:
	var k=city.building(p)
	var st=wonder_stage(city,p)
	if not WONDERS.has(k) or st>=STAGES: return []
	return WONDERS[k].parts[st-1]
static func wonder_built(city,k:String) -> bool:
	for t in city.w.tiles.values():
		if str(t.get("build",""))==k: return true
	for s in city.w.get("construction",{}).values():
		if str(s.get("kind",""))==k: return true
	return false
static func wonder_reveal(city,p:Vector2i) -> float:
	# sichtbarer Anteil des Bildes: das Fundament zeigt schon ein Viertel, dann wächst es mit
	return clampf(.25+.75*float(wonder_stage(city,p)-1)/float(STAGES-1),0.0,1.0)

static func wonder_deliver(city,p:Vector2i) -> Dictionary:
	var k=city.building(p)
	var part=wonder_next(city,p)
	if part.is_empty(): return city.result(false,"Dieses Wunder ist bereits vollendet.")
	if not city.pay(part[1]): return city.result(false,"Für „%s“ fehlen noch Rohstoffe: %s"%[part[0],city.cost_text(part[1])])
	var t:Dictionary=city.tile(p)
	t.stage=wonder_stage(city,p)+1
	var name=str(city.data.BUILD[k].name)
	if int(t.stage)>=STAGES:
		for res in city.w.residents.values(): res.mood=mini(100,int(res.mood)+30)
		city.record_event("Wunder",name+" ist vollendet! "+str(WONDERS[k].bonus)+".")
		city.award("wunder_"+k.trim_prefix("wunder_"))
		return city.result(true,name+" ist vollendet! Dauerhaft: "+str(WONDERS[k].bonus)+".","levelup")
	city.record_event("Wunder",name+": „"+str(part[0])+"“ geschafft.")
	return city.result(true,"„%s“ geschafft! %s – Bauabschnitt %d von %d."%[part[0],name,int(t.stage),STAGES],"build")

static func completed_wonders(city) -> Array:
	var out=[]
	for t in city.w.tiles.values():
		var k=str(t.get("build",""))
		if WONDERS.has(k) and int(t.get("stage",1))>=STAGES: out.append(k)
	return out

static func fame_factor(city) -> float:
	var f=1.0
	for k in completed_wonders(city): f+=float(WONDERS[k].get("fame",0.0))
	return f
static func growth_bonus(city) -> int:
	var g=0
	for k in completed_wonders(city): g+=int(WONDERS[k].get("growth",0))
	return g
static func build_factor(city) -> float:
	var f=1.0
	for k in completed_wonders(city): f-=float(WONDERS[k].get("build",0.0))
	return maxf(.4,f)

# Täglicher Ertrag aller vollendeten Wunder (einmal pro Spieltag aufrufen)
static func wonder_day(city,times:int=1) -> Dictionary:
	var gain={}
	for k in completed_wonders(city):
		var d:Dictionary=WONDERS[k].daily
		for r in d: gain[r]=int(gain.get(r,0))+int(d[r])*times
		if int(WONDERS[k].get("mood",0))>0:
			for res in city.w.residents.values(): res.mood=mini(100,int(res.mood)+int(WONDERS[k].mood))
	for r in gain: city.add(r,int(gain[r]))
	return gain

# ---------------------------------------------------------------- Rückkehr-Bericht
const AWAY_MIN := 600          # ab 10 Minuten Pause
const AWAY_CAP_HOURS := 8.0
const JOB_RES := {"holz":"Holz","stein":"Steine","sammeln":"Früchte","ernte":"Früchte","fisch":"Fische","jagd":"Fleisch","wasser":"Wasser","bergbau":"Stein"}

static func mark_seen(city) -> void:
	city.w.last_seen=int(Time.get_unix_time_from_system())

# Wendet an, was das Dorf in der Abwesenheit geschafft hat, und gibt Zeilen für den Bericht zurück.
static func away_report(city,now:int=-1) -> Dictionary:
	if city.creative() or not city.w.has("last_seen"): return {}
	if now<0: now=int(Time.get_unix_time_from_system())
	var away=now-int(city.w.last_seen)
	city.w.last_seen=now
	if away<AWAY_MIN: return {}
	var hours=minf(float(away)/3600.0,AWAY_CAP_HOURS)
	var lines=PackedStringArray()
	var gains={}
	var add_gain=func(r:String,n:int):
		if n<=0: return
		city.add(r,n)
		gains[r]=int(gains.get(r,0))+n
	# Bewohner bei der Arbeit
	var workers=0
	for id in city.w.residents:
		var res:Dictionary=city.w.residents[id]
		var job=str(res.get("job",""))
		var r=str(JOB_RES.get(job,""))
		if r=="Steine": r="Stein"
		if r=="" or not city.data.RES.has(r): continue
		workers+=1
		add_gain.call(r,mini(24,int(round(hours*3.0))+1))
	if workers>0: lines.append("%d Bewohner haben fleißig gearbeitet."%workers)
	# Tiere
	var tame=0
	for k in city.w.animals:
		var a:Dictionary=city.w.animals[k]
		if int(a.get("trust",0))<3: continue
		var r=str(city.data.ANIMALS[a.type].get("resource",""))
		if r=="" or not city.data.RES.has(r): continue
		tame+=1
		add_gain.call(r,mini(24,int(a.get("skill",1))*maxi(1,int(hours*3.0))))
	if tame>0: lines.append("%d Tiere haben gesammelt."%tame)
	# Pflanzen und Gärten reifen
	var ripe=0
	for k in city.w.plants:
		var pl:Dictionary=city.w.plants[k]
		if int(pl.growth)<100: pl.growth=100;ripe+=1
	if ripe>0: lines.append("%d Pflanzen sind reif zur Ernte."%ripe)
	var gardens=0
	for t in city.w.tiles.values():
		if str(t.get("build",""))=="garten" and int(t.get("garden_ready",0))>int(city.w.tick): t.garden_ready=int(city.w.tick);gardens+=1
	if gardens>0: lines.append("%d Gärten können geerntet werden."%gardens)
	# Laufende Werkstätten füllen ihr Lager
	var batches=0
	for t in city.w.tiles.values():
		if not t.has("facility") or not t.facility.get("active",false): continue
		var d:Dictionary=city.facility_spec(t)
		var n=mini(int(hours*4.0)+1,12)
		for i in range(n):
			if int(t.facility.stock)+int(d.amount)>int(d.capacity) or not city.pay(d.input): break
			t.facility.stock=int(t.facility.stock)+int(d.amount)
			batches+=1
	if batches>0: lines.append("Werkstätten haben %d Ladungen produziert – im Lager abholen."%batches)
	# Wunder liefern pro Stunde einen Tagesertrag
	var wd=wonder_day(city,maxi(1,int(hours)))
	for r in wd: gains[r]=int(gains.get(r,0))+int(wd[r])
	if not wd.is_empty(): lines.append("Deine Wunder haben Erträge gebracht.")
	var parts=PackedStringArray()
	for r in gains: parts.append("+%d %s"%[int(gains[r]),r])
	var h=int(away/3600)
	var m=int((away%3600)/60)
	var span=("%d Std. %d Min."%[h,m]) if h>0 else ("%d Minuten"%m)
	if h>=24: span="%d Tage"%int(h/24)
	return {"span":span,"capped":float(away)/3600.0>AWAY_CAP_HOURS,"lines":lines,"gain":", ".join(parts)}
