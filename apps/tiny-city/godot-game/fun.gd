extends RefCounted
# Spannung und Belohnungen: Dorf-Ruhm mit Stufen, Glücksfunde, Tagesbonus und Ereignisse mit Entscheidungen.
# Alles arbeitet auf dem Spielstand (city.w) und liefert Ergebnisse im Format von city.result().

# ---------------------------------------------------------------- Dorf-Ruhm
static func fame_need(level: int) -> int:
	return 20+level*15  # Punkte bis zur nächsten Stufe

static func fame_info(city) -> Dictionary:
	if not city.w.has("fame"): city.w.fame={"level":1,"xp":0}
	return city.w.fame

# Gibt eine Liste neuer Stufen zurück (meist leer).
static func add_fame(city, n: int) -> Array:
	if city.creative() or n<=0: return []
	var f=fame_info(city)
	f.xp=int(f.xp)+n
	var ups:=[]
	while int(f.xp)>=fame_need(int(f.level)):
		f.xp=int(f.xp)-fame_need(int(f.level))
		f.level=int(f.level)+1
		ups.append(int(f.level))
	return ups

static func level_reward(city, level: int) -> String:
	var parts:=PackedStringArray()
	var gifts:={"Holz":3+level,"Stein":2+level,"Früchte":3+level}
	if int(city.w.era)>=2: gifts["Metall"]=1+int(level/3.0)
	if level%5==0: gifts["Wissen"]=2
	for r in gifts:
		city.add(r,int(gifts[r]))
		parts.append("+%d %s"%[int(gifts[r]),r])
	for res in city.w.residents.values(): res.mood=mini(100,int(res.mood)+10)
	city.record_event("Ruhm","Das Dorf erreicht Ruhm-Stufe %d."%level)
	return ", ".join(parts)

# ---------------------------------------------------------------- Glücksfunde beim Sammeln
const FINDS := [
	{"text":"Feuerstein gefunden!","res":{"Stein":2,"Feuerstein":1},"era":0},
	{"text":"Eine Honigwabe im Baum!","res":{"Früchte":3,"Honig":1},"era":0},
	{"text":"Ein verlassenes Vogelnest voller Beeren!","res":{"Früchte":3},"era":0},
	{"text":"Bernstein glänzt im Boden!","res":{"Fundstücke":1,"Wissen":1},"era":0},
	{"text":"Ein besonders gerader Ast – perfekt für Werkzeug!","res":{"Holz":3},"era":0},
	{"text":"Pilze am Wegesrand!","res":{"Früchte":2,"Kräuter":1},"era":0},
	{"text":"Ein Kupferkorn im Geröll!","res":{"Kupfererz":2},"era":2},
	{"text":"Eine alte Münze im Boden!","res":{"Münzen":5},"era":4},
]

static func lucky_find(city, chance: float=0.09) -> Dictionary:
	if city.creative() or randf()>chance: return {}
	var pool:=FINDS.filter(func(f):return int(city.w.era)>=int(f.era))
	var f:Dictionary=pool[randi()%pool.size()]
	var parts:=PackedStringArray()
	for r in f.res:
		city.add(r,int(f.res[r]))
		parts.append("+%d %s"%[int(f.res[r]),r])
	return {"text":f.text,"gain":", ".join(parts)}

# ---------------------------------------------------------------- Tagesbonus (echtes Datum)
static func daily_bonus(city) -> Dictionary:
	if city.creative(): return {}
	var today:String=Time.get_date_string_from_system()
	var last:String=str(city.w.get("daily_last",""))
	if last==today: return {}
	var streak:=1
	if last!="":
		var diff:=int((Time.get_unix_time_from_datetime_string(today)-Time.get_unix_time_from_datetime_string(last))/86400.0)
		streak=int(city.w.get("daily_streak",0))+1 if diff==1 else 1
	city.w.daily_last=today
	city.w.daily_streak=streak
	var m:=mini(streak,7)
	var gifts:={"Holz":2+m,"Stein":1+m,"Früchte":2+m}
	if m>=5: gifts["Mahlzeiten"]=2
	var parts:=PackedStringArray()
	for r in gifts:
		city.add(r,int(gifts[r]))
		parts.append("+%d %s"%[int(gifts[r]),r])
	return {"streak":streak,"gain":", ".join(parts)}

# ---------------------------------------------------------------- Ereignisse mit Entscheidungen
# Jede Wahl: [Beschriftung, Kosten, Ergebnis-ID]. Die Ergebnisse stehen in resolve().
static func pick_event(city) -> Dictionary:
	var night:bool=city.night_amount()>.5
	var has_animals:bool=not city.w.animals.is_empty()
	var list:=[]
	if night: list+= ["woelfe","sternschnuppe"]
	else: list+= ["beeren","bienen","wanderer"]
	list+= ["unwetter","krank"]
	if int(city.w.era)>=1: list.append("haendler")
	if not night:
		list.append("fels")
		if int(city.w.people)>=3: list.append("heilerin")
		if city.season_index()==2: list+=["erntedank","erntedank"]
		if city.season_index()==0: list.append("hochwasser")
	if has_animals and night: list.append("woelfe")
	var id:String=list[randi()%list.size()]
	return event_def(city,id)

static func event_def(city, id: String) -> Dictionary:
	match id:
		"woelfe": return {"id":id,"sound":"wolf","title":"Wölfe in der Nacht!",
			"text":"Ein Rudel Wölfe schleicht ums Dorf. Ohne Schutz plündern sie die Vorräte oder holen sich ein Tier.",
			"choices":[["Fackeln entzünden · 2 Holz",{"Holz":2},"woelfe_fackel"],["Laut trommeln und rufen",{},"woelfe_laerm"],["Nichts tun",{},"woelfe_nichts"]]}
		"unwetter": return {"id":id,"sound":"thunder","title":"Ein Unwetter zieht auf!",
			"text":"Schwarze Wolken, der Wind frischt auf. Ungesicherte Dächer und Vorräte könnten Schaden nehmen.",
			"choices":[["Dächer sichern · 3 Holz",{"Holz":3},"sturm_sichern"],["Vorräte ins Trockene bringen",{},"sturm_vorrat"],["Abwarten",{},"sturm_nichts"]]}
		"wanderer": return {"id":id,"sound":"event","title":"Ein Wanderer bittet um Essen",
			"text":"Ein müder Wanderer steht am Feuer. Er hat viel gesehen und erzählt gern davon – wenn er satt wird.",
			"choices":[["Ihm 2 Früchte geben",{"Früchte":2},"wanderer_geben"],["Weiterschicken",{},"wanderer_nein"]]}
		"beeren": return {"id":id,"sound":"success","title":"Reiche Beerenstellen entdeckt!",
			"text":"Hinter dem Wald hängen die Sträucher voller reifer Beeren. Wie viele gehen sammeln?",
			"choices":[["Alle helfen mit",{},"beeren_alle"],["Nur kurz hinschauen",{},"beeren_kurz"]]}
		"bienen": return {"id":id,"sound":"event","title":"Ein wilder Bienenschwarm",
			"text":"In einem hohlen Baum summt es. Wo Bienen sind, ist Honig – aber Bienen stechen.",
			"choices":[["Honig holen (riskant)",{},"bienen_honig"],["Mit Rauch vorsichtig · 1 Holz",{"Holz":1},"bienen_rauch"],["In Ruhe lassen",{},"bienen_nein"]]}
		"krank": return {"id":id,"sound":"alarm","title":"Fieber im Dorf",
			"text":"Ein Bewohner fühlt sich schwach und hat Fieber. Kräuter und Ruhe könnten helfen.",
			"choices":[["Kräutertee kochen · 2 Früchte",{"Früchte":2},"krank_tee"],["Einfach ausruhen lassen",{},"krank_ruhe"]]}
		"haendler": return {"id":id,"sound":"coin","title":"Ein fremder Händler",
			"text":"Ein Händler mit schwer beladenem Karren bietet seltene Waren gegen Früchte.",
			"choices":[["4 Früchte gegen 3 Stein + 2 Holz",{"Früchte":4},"handel_rohstoffe"],["5 Früchte gegen 1 Werkzeug + 1 Wissen",{"Früchte":5},"handel_wissen"],["Kein Interesse",{},"handel_nein"]]}
		"sternschnuppe": return {"id":id,"sound":"reward","title":"Eine Sternschnuppe!",
			"text":"Ein heller Streif zieht über den Nachthimmel. Das ganze Dorf hält den Atem an. Was wünscht ihr euch?",
			"choices":[["Eine gute Ernte",{},"stern_ernte"],["Gesundheit für alle",{},"stern_gesund"],["Mut und Ruhm",{},"stern_ruhm"]]}
		"fels": return {"id":id,"sound":"event","title":"Glänzender Fels",
			"text":"Beim Holzholen ist ein Fels mit glitzernden Adern aufgefallen. Graben kostet Zeit und Holz für Stützen.",
			"choices":[["Graben · 2 Holz",{"Holz":2},"fels_graben"],["Nur oben abklopfen",{},"fels_klopfen"],["Liegen lassen",{},"fels_nein"]]}
		"heilerin": return {"id":id,"sound":"event","title":"Eine weise Heilerin",
			"text":"Eine Heilkundige möchte eine Weile bleiben und den Kindern Kräuter und Zahlen beibringen.",
			"choices":[["Aufnehmen · 3 Früchte",{"Früchte":3},"heilerin_ja"],["Danke, nein",{},"heilerin_nein"]]}
		"erntedank": return {"id":id,"sound":"reward","title":"Erntedank!",
			"text":"Die Ernte ist eingebracht. Alle wünschen sich ein Fest mit Musik am Feuer – aber der Winter kommt.",
			"choices":[["Großes Fest · 6 Früchte",{"Früchte":6},"fest_gross"],["Kleines Fest · 2 Früchte",{"Früchte":2},"fest_klein"],["Alles für den Winter einlagern",{},"fest_nein"]]}
		"hochwasser": return {"id":id,"sound":"alarm","title":"Schneeschmelze – der Fluss steigt!",
			"text":"Das Wasser steht schon an der Uferkante. Ein Damm aus Holz und Stein könnte die Gärten schützen.",
			"choices":[["Damm bauen · 3 Holz + 2 Stein",{"Holz":3,"Stein":2},"flut_damm"],["Vorräte hochtragen",{},"flut_tragen"],["Abwarten",{},"flut_nichts"]]}
	return {}

static func mood_all(city, d: int) -> void:
	for r in city.w.residents.values(): r.mood=clampi(int(r.mood)+d,0,100)

static func take(city, r: String, n: int) -> int:
	var have:=int(city.w.res.get(r,0))
	var t:=mini(have,n)
	city.add(r,-t)
	return t

# Ergebnis einer Wahl: {ok, message, sound, fame}
static func resolve(city, outcome: String, cost: Dictionary) -> Dictionary:
	if not cost.is_empty() and not city.pay(cost):
		return {"ok":false,"message":"Dafür fehlt: "+city.cost_text(cost),"sound":"fail","fame":0}
	var luck:=randf()
	var R=func(ok:bool,msg:String,snd:String,fame:int)->Dictionary: return {"ok":ok,"message":msg,"sound":snd,"fame":fame}
	match outcome:
		"woelfe_fackel": mood_all(city,5); return R.call(true,"Die Fackeln lodern – die Wölfe ziehen heulend ab. Alle sind stolz auf dich!","success",8)
		"woelfe_laerm":
			if luck<.6: mood_all(city,3); return R.call(true,"Der Lärm schreckt die Wölfe ab. Glück gehabt!","success",5)
			return R.call(false,"Die Wölfe lassen sich nicht beeindrucken und erbeuten %d Früchte."%take(city,"Früchte",3),"fail",1)
		"woelfe_nichts":
			if luck<.35: return R.call(true,"Die Wölfe ziehen weiter. Diesmal ist nichts passiert.","click",0)
			if not city.w.animals.is_empty() and luck<.7:
				var k:String=city.w.animals.keys()[randi()%city.w.animals.size()]
				var name_v:String=city.data.ANIMALS[city.w.animals[k].type].name
				city.w.animals.erase(k); mood_all(city,-12)
				return R.call(false,"Die Wölfe haben ein Tier geholt: %s. Ein Zaun hätte geschützt."%name_v,"fail",0)
			mood_all(city,-6)
			return R.call(false,"Die Wölfe plündern die Vorräte: −%d Früchte."%take(city,"Früchte",4),"fail",0)
		"sturm_sichern": return R.call(true,"Der Sturm tobt, aber alles hält. Gut vorbereitet!","success",7)
		"sturm_vorrat":
			if luck<.55: take(city,"Holz",1); return R.call(true,"Die Vorräte sind trocken geblieben. Nur ein paar Äste fliegen davon (−1 Holz).","success",4)
			mood_all(city,-6); return R.call(false,"Ein Dach reißt auf: −%d Holz, alle frieren."%take(city,"Holz",3),"fail",1)
		"sturm_nichts":
			if luck<.35: return R.call(true,"Der Sturm zieht knapp vorbei. Puh!","click",1)
			mood_all(city,-10)
			return R.call(false,"Der Sturm richtet Schaden an: −%d Holz und −%d Früchte."%[take(city,"Holz",3),take(city,"Früchte",2)],"fail",0)
		"wanderer_geben":
			if luck<.5: city.add("Wissen",3); return R.call(true,"Der Wanderer erzählt von fernen Ländern: +3 Wissen.","reward",6)
			city.add("Früchte",6); return R.call(true,"Zum Dank zeigt er euch einen geheimen Obsthain: +6 Früchte.","reward",6)
		"wanderer_nein": mood_all(city,-4); return R.call(true,"Der Wanderer zieht traurig weiter.","click",0)
		"beeren_alle":
			city.add("Früchte",8)
			for r in city.w.residents.values(): r.energy=maxi(0,int(r.energy)-15)
			return R.call(true,"Körbe voller Beeren: +8 Früchte. Alle sind etwas müde.","harvest",5)
		"beeren_kurz": city.add("Früchte",3); return R.call(true,"Ein paar Hände voll: +3 Früchte.","harvest",2)
		"bienen_honig":
			if luck<.6: city.add("Früchte",4); city.add("Honig",2); mood_all(city,6); return R.call(true,"Süßer Honig für alle! +2 Honig, +4 Früchte.","reward",6)
			mood_all(city,-10); return R.call(false,"Autsch! Die Bienen stechen. Alle laufen davon.","fail",1)
		"bienen_rauch": city.add("Honig",2); city.add("Früchte",2); return R.call(true,"Der Rauch beruhigt die Bienen: +2 Honig, +2 Früchte.","reward",5)
		"bienen_nein": return R.call(true,"Die Bienen summen weiter. Vielleicht ein andermal.","click",0)
		"krank_tee": mood_all(city,8); return R.call(true,"Der warme Tee hilft – das Fieber sinkt. Alle sind erleichtert.","success",6)
		"krank_ruhe":
			if luck<.5: return R.call(true,"Nach einem langen Schlaf geht es wieder besser.","click",2)
			mood_all(city,-12)
			for r in city.w.residents.values(): r.energy=maxi(0,int(r.energy)-25)
			return R.call(false,"Das Fieber breitet sich aus. Alle sind schlapp und gedrückt.","fail",0)
		"handel_rohstoffe": city.add("Stein",3); city.add("Holz",2); return R.call(true,"Guter Tausch: +3 Stein, +2 Holz.","coin",4)
		"handel_wissen": city.add("Werkzeuge",1); city.add("Wissen",1); return R.call(true,"Seltene Ware: +1 Werkzeug, +1 Wissen.","coin",5)
		"handel_nein": return R.call(true,"Der Händler zieht weiter ins nächste Dorf.","click",0)
		"stern_ernte":
			for k in city.w.plants: city.w.plants[k].growth=mini(100,int(city.w.plants[k].growth)+35)
			return R.call(true,"Am Morgen sind alle Pflanzen ein großes Stück gewachsen!","reward",6)
		"stern_gesund":
			for r in city.w.residents.values(): r.energy=100; r.mood=mini(100,int(r.mood)+15)
			return R.call(true,"Alle wachen erholt und fröhlich auf.","reward",6)
		"stern_ruhm": return R.call(true,"Das Dorf fühlt sich mutig und stark. Viel Ruhm!","reward",15)
		"fels_graben":
			city.add("Stein",5); city.add("Feuerstein",2)
			if luck<.25: city.add("Kupfererz",2); return R.call(true,"Stein, Feuerstein – und sogar Kupfererz! +5 Stein, +2 Feuerstein, +2 Kupfererz.","reward",8)
			return R.call(true,"Gute Ausbeute: +5 Stein, +2 Feuerstein.","mine",5)
		"fels_klopfen": city.add("Stein",2); return R.call(true,"Ein paar lose Brocken: +2 Stein.","mine",1)
		"fels_nein": return R.call(true,"Der Fels bleibt, wo er ist.","click",0)
		"heilerin_ja":
			city.add("Wissen",3); city.add("Kräuter",2); mood_all(city,6)
			return R.call(true,"Die Kinder lernen Heilkräuter kennen: +3 Wissen, +2 Kräuter. Alle fühlen sich wohler.","reward",7)
		"heilerin_nein": mood_all(city,-2); return R.call(true,"Die Heilerin zieht freundlich weiter.","click",0)
		"fest_gross": mood_all(city,18); return R.call(true,"Ein Fest, von dem man noch lange erzählt! Alle sind bester Laune.","reward",12)
		"fest_klein": mood_all(city,7); return R.call(true,"Ein gemütlicher Abend am Feuer.","success",4)
		"fest_nein": city.add("Wintervorräte",3); mood_all(city,-6); return R.call(true,"Vernünftig: +3 Wintervorräte. Ein bisschen traurig sind trotzdem alle.","click",2)
		"flut_damm": mood_all(city,5); return R.call(true,"Der Damm hält – das Wasser fließt brav vorbei.","success",8)
		"flut_tragen":
			if luck<.6: return R.call(true,"Alles ist im Trockenen. Nur die Füße sind nass.","success",4)
			for k in city.w.plants: city.w.plants[k].growth=maxi(0,int(city.w.plants[k].growth)-20)
			return R.call(false,"Die Vorräte sind gerettet, aber die Beete stehen unter Wasser.","fail",2)
		"flut_nichts":
			if luck<.3: return R.call(true,"Das Wasser sinkt rechtzeitig. Glück gehabt!","click",1)
			for k in city.w.plants: city.w.plants[k].growth=maxi(0,int(city.w.plants[k].growth)-35)
			mood_all(city,-8)
			return R.call(false,"Hochwasser! Die Gärten sind verschlammt: −%d Früchte."%take(city,"Früchte",3),"fail",0)
	return R.call(false,"Nichts geschieht.","click",0)

# Prüft, ob ein neues Ereignis fällig ist (etwa alle 6–10 Spieltage, nicht in den ersten Tagen).
static func event_due(city) -> bool:
	if city.creative() or not city.w.get("events_on",true): return false
	if int(city.w.day)<3: return false
	if not city.w.has("next_event_tick"): city.w.next_event_tick=int(city.w.tick)+60
	return int(city.w.tick)>=int(city.w.next_event_tick)

static func schedule_next(city) -> void:
	city.w.next_event_tick=int(city.w.tick)+70+randi()%50  # etwa alle 1–2 Minuten Spielzeit
