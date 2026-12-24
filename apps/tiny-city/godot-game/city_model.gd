class_name CityModel
extends RefCounted
## Original Tiny City rules ported to native GDScript; all coordinates are unbounded.
const CATALOG_FILE = "res://catalog.json"
const PROG = preload("res://progress.gd")
var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(CATALOG_FILE))
var w: Dictionary = {}
# Ausgabe: "midnox" (alles frei) oder "amazon" (Stein- und Jungsteinzeit gratis, Rest per Vollversion)
var edition: String = "midnox"
var beta := false
var entitled := false
const FREE_ERAS := 2
const HOUSING := {"huette":3,"haus":5,"hoehle":4,"langhaus":14,"gasthaus":20,"gemeinschaftshaus":36,"arkologie":70}
const CHILD_GROW_DAYS := 10
const PREGNANCY_DAYS := 3
const ANIMAL_GRACE_DAYS := 8
const OLD_ANIMAL_GRACE_DAYS := 12
const ESCAPE_WARNING_TICKS := 5
const FENCE_COST := {"Holz":4}
const ROD_COST := {"Holz":2,"Stein":1}
const WILD_NAMES := {"wolf":"Wolf","wildschwein":"Wildschwein","fuchs":"Fuchs","eule":"Eule","fledermaus":"Fledermaus","dachs":"Dachs","igel":"Igel","hirsch":"Hirsch","auerochse":"Auerochse","mammut":"Mammut"}
const NIGHT_WILD := ["eule","fledermaus","dachs","igel"]
const GAME_MEAT := {"wildschwein":5,"hirsch":8,"auerochse":14,"mammut":24}
const GAME_POWER := {"wildschwein":1,"hirsch":1,"auerochse":1,"mammut":1}
const WEAPONS := [
	{"name":"Steinzeitspeer","era":0,"power":1,"cost":{"Holz":2,"Stein":1}},
	{"name":"Jagdbogen","era":1,"power":2,"cost":{"Holz":4,"Wolle":1}},
	{"name":"Bronze-Jagdwaffe","era":2,"power":3,"cost":{"Holz":2,"Metall":2}},
	{"name":"Eisen-Jagdwaffe","era":3,"power":4,"cost":{"Metall":3,"Holz":1}},
	{"name":"Verstärkter Jagdbogen","era":4,"power":5,"cost":{"Holz":5,"Werkzeuge":2}},
	{"name":"Jagdarmbrust","era":5,"power":6,"cost":{"Holz":5,"Metall":4}},
	{"name":"Jagdgewehr","era":6,"power":7,"cost":{"Metall":6,"Werkzeuge":3}},
	{"name":"Modernes Jagdgewehr","era":7,"power":8,"cost":{"Metall":7,"Wissen":3}},
	{"name":"Zukunfts-Jagdgerät","era":8,"power":9,"cost":{"Metall":8,"Wissen":6}}]

const DIRECTIONS := [Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]

func init_outdoors() -> void:
	for k in data.RES:
		if not w.res.has(k): w.res[k]=0
	if not w.has("rod"): w.rod=false
	if not w.has("fishing"): w.fishing={}
	if not w.has("wildlife_enabled"): w.wildlife_enabled=true
	if not w.has("wildlife"): w.wildlife={}
	if not w.has("wildlife_next"): w.wildlife_next=int(w.tick)+24
	if not w.has("sky_clock"): w.sky_clock=0
	if not w.has("light_mode"): w.light_mode="auto"
	if not w.has("last_rest_day"): w.last_rest_day=-1
	if not w.has("construction"): w.construction={}
	if not w.has("footprints"): w.footprints={}
	if not w.has("weapons"): w.weapons=[]
	if not w.has("hunt_weapon"): w.hunt_weapon=-1
	if not w.has("hunger_enabled"): w.hunger_enabled=not creative()
	if not w.has("food_next"): w.food_next=int(w.day)+6
	if not w.has("auto_love"): w.auto_love=true
	if not w.has("last_night"): w.last_night=false
	if not w.has("wildlife_next"): w.wildlife_next=int(w.tick)+12

	init_farming()
	init_mining()

func fishing_bank(p: Vector2i) -> Variant:
	if ground(p)!="water": return p if ground(p) in ["grass","wild"] and building(p)=="" and not w.plants.has(key(p)) and not w.fences.has(key(p)) else null
	for d in DIRECTIONS:
		var q: Vector2i=p+d
		if ground(q) in ["grass","wild"] and building(q)=="" and not w.plants.has(key(q)) and not w.fences.has(key(q)): return q
	return null

func fishing_water(p: Vector2i) -> Variant:
	if ground(p)=="water" and fishing_bank(p)!=null and building(p)=="": return p
	if fishing_bank(p)==null: return null
	for d in DIRECTIONS:
		var q: Vector2i=p+d
		if ground(q)=="water" and building(q)=="": return q
	return null

func craft_rod() -> Dictionary:
	if w.rod: return result(false,"Du hast bereits eine Angel.")
	if not creative() and not w.milestones.get("werkzeug",false): return result(false,"Entdecke zuerst Steinwerkzeug.")
	if not pay(ROD_COST): return result(false,"Für die Angel fehlen "+cost_text(ROD_COST)+".")
	w.rod=true
	award("angel")
	return result(true,"Deine Angel ist fertig!","build")

func cast_fishing(p: Vector2i) -> Dictionary:
	if not w.rod: return result(false,"Stelle zuerst eine Angel her.")
	if not w.fishing.is_empty(): return result(false,"Die Angel ist schon ausgeworfen.")
	var target: Variant=fishing_water(p)
	if target==null: return result(false,"Wähle eine freie Wasserstelle mit erreichbarem Ufer.")
	w.fishing={"water":key(target),"bank":key(fishing_bank(target)),"ready":int(w.tick)+3+int(rand_at(target,int(w.tick)+151)*4)}
	return result(true,"Die Angel ist im Wasser. Warte, bis ein Fisch anbeißt!","splash")

func fishing_ready() -> bool:
	return not w.fishing.is_empty() and int(w.tick)>=int(w.fishing.ready)

func fishing_status() -> String:
	if not w.rod: return "Noch keine Angel. Kosten: "+cost_text(ROD_COST)+"."
	if w.fishing.is_empty(): return "Angel bereit · Wähle ein Ufer oder Wasserfeld."
	if fishing_ready(): return "Ein Fisch hat angebissen! Jetzt einholen."
	return "Die Pose treibt auf dem Wasser. Warte noch etwa %d s."%maxi(1,int(w.fishing.ready)-int(w.tick))

func reel_fishing() -> Dictionary:
	if w.fishing.is_empty(): return result(false,"Wirf zuerst die Angel aus.")
	if not fishing_ready(): return result(false,"Noch kein Biss – lass die Pose ruhig treiben.")
	var n=1+int(rand_at(pos(w.fishing.water),int(w.fishing.ready)+171)*3)
	w.fishing={}
	add("Fische",n)
	award("fisch")
	return result(true,"Petri Heil! +%d Fische gefangen."%n,"catch")

func cancel_fishing() -> Dictionary:
	if w.fishing.is_empty(): return result(false,"Die Angel ist schon eingeholt.")
	w.fishing={}
	return result(true,"Angel eingepackt.")

func scoop_water(p: Vector2i) -> Dictionary:
	if fishing_water(p)==null: return result(false,"Wähle eine Wasserstelle mit Ufer.")
	add("Wasser",2)
	return result(true,"+2 Wasser geschöpft.","splash")

func cook_fish(p: Vector2i) -> Dictionary:
	if building(p)!="lager": return result(false,"Wähle dein Lagerfeuer.")
	if not pay({"Fische":1}): return result(false,"Fange zuerst einen Fisch.")
	var n=1+building_level(p)
	add("Mahlzeiten",n)
	award("fischmahl")
	return result(true,"Fisch gebraten · +%d Mahlzeiten."%n,"fire")

func garden_ready(p: Vector2i) -> bool:
	return building(p)=="garten" and int(w.tick)>=int(tile(p).get("garden_ready",0))

func garden_water(p: Vector2i) -> Dictionary:
	if building(p)!="garten": return result(false,"Wähle ein Beet.")
	var t=tile(p)
	if garden_ready(p): return result(false,"Das Beet ist bereits erntereif.")
	if t.get("garden_watered",false): return result(false,"Das Beet ist schon gegossen.")
	if not pay({"Wasser":1}): return result(false,"Schöpfe zuerst Wasser am Fluss.")
	t.garden_watered=true
	t.garden_ready=maxi(int(w.tick)+1,int(t.garden_ready)-5)
	return result(true,"Beet gegossen · wächst schneller und bringt mehr Ernte.","splash")

func garden_harvest(p: Vector2i) -> Dictionary:
	if not garden_ready(p): return result(false,"Das Gemüse wächst noch.")
	var t=tile(p)
	var n=(5 if t.get("garden_watered",false) else 3)+2*(building_level(p)-1)
	add("Früchte",n)
	t.garden_ready=int(w.tick)+12-2*(building_level(p)-1)
	t.garden_watered=false
	award("garten_ernte")
	return result(true,"Gemüse geerntet · +%d Früchte."%n,"harvest")

func wild_pos() -> Vector2i:
	return pos(w.wildlife.get("pos","0,0"))

func wild_near(p: Vector2i) -> bool:
	return not w.wildlife.is_empty() and wild_pos().distance_to(p)<=7.0

func watch_wildlife(p: Vector2i) -> Dictionary:
	if not wild_near(p): return result(false,"Gerade ist kein Wildtier in der Nähe.")
	award("wildblick")
	if w.wildlife.kind in NIGHT_WILD: award("nachtwild")
	return result(true,WILD_NAMES[w.wildlife.kind]+" beobachtet. Halte ein wenig Abstand!","collect")

func scare_wildlife(p: Vector2i) -> Dictionary:
	if not wild_near(p): return result(false,"Gerade ist kein Wildtier in der Nähe.")
	if w.wildlife.retreat: return result(false,"Das Wildtier zieht sich schon zurück.")
	w.wildlife.retreat=true
	w.wildlife.end=int(w.tick)+6
	award("mutig")
	return result(true,"Du klatschst laut. "+WILD_NAMES[w.wildlife.kind]+" zieht sich zurück.","clap")

func wildlife_protected(p: Vector2i) -> bool:
	for k in w.animals:
		if dog_loyal(w.animals[k]) and animal_position(k).distance_to(p)<=4.0: return true
	for y in range(-3,4):
		for x in range(-3,4):
			if Vector2i(x,y).length()<=3.0 and building(p+Vector2i(x,y))=="lager": return true
	return false

func spawn_wildlife(center: Vector2i) -> bool:
	if not w.wildlife_enabled or not w.wildlife.is_empty(): return false
	var choices:Array[Vector2i]=[]
	for y in range(-5,6):
		for x in range(-5,6):
			var d=Vector2i(x,y)
			if d.length()<3.0 or d.length()>5.1: continue
			var q=center+d
			if walkable(q): choices.append(q)
	if choices.is_empty(): return false
	var tick_v=int(w.tick)
	var q=choices[int(rand_at(center,tick_v+407)*choices.size())%choices.size()]
	var kinds=["eule","fledermaus","dachs","igel"] if sky_label()=="Nacht" else ["wolf","wildschwein","fuchs","hirsch","auerochse"]
	if sky_label()!="Nacht" and int(w.era)==0: kinds.append("mammut")
	var kind:String=kinds[int(rand_at(center,tick_v+409)*kinds.size())%kinds.size()]
	w.wildlife={"kind":kind,"pos":key(q),"center":key(center),"born":tick_v,"end":tick_v+18,"retreat":false,"alerted":false}
	animal_news(WILD_NAMES[kind]+" ist in der Nähe! "+("Jagd möglich." if GAME_MEAT.has(kind) else "Beobachten oder verscheuchen."))
	return true

func wildlife_tick() -> bool:
	if not w.wildlife_enabled:
		if not w.wildlife.is_empty():
			w.wildlife={}
			return true
		return false
	var tick_v=int(w.tick)
	var is_night=sky_label()=="Nacht"
	if is_night!=bool(w.last_night):
		w.last_night=is_night
		w.wildlife_next=tick_v+1
	if not w.wildlife.is_empty() and ((w.wildlife.kind in NIGHT_WILD and not is_night) or (w.wildlife.kind not in NIGHT_WILD and is_night)):
		w.wildlife={}
		w.wildlife_next=tick_v+1
		return true
	if w.wildlife.is_empty():
		if tick_v<int(w.wildlife_next): return false
		w.wildlife_next=tick_v+(18 if sky_label()=="Nacht" else 28)+int(rand_at(Vector2i(int(w.cursor[0]),int(w.cursor[1])),tick_v+413)*15)
		return spawn_wildlife(Vector2i(int(w.cursor[0]),int(w.cursor[1])))
	var a:Dictionary=w.wildlife
	var here=wild_pos()
	var center=pos(a.center)
	if tick_v>=int(a.end):
		w.wildlife={}
		quiet_news("Das Wildtier ist wieder im Wald. Alle sind wohlauf.")
		return true
	if not a.retreat and tick_v-int(a.born)>=5 and not a.alerted:
		a.alerted=true
		if a.kind in ["wolf","fuchs"] and (wildlife_protected(here) or wildlife_protected(center)):
			a.retreat=true
			a.end=tick_v+5
			quiet_news("Lagerfeuer oder treuer Hund hält das Wildtier auf Abstand.")
		elif a.kind in NIGHT_WILD or a.kind in ["fuchs","hirsch","auerochse","mammut"]:
			quiet_news(WILD_NAMES[a.kind]+" streift friedlich umher.")
		else:
			animal_news(WILD_NAMES[a.kind]+(" grunzt und scharrt. " if a.kind=="wildschwein" else " knurrt kurz. ")+"Niemand wird verletzt!")
	if tick_v-int(a.born)>=12 and not a.retreat:
		a.retreat=true
	# Verscheuchte Tiere laufen sofort und jeden Takt davon
	if tick_v%2!=0 and not a.retreat: return false
	var choices:Array[Vector2i]=[]
	for d in DIRECTIONS:
		var q:Vector2i=here+d
		if walkable(q): choices.append(q)
	if choices.is_empty(): return false
	choices.sort_custom(func(a1,b1):return a1.distance_to(center)>b1.distance_to(center) if a.retreat else a1.distance_to(center)<b1.distance_to(center))
	var dst:Vector2i=choices[0]
	if not a.retreat and dst.distance_to(center)<1.2: return false
	a.pos=key(dst)
	return true


func animal_position(k: String) -> Vector2i:
	var a: Dictionary=w.animals.get(k,{})
	var q=pos(k)
	var coord=a.get("position",[q.x,q.y])
	return Vector2i(int(coord[0]),int(coord[1]))

func animal_key_at(p: Vector2i) -> String:
	var k=key(p)
	if w.animals.has(k): return k
	for a in w.animals:
		if animal_position(a)==p: return a
	return ""

func animal_at(p: Vector2i) -> Dictionary:
	return w.animals.get(animal_key_at(p),{})

func fence_location(p: Vector2i) -> Vector2i:
	var k=animal_key_at(p)
	return pos(k) if k!="" else p

func fence_at(p: Vector2i) -> bool:
	return w.fences.has(key(fence_location(p)))

func fenced(k: String) -> bool: return w.fences.has(k)

func dog_loyal(a: Dictionary) -> bool:
	return a.get("type","")=="hund" and int(a.get("trust",0))>=3

func reset_animal(a: Dictionary,p: Vector2i,grace: int=ANIMAL_GRACE_DAYS) -> void:
	a.position=[p.x,p.y]
	a.safe_until=int(w.day)+grace
	a.next_walk=int(w.tick)+2
	a.escape_at=-1

func animal_protected(k: String) -> bool:
	return not w.escape_enabled or fenced(k) or dog_loyal(w.animals[k])

func animal_status(p: Vector2i) -> String:
	var k=animal_key_at(p)
	if k=="": return ""
	var a: Dictionary=w.animals[k]
	if fenced(k): return "Im sicheren Gehege"
	if dog_loyal(a): return "Treuer Hund · bleibt ohne Zaun"
	if not w.escape_enabled: return "Entlaufen ausgeschaltet"
	if int(a.escape_at)>=0: return "Läuft weg! Jetzt Zaun bauen!"
	var days=maxi(0,int(a.safe_until)-int(w.day))
	return "Eingewöhnung: %d Tage · ungesichert"%days if days>0 else "Ungesichert · kann entlaufen!"

func build_fence(p: Vector2i) -> Dictionary:
	if occupied_plot(p): return result(false,"Dieses Feld gehört zu einem Bauwerk.")
	var home=fence_location(p)
	var k=key(home)
	if w.fences.has(k): return result(false,"Hier steht schon ein Gehege.")
	if ground(home) not in ["grass","wild"] or building(home)!="" or w.plants.has(k):
		return result(false,"Ein freies Landfeld für das Gehege wählen.")
	if not pay(FENCE_COST): return result(false,"4 Holz für einen Zaun nötig.")
	w.fences[k]=true
	if w.animals.has(k):
		var a: Dictionary=w.animals[k]
		a.position=[home.x,home.y]
		a.escape_at=-1
		a.next_walk=int(w.tick)+2
	award("gehege")
	return result(true,"Holzzaun gebaut. Tiere sind hier sicher.","build")

func remove_fence(p: Vector2i) -> Dictionary:
	var home=fence_location(p)
	if not w.fences.erase(key(home)): return result(false,"Hier steht kein Zaun.")
	if w.animals.has(key(home)):
		var a: Dictionary=w.animals[key(home)]
		a.safe_until=maxi(int(a.safe_until),int(w.day)+ANIMAL_GRACE_DAYS)
	return result(true,"Zaun entfernt. Tiere haben wieder Freilauf.","chop")

func walkable(p: Vector2i,own: String="") -> bool:
	var k=key(p)
	if occupied_plot(p) or ground(p) not in ["grass","wild"] or building(p)!="" or w.plants.has(k): return false
	if w.fences.has(k) and k!=own: return false
	var animal=animal_key_at(p)
	return animal=="" or animal==own

func animal_news(msg: String) -> void:
	w.news=msg
	w.news_id=int(w.news_id)+1
# Routine-Meldungen: überschreiben keine wichtige Warnung (z. B. Hunger) in der Hinweisleiste
func quiet_news(msg: String) -> void:
	if int(w.tick)<int(w.get("news_hold",-1)): return
	animal_news(msg)
func food_portions() -> int:
	var n=0
	for k in ["Mahlzeiten","Fische","Früchte","Gemüse","Hülsenfrüchte","Getreide","Honig","Wintervorräte"]: n+=int(w.res.get(k,0))
	for t in w.tiles.values():
		if t.has("facility") and data.FACILITIES.has(t.build) and data.FACILITIES[t.build].output in ["Mahlzeiten","Wintervorräte"]: n+=int(t.facility.stock)
	return n
func hungry_count() -> int:
	var n=0
	for id in w.residents:
		if int(w.residents[id].get("hunger",0))>0: n+=1
	return n

func begin_escape(k: String) -> void:
	var a: Dictionary=w.animals[k]
	if animal_protected(k) or int(a.escape_at)>=0: return
	a.escape_at=int(w.tick)+ESCAPE_WARNING_TICKS
	a.next_walk=int(w.tick)
	animal_news(data.ANIMALS[a.type].name+" will entlaufen! "+("Gehege bauen oder Hund trainieren." if a.type=="hund" else "Jetzt Gehege bauen!"))

func move_animals(day_changed: bool) -> bool:
	var changed=false
	for k in w.animals.keys():
		var a: Dictionary=w.animals[k]
		var home=pos(k)
		var here=animal_position(k)
		if animal_protected(k) and int(a.escape_at)>=0:
			a.escape_at=-1
			changed=true
		if day_changed and not animal_protected(k) and int(a.escape_at)<0 and int(w.day)>=int(a.safe_until):
			# Rare and predictable from the world seed, with a visible warning phase.
			if rand_at(home,int(w.day)*79+71)<(.10 if int(a.trust)>=3 else .18): begin_escape(k)
		if int(a.escape_at)>=0 and int(w.tick)>=int(a.escape_at):
			animal_news(data.ANIMALS[a.type].name+" ist entlaufen.")
			w.animals.erase(k)
			if w.crossAnimal==k: w.crossAnimal=""
			w.escaped=int(w.escaped)+1
			changed=true
			continue
		if fenced(k):
			if here!=home:
				a.position=[home.x,home.y]
				changed=true
			continue
		if int(w.tick)<int(a.next_walk): continue
		var fleeing=int(a.escape_at)>=0
		a.next_walk=int(w.tick)+(1 if fleeing else 2+int(rand_at(home,int(w.tick)+52)*3))
		var choices:Array[Vector2i]=[]
		for d in [Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]:
			var q: Vector2i=here+d
			if not walkable(q,k): continue
			if not fleeing and q.distance_to(home)>2.01: continue
			if fleeing and q.distance_to(home)<=here.distance_to(home): continue
			choices.append(q)
		if not choices.is_empty():
			var dest=choices[int(rand_at(home,int(w.tick)+53)*choices.size())%choices.size()]
			a.position=[dest.x,dest.y]
			changed=true
	return changed


# Resident identity is independent from the family's household slots.
const ELDER_AGE := 55
const JOBS := {"bergbau":"Bergarbeiter","bauer":"Landwirtschaft","frei":"Freizeit","holz":"Holz sammeln","stein":"Steine sammeln","ernte":"Pflanzen ernten","fisch":"Angeln","kochen":"Kochen","ruhe":"Schlafen","spielen":"Spielen","tanzen":"Tanzen","jagd":"Jagen","sammeln":"Nahrung sammeln","wasser":"Wasser holen","bau":"Bauarbeiter","pflege":"Dorfbewohner versorgen"}

func new_resident(name_v:String,female_v:bool,born_v:int,variant:int,home_v:String="") -> Dictionary:
	var uid=int(w.next_resident)
	w.next_resident=uid+1
	var life=90+posmod(uid*17+int(w.seed),12)
	return {"uid":uid,"name":name_v,"female":female_v,"born":born_v,"death_day":maxi(int(w.day)+25,born_v+life),"variant":variant,"home":home_v,"job":"frei","energy":100,"mood":75,"target":"","finish":0,"next_job":int(w.tick)+4,"last_work":"","last_talk":-1,"last_job":"Freizeit","hunger":0,"camp":key(Vector2i(int(w.cursor[0]),int(w.cursor[1]))+Vector2i(uid%3-1,(uid/3)%3-1))}

func init_residents() -> void:
	init_life()
	if not w.has("residents"): w.residents={}
	if not w.has("next_resident"): w.next_resident=1
	if not w.has("graves"): w.graves=[]
	if not w.has("aging_enabled"): w.aging_enabled=true
	if not w.has("quest_claimed"): w.quest_claimed={}
	if not w.has("quest_counts"): w.quest_counts={}
	if not w.has("insects"): w.insects={}
	if not w.has("insect_next"): w.insect_next=int(w.tick)+10
	sync_residents()

func sync_residents() -> void:
	if not w.has("residents"): return
	var f:Dictionary=w.family
	if not w.residents.has("founder"):
		w.residents.founder=new_resident("Aru",false,int(w.day)-18,0)
	if f.partner and not w.residents.has("partner"):
		w.residents.partner=new_resident("Nia",true,int(w.day)-18,0)
	if not f.partner: w.residents.erase("partner")
	var live:Dictionary={}
	for child in f.children:
		var id="child:"+str(int(child.id))
		live[id]=true
		if not w.residents.has(id): w.residents[id]=new_resident(child.name,child.female,int(child.born),int(child.id)%2,child.home)
		w.residents[id].home=child.home
	for id in w.residents.keys():
		if str(id).begins_with("child:") and not live.has(id): w.residents.erase(id)
	# Import pre-family save population without deleting anyone.
	for i in range(int(f.legacy_adults)):
		var id="settler:"+str(int(w.next_resident))
		w.residents[id]=new_resident("Siedler "+str(i+1),i%2==1,int(w.day)-18,1,"")
	f.legacy_adults=0
	for id in w.residents: ensure_profile(id)
	sync_legacy_pair()

func resident_age(id:String) -> int:
	return maxi(0,int(w.day)-int(w.residents[id].born)) if w.residents.has(id) else 0

func resident_stage(id:String) -> String:
	var age=resident_age(id)
	return "Kind" if age<CHILD_GROW_DAYS else ("Senior" if age>=ELDER_AGE else "Erwachsen")

func resident_home(id:String) -> String:
	if not w.residents.has(id): return ""
	if id in ["founder","partner"]: return w.family.home
	var home:String=w.residents[id].home
	return w.family.home if home=="" and id.begins_with("child:") else home

func resident_anchor(id:String) -> Vector2i:
	var home=resident_home(id)
	if home!="": return pos(home)
	return pos(str(w.residents[id].get("camp","0,0")))

func resident_status(id:String) -> String:
	if not w.residents.has(id): return "Dieser Bewohner lebt nicht mehr."
	var r:Dictionary=w.residents[id]
	return "%s · %d Spieltage · %s\n%s · Energie %d%% · Stimmung %d%%\n%s"%[resident_stage(id),resident_age(id),str(r.get("trait","ruhig")).capitalize(),JOBS.get(r.job,"Freizeit"),int(r.energy),int(r.mood),str(r.last_work) if r.last_work!="" else "Bereit"]+"\nHunger %d%%"%int(r.get("hunger",0))+("\nWunsch: "+wish_text(id) if wish_text(id)!="" else "")

func invite_resident(p:Vector2i) -> Dictionary:
	if housing_capacity(p)<=housing_occupancy(p): return result(false,"Wähle ein Wohnhaus mit freiem Schlafplatz.")
	if not pay({"Früchte":4}): return result(false,"4 Früchte zum Willkommen nötig.")
	var uid=int(w.next_resident)
	var female=uid%2==0
	var names=["Kaya","Taro","Mira","Jorin","Alva","Eli","Suri","Leif","Amina","Niko"]
	var name_v:String=names[posmod(uid,names.size())]+" "+str(uid)
	var id="settler:"+str(uid)
	w.residents[id]=new_resident(name_v,female,int(w.day)-18,uid%3,key(p))
	update_population()
	award("siedler")
	record_event("Zuzug",name_v+" zieht ins Dorf.")
	return result(true,name_v+" ist in dein Dorf gezogen!","collect")

func resident_job(id:String,job_v:String) -> Dictionary:
	if not w.residents.has(id) or not JOBS.has(job_v): return result(false,"Bewohner nicht verfügbar.")
	if resident_age(id)<CHILD_GROW_DAYS and job_v not in ["frei","ruhe","spielen","tanzen"]: return result(false,"Kinder dürfen spielen und sich ausruhen.")
	if job_v=="jagd" and int(w.hunt_weapon)<0: return result(false,"Stelle zuerst eine Jagdwaffe her.")
	if job_v=="fisch" and not w.rod: return result(false,"Stelle zuerst eine Angel her.")
	var r:Dictionary=w.residents[id]
	r.job=job_v
	if job_v not in ["frei","ruhe","spielen","tanzen"]: r.last_job=JOBS[job_v]
	r.target=""
	r.finish=0
	r.next_job=int(w.tick)+1
	r.last_work=JOBS[job_v]+" zugeteilt."
	if job_v not in ["frei","ruhe","spielen","tanzen"]: award("berufe")
	return result(true,r.name+" · "+r.last_work,"collect")

func resident_talk(id:String) -> Dictionary:
	if not w.residents.has(id): return result(false,"Bewohner nicht verfügbar.")
	var r:Dictionary=w.residents[id]
	if int(r.last_talk)==int(w.day): return result(false,"Ihr habt euch heute schon unterhalten.")
	r.last_talk=int(w.day)
	r.talk_tick=int(w.tick)
	r.mood=mini(100,int(r.mood)+12)
	r.last_work="Hat sich über das Gespräch gefreut."
	award("gespraech")
	return result(true,r.name+" freut sich über das Gespräch.","chatter_1")

func resident_feed(id:String) -> Dictionary:
	if not w.residents.has(id): return result(false,"Bewohner nicht verfügbar.")
	var r:Dictionary=w.residents[id]
	if int(r.energy)>=100 and int(r.mood)>=100 and int(r.get("hunger",0))==0: return result(false,"Bereits satt und zufrieden.")
	if not consume_food(): return result(false,"Keine Nahrung im Vorrat. Sammle, angle oder koche.")
	r.hunger=maxi(0,int(r.get("hunger",0))-50)
	r.fed_tick=int(w.tick)
	r.energy=mini(100,int(r.energy)+30)
	r.mood=mini(100,int(r.mood)+10)
	r.last_work="Hat eine leckere Mahlzeit gegessen."
	return result(true,r.name+" hat gegessen.","collect")

func resident_target(id:String) -> Variant:
	var r:Dictionary=w.residents[id]
	return pos(r.target) if r.target!="" else null

func find_work(id:String,job_v:String) -> Variant:
	var center=resident_anchor(id)
	if job_v=="jagd":
		if not w.wildlife.is_empty() and GAME_MEAT.has(w.wildlife.kind) and wild_pos().distance_to(center)<=8: return wild_pos()
		return null
	if job_v=="bergbau":
		for k in w.tiles:
			if center.distance_to(pos(k))<=12 and w.tiles[k].get("build","")=="bergwerk" and not mine_target(pos(k)).is_empty(): return pos(k)
		return null
	if job_v=="bauer":
		for k in w.fields:
			if center.distance_to(pos(k))<=12 and farm_job_available(pos(k)): return pos(k)
		return null
	if job_v=="bau":
		for k in w.construction:
			if center.distance_to(pos(k))<=12: return pos(k)
		return null
	if job_v=="pflege": return center
	for radius in range(0,5):
		for y in range(-radius,radius+1):
			for x in range(-radius,radius+1):
				if maxi(absi(x),absi(y))!=radius: continue
				var p=center+Vector2i(x,y)
				if job_v=="holz" and ground(p)=="wood" and building(p)=="": return p
				if job_v=="stein" and ground(p)=="rock" and building(p)=="": return p
				if job_v=="ernte":
					if garden_ready(p) or int(w.plants.get(key(p),{}).get("growth",0))>=100: return p
				if job_v=="fisch" and ground(p)=="water" and fishing_water(p)!=null: return p
				if job_v=="kochen" and building(p) in ["lager","gasthaus","raeucherei","baeckerei"] and (creative() or can_pay({"Früchte":2,"Holz":1}) or can_pay({"Fleisch":1,"Holz":1}) or can_pay({"Fische":1})): return p
				if job_v=="wasser" and fishing_water(p)!=null: return p
				if job_v=="sammeln" and ground(p)=="wild" and building(p)=="" and not occupied_plot(p): return p
				if job_v=="sammeln" and garden_ready(p): return p
				if job_v=="sammeln" and int(w.plants.get(key(p),{}).get("growth",0))>=100 and data.PLANTS[w.plants[key(p)].type].fruit in ["Früchte","Getreide"]: return p
	return null

func resident_work() -> bool:
	var changed=false
	for id in w.residents.keys():
		var r:Dictionary=w.residents[id]
		if int(w.tick)<int(r.next_job): continue
		if r.job in ["frei","ruhe","spielen","tanzen"] or int(r.energy)<15:
			r.energy=mini(100,int(r.energy)+(12 if r.job=="ruhe" else 6))
			if r.job in ["spielen","tanzen"]: r.mood=mini(100,int(r.mood)+3)
			r.target=""
			r.next_job=int(w.tick)+4
			r.last_work="Erholt sich." if int(r.energy)<100 else ("Spielt." if r.job=="spielen" else ("Tanzt." if r.job=="tanzen" else ("Schläft." if r.job=="ruhe" else "Genießt die Freizeit.")))
			continue
		if resident_age(id)<CHILD_GROW_DAYS: continue
		if r.target=="":
			var target:Variant=find_work(id,r.job)
			if target==null:
				r.last_work="Sucht nach einem passenden Arbeitsplatz."
				r.next_job=int(w.tick)+8
				continue
			r.target=key(target)
			r.finish=int(w.tick)+(5 if r.trait=="fleißig" else 6)
			r.next_job=int(r.finish)
			r.last_work="Unterwegs zur Arbeit."
			changed=true
			continue
		var p=pos(r.target)
		var res:Dictionary=result(false,"Arbeitsplatz nicht mehr verfügbar.")
		match str(r.job):
			"holz":
				if ground(p)=="wood" and building(p)=="": res=gather(p)
			"stein":
				if ground(p)=="rock" and building(p)=="": res=gather(p)
			"ernte":
				if building(p)=="garten": res=garden_harvest(p)
				elif w.plants.has(key(p)): res=harvest(p)
			"fisch":
				if w.rod and fishing_water(p)!=null:
					add("Fische",1)
					award("fisch")
					res=result(true,"1 Fisch gefangen.")
			"kochen":
				if building(p) in ["lager","gasthaus","raeucherei","baeckerei"]:
					res=cook_meat(p) if can_pay({"Fleisch":1,"Holz":1}) and int(w.res.Fleisch)>0 else (cook_fish(p) if int(w.res.Fische)>0 and building(p)=="lager" else cook_simple(p))
			"jagd":
				if not w.wildlife.is_empty(): res=hunt_wildlife(wild_pos())
			"sammeln":
				if garden_ready(p): res=garden_harvest(p)
				elif w.plants.has(key(p)): res=harvest(p)
				elif ground(p)=="wild" and building(p)=="": res=gather(p)
			"wasser": res=scoop_water(p)
			"bergbau": res=mine_work(p)
			"bauer": res=farm_work(p)
			"bau": res=help_construction(p)
			"pflege":
				var hungry=""
				for rid in w.residents:
					if int(w.residents[rid].get("hunger",0))>0 and (hungry=="" or int(w.residents[rid].hunger)>int(w.residents[hungry].hunger)): hungry=rid
				if hungry!="": res=resident_feed(hungry)
		r.last_work=res.message
		r.target=""
		r.next_job=int(w.tick)+7
		if res.ok:
			var xp=mini(30,int(r.skills.get(r.job,0))+1)
			r.skills[r.job]=xp
			if xp>=3: award("geschick")
			r.next_job=int(w.tick)+maxi(2,7-int(xp/4.0)-int(tech_level("dorf")/3.0))
			r.energy=maxi(0,int(r.energy)-maxi(4,9-int(xp/4.0)-(1 if r.trait=="fleißig" else 0)))
			r.mood=mini(100,int(r.mood)+1)
			award("arbeit")
			changed=true
	return changed

func wish_text(id:String) -> String:
	if not w.residents.has(id): return ""
	var k=str(w.residents[id].get("wish",""))
	return str(WISHES[k].text) if WISHES.has(k) else ""

func wish_met(id:String,k:String) -> bool:
	var spec:Dictionary=WISHES[k]
	var r:Dictionary=w.residents[id]
	if spec.has("build"):
		var c=resident_anchor(id)
		for y in range(-WISH_RADIUS,WISH_RADIUS+1):
			for x in range(-WISH_RADIUS,WISH_RADIUS+1):
				if building(c+Vector2i(x,y)) in spec.build: return true
		return false
	if spec.has("animal"):
		for a in w.animals.values():
			if str(a.type) in spec.animal: return true
		return false
	if spec.has("talk"): return int(r.get("talk_tick",-1))>=int(r.get("wish_tick",0))
	if spec.has("meal"): return int(r.get("fed_tick",-1))>=int(r.get("wish_tick",0))
	if spec.has("fest"): return w.event.get("kind","")=="fest" and bool(w.event.get("used",false))
	return false

func fulfil_wish(id:String) -> void:
	var r:Dictionary=w.residents[id]
	var text=wish_text(id)
	r.wish=""
	r.wish_next=int(w.day)+2
	r.wish_joy=int(w.tick)+14
	r.mood=mini(100,int(r.mood)+15)
	r.last_work="Wunsch erfüllt: "+text+"!"
	w.wishes_done=int(w.get("wishes_done",0))+1
	award("wunsch")
	if int(w.wishes_done)>=10: award("wunschkonzert")
	record_event("Wunsch",str(r.name)+" freut sich über "+text+".")
	animal_news(str(r.name)+" freut sich: "+text+"!")

func check_wishes() -> bool:
	var changed=false
	for id in w.residents.keys():
		var k=str(w.residents[id].get("wish",""))
		if WISHES.has(k) and wish_met(id,k):
			fulfil_wish(id)
			changed=true
	return changed

func wish_day() -> bool:
	var changed=false
	for id in w.residents.keys():
		if id=="founder" or resident_stage(id)=="Kind": continue
		var r:Dictionary=w.residents[id]
		var k=str(r.get("wish",""))
		if WISHES.has(k):
			if int(w.day)-int(r.wish_day)>=WISH_DAYS:
				r.wish=""
				r.wish_next=int(w.day)+3
				r.mood=maxi(0,int(r.mood)-5)
				r.last_work="Ist ein wenig enttäuscht – der Wunsch blieb unerfüllt."
				changed=true
			continue
		if int(w.day)<int(r.get("wish_next",0)) or (int(w.day)+int(r.uid))%3!=0: continue
		var options:Array[String]=[]
		for key_v in WISHES:
			var spec:Dictionary=WISHES[key_v]
			if int(spec.era)>int(w.era): continue
			if key_v=="fest" and not w.event.is_empty(): continue
			if spec.has("talk") or spec.has("meal") or not wish_met(id,key_v): options.append(key_v)
		if options.is_empty(): continue
		r.wish=options[posmod(int(w.day)*7+int(r.uid)*3+int(w.seed),options.size())]
		r.wish_day=int(w.day)
		r.wish_tick=int(w.tick)
		r.last_work="Wünscht sich "+wish_text(id)+"."
		changed=true
	return changed

func cemetery_capacity(p:Vector2i) -> int:
	return [8,16,32,64][clampi(building_level(p)-1,0,3)] if building(p)=="friedhof" else 0

func cemetery_count(p:Vector2i) -> int:
	return w.graves.filter(func(g):return g.cemetery==key(p)).size()

func assign_graves() -> void:
	var cemeteries:Array[String]=[]
	for k in w.tiles:
		if w.tiles[k].get("build","")=="friedhof": cemeteries.append(k)
	if cemeteries.is_empty(): return
	for g in w.graves:
		if g.cemetery!="": continue
		for c in cemeteries:
			if cemetery_count(pos(c))<cemetery_capacity(pos(c)):
				g.cemetery=c
				break

func bury_resident(id:String,cause:String="Altersschwäche") -> void:
	var r:Dictionary=w.residents[id]
	w.graves.append({"uid":r.uid,"name":r.name,"female":r.female,"born":r.born,"died":int(w.day),"age":resident_age(id),"cause":cause,"job":r.last_job,"cemetery":""})
	assign_graves()
	remember_profile(r,int(w.day))
	record_event("Abschied",r.name+" ist verstorben · "+cause+".")
	for pair in w.social_pairs.values():
		if int(r.uid) in pair.uids: pair.due=-1
	award("gedenken")
	w.family.news=r.name+" ist verstorben · "+cause+". Das Dorf erinnert sich."
	w.residents.erase(id)

func resident_death(id:String,cause:String="Altersschwäche") -> void:
	if not w.residents.has(id): return
	var f:Dictionary=w.family
	var name_v:String=w.residents[id].name
	bury_resident(id,cause)
	if id=="partner":
		f.partner=false
		f.bond=0
		f.due=-1
	elif id=="founder":
		var successor=""
		if f.partner and w.residents.has("partner") and int(w.residents.partner.death_day)>int(w.day) and int(w.residents.partner.get("hunger",0))<100:
			successor="partner"
		else:
			for rid in w.residents:
				if resident_age(rid)>=CHILD_GROW_DAYS and int(w.residents[rid].death_day)>int(w.day) and int(w.residents[rid].get("hunger",0))<100:
					successor=rid
					break
		# A surviving partner/child/settler takes over. If no adults are left,
		# an unrelated new adult moves in; the save is never game-over.
		if successor!="":
			var r:Dictionary=w.residents[successor]
			if successor!="partner" and r.home!="": f.home=r.home
			w.residents.erase(successor)
			if successor.begins_with("child:"):
				f.children=f.children.filter(func(c):return "child:"+str(int(c.id))!=successor)
			w.residents.founder=r
		else:
			w.residents.founder=new_resident("Siedler "+str(int(w.next_resident)),false,int(w.day)-18,1)
		# Remaining old partner is not automatically paired with a successor.
		if f.partner and successor!="partner" and w.residents.has("partner"):
			var old_partner:Dictionary=w.residents.partner
			old_partner.home=f.home
			w.residents["settler:"+str(int(old_partner.uid))]=old_partner
			w.residents.erase("partner")
		f.partner=false
		f.bond=0
		f.due=-1
		f.last_day=-1
		f.news=name_v+" ist verstorben. "+w.residents.founder.name+" führt das Dorf weiter."
	elif id.begins_with("child:"):
		f.children=f.children.filter(func(c):return "child:"+str(int(c.id))!=id)
	update_population()

func resident_day() -> bool:
	var changed=false
	for id in w.residents.keys():
		if not w.residents.has(id): continue
		if int(w.residents[id].get("hunger",0))>=100 and w.hunger_enabled and not creative():
			resident_death(id,"Nahrungsmangel")
			changed=true
		elif w.aging_enabled and int(w.day)>=int(w.residents[id].death_day):
			resident_death(id)
			changed=true
	return changed

func insect_allowed(kind:String,p:Vector2i) -> bool:
	if not data.INSECTS.has(kind): return false
	if kind=="libelle":
		return fishing_water(p)!=null or ground(p)=="water"
	return ground(p) in ["grass","wild"] and building(p) in ["","garten","blumenbeet","blumenkasten","vogeltraenke"]

func attract_insect(kind:String,p:Vector2i) -> Dictionary:
	if not insect_allowed(kind,p): return result(false,"Wähle ein passendes Feld: Blumen/Wiese bzw. Wasser für Libellen.")
	if w.insects.has(key(p)): return result(false,"Hier lebt bereits ein Insekt.")
	if w.insects.size()>=100: return result(false,"Im Dorf leben bereits viele Insekten.")
	w.insects[key(p)]={"type":kind,"born":int(w.day),"managed":true}
	award("insekt")
	return result(true,data.INSECTS[kind].name+" hat sich angesiedelt.","collect")

func insect_near(p:Vector2i,kind:String,r:int=3,managed:bool=false) -> bool:
	for k in w.insects:
		if w.insects[k].type==kind and pos(k).distance_to(p)<=float(r) and (not managed or w.insects[k].get("managed",false)): return true
	return false

func insect_observe(p:Vector2i) -> Dictionary:
	if not w.insects.has(key(p)): return result(false,"Wähle das Feld mit dem Insekt.")
	var kind:String=w.insects[key(p)].type
	award("insekt")
	return result(true,data.INSECTS[kind].name+" · "+data.INSECTS[kind].effect,"collect")

func insect_tick() -> bool:
	if not w.nature or int(w.tick)<int(w.insect_next): return false
	w.insect_next=int(w.tick)+18
	if w.insects.size()>=80: return false
	var center=Vector2i(int(w.cursor[0]),int(w.cursor[1]))
	var choices:Array[Vector2i]=[]
	for y in range(-4,5):
		for x in range(-4,5):
			var p=center+Vector2i(x,y)
			if not w.insects.has(key(p)) and (w.plants.has(key(p)) or ground(p) in ["wild","water"] or building(p) in ["blumenbeet","blumenkasten","vogeltraenke"]): choices.append(p)
	if choices.is_empty(): return false
	var p=choices[int(rand_at(center,int(w.tick)+721)*choices.size())%choices.size()]
	var variants=["schmetterling","marienkaefer","heuschrecke"]
	var kind:String="libelle" if ground(p)=="water" else variants[int(rand_at(p,int(w.tick)+722)*variants.size())%variants.size()]
	if not insect_allowed(kind,p): return false
	w.insects[key(p)]={"type":kind,"born":int(w.day)}
	return true

func quest_value(q:Dictionary) -> int:
	match str(q.kind):
		"ach": return int(w.ach.has(q.key))
		"resource": return maxi(int(w.quest_counts.get(q.key,0)),int(w.res.get(q.key,0)))
		"build": return w.tiles.values().filter(func(t):return t.get("build","")==q.key).size()
		"people": return int(w.people)
		"plants": 
			var kinds={}
			for p in w.plants.values(): kinds[p.type]=true
			return kinds.size()
		"insects": return w.insects.size()
		"decor":
			var kinds={}
			for t in w.tiles.values():
				var b=str(t.get("build",""))
				if data.BUILD.get(b,{}).get("decor",false): kinds[b]=true
			return kinds.size()
		"graves": return w.graves.size()
	return 0

func quest_claim(id:String) -> Dictionary:
	var q:Dictionary={}
	for item in data.QUESTS:
		if item.id==id: q=item;break
	if q.is_empty(): return result(false,"Aufgabe nicht gefunden.")
	if w.quest_claimed.has(id): return result(false,"Belohnung bereits abgeholt.")
	if quest_value(q)<int(q.target): return result(false,"Noch nicht abgeschlossen.")
	w.quest_claimed[id]=int(w.day)
	for r in q.reward: add(r,int(q.reward[r]))
	award("aufgabe")
	return result(true,"Aufgabe erfüllt: "+q.title+" · Belohnung gutgeschrieben!","collect")

# Village social simulation and chronicle are indexed by stable resident UID.
const TRAITS := ["fleißig","gesellig","ruhig","naturverbunden","kreativ"]
# Herzenswünsche der Bewohner: erfüllbar durch Bauen in der Nähe des Zuhauses, Tiere, Feste oder Zuwendung.
const WISHES := {
	"bank":{"text":"eine Sitzbank in der Nähe","build":["sitzbank"],"era":1,"icon":10},
	"blumen":{"text":"Blumen vor dem Haus","build":["blumenbeet","blumenkasten","garten"],"era":1,"icon":11},
	"licht":{"text":"Licht für den Abend","build":["fackel","oelschale","laterne","stromlampe"],"era":0,"icon":13},
	"brunnen":{"text":"einen Brunnen in der Nähe","build":["brunnen","vogeltraenke"],"era":3,"icon":12},
	"tier":{"text":"ein Haustier im Dorf","animal":["hund","katze"],"era":0,"icon":14},
	"gespraech":{"text":"ein Gespräch mit dir","talk":true,"era":0,"icon":9},
	"essen":{"text":"eine warme Mahlzeit","meal":true,"era":0,"icon":-1},
	"fest":{"text":"ein Dorffest","fest":true,"era":1,"icon":15}
}
const WISH_RADIUS := 5
# Marktplatz: Grundpreise in Münzen; Jahreszeit, Tagesschwankung und Tagesangebote verändern sie.
const MARKET_BASE := {"Holz":4,"Stein":4,"Früchte":4,"Getreide":6,"Gemüse":6,"Hülsenfrüchte":6,"Fleisch":8,"Fische":6,"Mahlzeiten":8,"Honig":12,"Kräuter":10,"Wolle":10,"Fasern":6,"Wintervorräte":14,"Metall":16,"Werkzeuge":20,"Waren":24,"Feuerstein":6,"Kohle":8,"Holzkohle":8,"Salz":12,"Kupfererz":8,"Zinnerz":10,"Eisenerz":10,"Kupfer":18,"Zinn":20,"Bronze":28,"Eisen":24,"Golderz":24,"Gold":50,"Kristalle":40,"Fundstücke":60}
const MARKET_FOOD := ["Früchte","Getreide","Gemüse","Hülsenfrüchte","Fleisch","Fische","Mahlzeiten","Honig","Kräuter"]
const MARKET_FUEL := ["Holz","Kohle","Holzkohle"]
const TRADER_ANIMALS := ["huhn","schaf","kuh","pferd","hund","katze","affe","elefant"]
const WISH_DAYS := 6
const SEASONS := ["Frühling","Sommer","Herbst","Winter"]
const WEATHER_NAMES := {"sonne":"Sonnig","regen":"Regen","nebel":"Nebel","schnee":"Schnee","gewitter":"Gewitter","wolken":"Bewölkt"}
const INDOOR_TYPES := ["hoehle","huette","haus","lager","werkstatt","schule","labor","fabrik","buero","burg","kuppel","langhaus","speicher","gasthaus","warenhaus","gemeinschaftshaus","arkologie","raeucherei","baeckerei","saegewerk"]
func init_life() -> void:
	if not w.has("social_pairs"): w.social_pairs={}
	if not w.has("lineage"): w.lineage={}
	if not w.has("chronicle"): w.chronicle=[]
	if not w.has("weather"): w.weather="sonne"
	if not w.has("weather_enabled"): w.weather_enabled=true
	if not w.has("seasons_enabled"): w.seasons_enabled=true
	if not w.has("weather_next"): w.weather_next=int(w.day)+4
	if not w.has("event"): w.event={}
	if not w.has("event_next"): w.event_next=int(w.day)+6
	if not w.has("last_inside_rest"): w.last_inside_rest=-1
	if not w.has("life_intro"):
		w.life_intro=true
		record_event("Dorf","Die Geschichte dieses Dorfes beginnt." if int(w.day)==1 else "Die Dorfchronik beginnt im bestehenden Dorf.")
	# Recover the identities of those already buried before 0.11.
	for g in w.get("graves",[]):
		if not w.lineage.has(str(int(g.uid))):
			w.lineage[str(int(g.uid))]={"uid":int(g.uid),"name":g.name,"born":int(g.born),"died":int(g.died),"parents":[],"trait":"unbekannt"}

func record_event(kind:String,message:String) -> void:
	if not w.has("chronicle"): return
	w.chronicle.append({"day":int(w.day),"era":int(w.era),"kind":kind,"text":message})

func remember_profile(r:Dictionary,died:int=-1) -> void:
	var uid=str(int(r.uid))
	var old:Dictionary=w.lineage.get(uid,{})
	w.lineage[uid]={"uid":int(r.uid),"name":str(r.name),"born":int(r.born),"died":died if died>=0 else int(old.get("died",-1)),"parents":r.get("parents",[]).duplicate(),"trait":r.get("trait","unbekannt")}

func ensure_profile(id:String) -> void:
	var r:Dictionary=w.residents[id]
	if not r.has("trait"): r.trait=TRAITS[posmod(int(r.uid)*7+int(w.seed),TRAITS.size())]
	if not r.has("skills"): r.skills={}
	if not r.has("hunger"): r.hunger=0
	if not r.has("camp"): r.camp=key(Vector2i(int(w.cursor[0]),int(w.cursor[1]))+Vector2i(int(r.uid)%3-1,int(int(r.uid)/3.0)%3-1))
	if not r.has("parents"):
		r.parents=[]
		# Known old children are related to the existing household; do not
		# invent parent identities if the former parents are already dead.
		if id.begins_with("child:") and w.family.partner and w.residents.has("partner"):
			r.parents=[int(w.residents.founder.uid),int(w.residents.partner.uid)]
	remember_profile(r)

func id_for_uid(uid:int) -> String:
	for id in w.residents:
		if int(w.residents[id].uid)==uid: return id
	return ""

func pair_key(a:String,b:String) -> String:
	var u=int(w.residents[a].uid)
	var v=int(w.residents[b].uid)
	return "%d:%d"%[mini(u,v),maxi(u,v)]

func get_pair(a:String,b:String,create:bool=false) -> Dictionary:
	if a==b or not w.residents.has(a) or not w.residents.has(b): return {}
	var k=pair_key(a,b)
	if not w.social_pairs.has(k) and create:
		w.social_pairs[k]={"uids":[int(w.residents[a].uid),int(w.residents[b].uid)],"friend":0,"love":0,"married":false,"last":-1,"due":-1,"home":""}
	return w.social_pairs.get(k,{})

func sync_legacy_pair() -> void:
	if not w.family.partner or not w.residents.has("partner"): return
	var pair=get_pair("founder","partner",true)
	pair.friend=maxi(int(pair.friend),int(w.family.bond)*24)
	pair.love=maxi(int(pair.love),int(w.family.bond)*25)

func ancestors_for(uid:int,depth:int=4) -> Array[int]:
	var out:Array[int]=[]
	if depth<=0: return out
	for parent in w.lineage.get(str(uid),{}).get("parents",[]):
		var pk=int(parent)
		if not out.has(pk): out.append(pk)
		for further in ancestors_for(pk,depth-1):
			if not out.has(further): out.append(further)
	return out

func related(a:String,b:String) -> bool:
	if a==b: return true
	if not w.residents.has(a) or not w.residents.has(b): return true
	var u=int(w.residents[a].uid)
	var v=int(w.residents[b].uid)
	var aa=ancestors_for(u)
	var bb=ancestors_for(v)
	if aa.has(v) or bb.has(u): return true
	for q in aa:
		if bb.has(q): return true
	# Legacy children of the current household were recorded before lineage.
	if a.begins_with("child:") and (b.begins_with("child:") or b in ["founder","partner"]): return true
	if b.begins_with("child:") and a in ["founder","partner"]: return true
	return false

func romantic_partner(id:String) -> String:
	if not w.residents.has(id): return ""
	var uid=int(w.residents[id].uid)
	for pair in w.social_pairs.values():
		if int(pair.love)<=0 or not uid in pair.uids: continue
		var other=int(pair.uids[1]) if int(pair.uids[0])==uid else int(pair.uids[0])
		var found=id_for_uid(other)
		if found!="": return found
	return ""

func social_status(a:String,b:String) -> String:
	if not w.residents.has(a) or not w.residents.has(b): return "Bewohner nicht mehr verfügbar."
	var pair=get_pair(a,b)
	var text="Freundschaft %d/100 · Liebe %d/100"%[int(pair.get("friend",0)),int(pair.get("love",0))]
	if related(a,b): text+="\nVerwandt"
	if pair.get("married",false): text+="\nVerheiratet"
	if int(pair.get("due",-1))>=0: text+="\nNachwuchs in %d Tagen"%maxi(0,int(pair.due)-int(w.day))
	return text

func set_resident_home(id:String,home:String) -> void:
	if id in ["founder","partner"]: return
	w.residents[id].home=home
	if id.begins_with("child:"):
		for child in w.family.children:
			if "child:"+str(int(child.id))==id: child.home=home

func shared_home(a:String,b:String) -> String:
	var ha=resident_home(a)
	var hb=resident_home(b)
	if ha!="" and ha==hb: return ha
	for home in [ha,hb]:
		if home=="": continue
		if a in ["founder","partner"] and ha!=home: continue
		if b in ["founder","partner"] and hb!=home: continue
		if housing_capacity(pos(home))-housing_occupancy(pos(home))>=int(ha!=home)+int(hb!=home): return home
	return ""

func social_action(a:String,b:String,action:String) -> Dictionary:
	if a==b or not w.residents.has(a) or not w.residents.has(b): return result(false,"Bewohner nicht verfügbar.")
	var pair=get_pair(a,b,true)
	var ra:Dictionary=w.residents[a]
	var rb:Dictionary=w.residents[b]
	var romantisch=action in ["flirt","heirat","baby"]
	if romantisch:
		if resident_age(a)<CHILD_GROW_DAYS or resident_age(b)<CHILD_GROW_DAYS or related(a,b): return result(false,"Romantische Beziehungen sind nur zwischen nicht verwandten Erwachsenen möglich.")
		for ids in [[a,b],[b,a]]:
			var existing=romantic_partner(ids[0])
			if existing!="" and existing!=ids[1]: return result(false,"Ein Bewohner lebt bereits in einer Beziehung.")
	if action=="baby":
		if int(pair.love)<75 or not pair.married: return result(false,"Erst eine innige, verheiratete Beziehung aufbauen.")
		if resident_age(a)>=ELDER_AGE or resident_age(b)>=ELDER_AGE or ra.female==rb.female: return result(false,"Dieses Paar kann keinen leiblichen Nachwuchs bekommen.")
		if (a=="founder" and b=="partner") or (a=="partner" and b=="founder"): return plan_baby()
		if int(pair.due)>=0: return result(false,"Das Paar erwartet bereits Nachwuchs.")
		if not creative() and w.hunger_enabled and (int(ra.hunger)>0 or int(rb.hunger)>0): return result(false,"Die Eltern brauchen erst Nahrung.")
		var home=resident_home(a)
		if home=="" or home!=resident_home(b) or housing_capacity(pos(home))<=housing_occupancy(pos(home)): return result(false,"Gemeinsames Zuhause mit einem zusätzlichen freien Bett nötig.")
		if not creative() and not w.milestones.get("feuer",false): return result(false,"Zuerst Feuer entdecken.")
		if not pay({"Früchte":5,"Holz":2}): return result(false,"5 Früchte und 2 Holz für ein Kinderbett nötig.")
		pair.due=int(w.day)+PREGNANCY_DAYS
		pair.home=home
		record_event("Familie",ra.name+" und "+rb.name+" erwarten Nachwuchs.")
		return result(true,"Das Paar erwartet Nachwuchs!","collect")
	if action=="heirat":
		if pair.married: return result(false,"Die beiden sind bereits verheiratet.")
		if int(pair.love)<75: return result(false,"Mindestens 75 Liebe nötig.")
		var home=shared_home(a,b)
		if home=="": return result(false,"Die beiden brauchen ein gemeinsames Zuhause mit Platz.")
		if not pay({"Früchte":4,"Holz":2}): return result(false,"4 Früchte und 2 Holz für das Fest nötig.")
		set_resident_home(a,home);set_resident_home(b,home)
		pair.married=true
		pair.home=home
		ra.mood=mini(100,int(ra.mood)+20);rb.mood=mini(100,int(rb.mood)+20)
		award("hochzeit")
		record_event("Hochzeit",ra.name+" und "+rb.name+" haben geheiratet!")
		animal_news(ra.name+" und "+rb.name+" feiern Hochzeit!")
		return result(true,"Glückwunsch dem Hochzeitspaar!","collect")
	if int(pair.last)==int(w.day): return result(false,"Diese zwei Bewohner hatten heute schon gemeinsame Zeit.")
	match action:
		"talk":
			pair.friend=mini(100,int(pair.friend)+18+(4 if ra.trait=="gesellig" or rb.trait=="gesellig" else 0))
		"gift":
			if not pay({"Früchte":2}): return result(false,"2 Früchte für das Geschenk nötig.")
			pair.friend=mini(100,int(pair.friend)+22)
			if int(pair.love)>0: pair.love=mini(100,int(pair.love)+10)
		"flirt":
			if int(pair.friend)<30: return result(false,"Zuerst eine Freundschaft von 30 aufbauen.")
			var old=int(pair.love)
			pair.love=mini(100,old+25)
			if old==0: record_event("Liebe",ra.name+" und "+rb.name+" haben sich verliebt.")
			if a in ["founder","partner"] and b in ["founder","partner"] and w.family.partner:
				w.family.bond=clampi(ceili(float(pair.love)/25.0),1,3)
		_: return result(false,"Diese Handlung ist nicht verfügbar.")
	pair.last=int(w.day)
	ra.mood=mini(100,int(ra.mood)+5)
	rb.mood=mini(100,int(rb.mood)+5)
	if int(pair.friend)>=50: award("freundschaft")
	return result(true,ra.name+" und "+rb.name+": "+social_status(a,b),"collect")

func inherit_family(child:String,parents:Array) -> void:
	if not w.residents.has(child): return
	var r:Dictionary=w.residents[child]
	var a:Dictionary=w.residents[parents[0]]
	var b:Dictionary=w.residents[parents[1]]
	r.parents=[int(a.uid),int(b.uid)]
	r.death_day=maxi(int(r.death_day),maxi(int(a.death_day),int(b.death_day))+10)
	r.trait=a.trait if int(r.uid)%2==0 else b.trait
	remember_profile(r)

func season_index() -> int:
	if not w.seasons_enabled: return 0
	return posmod(int((int(w.day)-1)/30.0),4)
func season_name() -> String: return SEASONS[season_index()]
func weather_name() -> String: return WEATHER_NAMES.get(w.weather,"Sonnig") if w.weather_enabled else "Sonnig"
func weather_growth_bonus() -> int:
	var g:=PROG.growth_bonus(self)
	if not w.weather_enabled: return g
	return g+(1 if w.weather in ["regen","gewitter"] else (-1 if w.weather=="schnee" else 0))

func migrate_lighting() -> void:
	for t in w.tiles.values():
		var b=str(t.get("build",""))
		if b=="laterne" and int(w.era)<5: t.build="fackel" if int(w.era)<2 else "oelschale"
		elif b=="stromlampe" and int(w.era)<6: t.build="fackel" if int(w.era)<2 else ("oelschale" if int(w.era)<5 else "laterne")

func light_can_build(k:String) -> bool:
	var d:Dictionary=data.BUILD[k]
	if d.get("period_light",false) and int(w.era)<int(d.era): return false
	return creative() or (int(w.era)>=int(d.era) and (not d.has("need") or w.milestones.get(d.need,false)))

func can_enter(p:Vector2i) -> bool: return building(p) in INDOOR_TYPES
func enter_building(p:Vector2i) -> Dictionary:
	if not can_enter(p): return result(false,"Dieses Gebäude hat keinen begehbaren Innenraum.")
	award("innenraum")
	return result(true,building_name(p)+" betreten.","click")

func rest_inside(p:Vector2i) -> Dictionary:
	if not HOUSING.has(building(p)): return result(false,"Hier gibt es keinen Schlafplatz.")
	if int(w.last_inside_rest)==int(w.day): return result(false,"Du hast heute schon geschlafen.")
	w.last_inside_rest=int(w.day)
	var r:Dictionary=w.residents.founder
	r.energy=mini(100,int(r.energy)+35)
	r.mood=mini(100,int(r.mood)+8)
	return result(true,"Gut ausgeruht · Energie und Stimmung erholt.","collect")

func cook_simple(p:Vector2i) -> Dictionary:
	if building(p) not in ["lager","gasthaus","raeucherei","baeckerei"]: return result(false,"Wähle eine Feuerstelle oder Küche.")
	if not pay({"Früchte":2,"Holz":1}): return result(false,"2 Früchte und 1 Holz nötig.")
	var amount=2+building_level(p)
	add("Mahlzeiten",amount)
	return result(true,"Warme Mahlzeiten gekocht · +%d Mahlzeiten."%amount,"fire")

func event_name() -> String:
	return "Händlerbesuch" if w.event.get("kind","")=="haendler" else ("Dorffest" if w.event.get("kind","")=="fest" else "Kein Ereignis")
func join_event() -> Dictionary:
	if w.event.is_empty(): return result(false,"Momentan ist kein Ereignis aktiv.")
	if w.event.get("used",false): return result(false,"Du hast bereits teilgenommen.")
	if w.event.kind=="haendler":
		if not pay({"Holz":2}): return result(false,"2 Holz für den Tausch nötig.")
		add("Früchte",3);award("haendler")
		w.event.used=true
		record_event("Handel","Ein reisender Händler tauscht mit dem Dorf.")
		return result(true,"Handel abgeschlossen · +3 Früchte.","collect")
	if not pay({"Früchte":2}): return result(false,"2 Früchte für das Fest nötig.")
	w.event.used=true
	for r in w.residents.values(): r.mood=mini(100,int(r.mood)+15)
	award("fest")
	record_event("Dorffest","Das Dorf feiert gemeinsam.")
	return result(true,"Musik und Tanz · alle Bewohner freuen sich!","collect")

func arrange_festival() -> Dictionary:
	if not w.event.is_empty(): return result(false,"Es findet bereits ein Ereignis statt.")
	if not pay({"Früchte":4}): return result(false,"4 Früchte für das Fest nötig.")
	w.event={"kind":"fest","until":int(w.day)+3,"used":true,"place":key(Vector2i(int(w.cursor[0]),int(w.cursor[1])))}
	for r in w.residents.values(): r.mood=mini(100,int(r.mood)+15)
	award("fest")
	record_event("Dorffest","Ein selbst veranstaltetes Dorffest beginnt.")
	return result(true,"Das Dorf feiert!","collect")

func life_day() -> bool:
	var changed=false
	if w.seasons_enabled and (int(w.day)-1)%30==0:
		record_event("Jahreszeit",season_name()+" zieht ein.")
		award("jahreszeit")
		changed=true
	if w.weather_enabled and int(w.day)>=int(w.weather_next):
		var candidates=["sonne","sonne","regen","wolken","nebel","gewitter"] if season_index()!=3 else ["schnee","schnee","wolken","nebel","sonne"]
		w.weather=candidates[posmod(int(w.day)*7+int(w.seed),candidates.size())]
		w.weather_next=int(w.day)+3+posmod(int(w.day),4)
		changed=true
	if not w.event.is_empty() and int(w.day)>=int(w.event.until):
		w.event={};changed=true
	if w.event.is_empty() and int(w.day)>=int(w.event_next):
		var home=w.family.home
		var spot=home if home!="" else key(Vector2i(int(w.cursor[0]),int(w.cursor[1])))
		w.event={"kind":"haendler" if (int(w.day)+int(w.seed))%2==0 else "fest","until":int(w.day)+3,"used":false,"place":spot}
		w.event_next=int(w.day)+7
		if w.event.kind=="haendler": w.event.offers=trader_offers()
		animal_news("Ein Händlerkarren mit seltenen Waren ist da! Öffne Dorfereignisse." if w.event.kind=="haendler" else event_name()+" im Dorf! Öffne Dorfereignisse.")
		record_event("Ereignis",event_name()+" beginnt.")
		changed=true
	# Calm spontaneous friendships among nearby neighbours; romance is a player choice.
	var ids=w.residents.keys()
	for id in ids:
		var r:Dictionary=w.residents[id]
		var age=resident_age(id)
		if age>0 and age%30==0 and int(r.get("birthday_day",-1))!=int(w.day):
			r.birthday_day=int(w.day)
			r.mood=mini(100,int(r.mood)+10)
			record_event("Geburtstag",str(r.name)+" feiert Geburtstag.")
			changed=true
		if r.trait=="naturverbunden" and w.weather in ["sonne","regen"]: r.mood=mini(100,int(r.mood)+2)
		elif r.trait=="ruhig" and r.job in ["ruhe","frei"]: r.energy=mini(100,int(r.energy)+3)
		elif r.trait=="kreativ" and r.job in ["tanzen","kochen"]: r.mood=mini(100,int(r.mood)+3)
	var meetings=0
	var inspected=0
	for i in range(ids.size()):
		for j in range(i+1,ids.size()):
			var a:String=ids[(i+int(w.day))%ids.size()];var b:String=ids[(j+int(w.day))%ids.size()]
			inspected+=1
			if inspected>300: break
			if resident_home(a)=="" or resident_anchor(a).distance_to(resident_anchor(b))>2.1: continue
			if (int(w.day)+int(w.residents[a].uid)+int(w.residents[b].uid))%3!=0: continue
			var pair=get_pair(a,b,true)
			pair.friend=mini(100,int(pair.friend)+2)
			if int(pair.friend)>=50: award("freundschaft")
			meetings+=1
			if meetings>=20: break
		if meetings>=20 or inspected>300: break
	# Non-founder couples can also have children; reserved beds prevent overflow.
	for pair in w.social_pairs.values():
		if int(pair.due)<0 or int(w.day)<int(pair.due): continue
		var a=id_for_uid(int(pair.uids[0]))
		var b=id_for_uid(int(pair.uids[1]))
		pair.due=-1
		if a=="" or b=="": continue
		var home:String=pair.home
		if home=="" or housing_capacity(pos(home))<=housing_occupancy(pos(home)): continue
		var uid=int(w.next_resident)
		var names=["Mina","Lio","Runa","Jona","Tilda","Emil","Nela","Ari"]
		var name_v:String=names[posmod(uid,names.size())]+" "+str(uid)
		var id="settler:"+str(uid)
		w.residents[id]=new_resident(name_v,uid%2==0,int(w.day),uid%3,home)
		ensure_profile(id);inherit_family(id,[a,b])
		update_population()
		award("geburt")
		record_event("Geburt",name_v+" ist geboren, Kind von "+w.residents[a].name+" und "+w.residents[b].name+".")
		animal_news(name_v+" ist geboren!")
		changed=true
	return changed

func fresh_family(legacy: int=0) -> Dictionary:
	return {"partner":false,"bond":0,"home":"","due":-1,"children":[],"next_child":1,"last_day":-1,"legacy_adults":maxi(0,legacy),"news":"","romance_at":-1}

func adult_workers() -> int:
	var f: Dictionary=w.family
	var n=0
	for id in w.residents:
		if resident_age(id)>=CHILD_GROW_DAYS: n+=1
	return n

func update_population() -> void:
	sync_residents()
	w.people=w.residents.size()

func housing_capacity(p: Vector2i) -> int:
	var capacity=int(HOUSING.get(building(p),0))
	return capacity+maxi(2,capacity/3)*(building_level(p)-1) if capacity>0 else 0

func housing_occupancy(p: Vector2i) -> int:
	var k=key(p)
	var f: Dictionary=w.family
	var n=0
	if f.home==k:
		n=1+int(f.partner)+int(int(f.due)>=0)
	for child in f.children:
		if child.home==k or (child.home=="" and f.home==k): n+=1
	for id in w.residents:
		if str(id).begins_with("settler:") and w.residents[id].home==k: n+=1
	for pair in w.social_pairs.values():
		if int(pair.get("due",-1))>=0 and pair.get("home","")==k: n+=1
	return n

func family_members_at_home() -> int:
	var f: Dictionary=w.family
	var n=1+int(f.partner)+int(int(f.due)>=0)
	for child in f.children:
		if child.home=="": n+=1
	return n

func home_here(p: Vector2i) -> Dictionary:
	var f: Dictionary=w.family
	if housing_capacity(p)==0: return result(false,"Das ist kein Wohnraum.")
	if f.home==key(p): return result(false,"Das ist bereits euer Zuhause.")
	var partner_id=romantic_partner("founder")
	var spouse=""
	if partner_id!="" and partner_id!="partner" and get_pair("founder",partner_id).get("married",false):
		spouse=partner_id
		if int(get_pair("founder",partner_id).get("due",-1))>=0: return result(false,"Warte mit dem Umzug bis nach der Geburt.")
	var extra=int(spouse!="" and resident_home(spouse)!=key(p))
	if housing_capacity(p)-housing_occupancy(p)<family_members_at_home()+extra: return result(false,"Hier passt eure Familie nicht hinein.")
	f.home=key(p)
	if spouse!="":
		set_resident_home(spouse,key(p))
		get_pair("founder",spouse,true).home=key(p)
	award("zuhause")
	return result(true,"Ein gemütliches Zuhause für deine Familie!","collect")

func meet_partner() -> Dictionary:
	var f: Dictionary=w.family
	if f.partner or romantic_partner("founder")!="": return result(false,"Du hast bereits eine Beziehung.")
	if f.home=="" or housing_capacity(pos(f.home))-housing_occupancy(pos(f.home))<1: return result(false,"Erst ein Zuhause mit zwei Schlafplätzen wählen.")
	if not creative() and not w.milestones.get("feuer",false): return result(false,"Ein warmes Feuer ist wichtig. Entdecke zuerst Feuer.")
	if not pay({"Früchte":3}): return result(false,"3 Früchte für das Kennenlernen nötig.")
	f.partner=true
	var female_v:bool=not bool(w.residents.founder.female)
	w.residents.partner=new_resident("Nia" if female_v else "Taro",female_v,int(w.day)-18,0)
	f.bond=1
	f.news="Ein neuer Mensch ist eingezogen."
	f.last_day=int(w.day)
	update_population()
	award("liebe")
	record_event("Liebe",w.residents.founder.name+" und "+w.residents.partner.name+" finden zueinander.")
	return result(true,"Dein Partner ist eingezogen! Beziehung 1/3.","collect")

func spend_time() -> Dictionary:
	var f: Dictionary=w.family
	if not f.partner: return result(false,"Lerne zuerst einen Partner kennen.")
	if f.bond>=3: return result(false,"Eure Beziehung ist bereits sehr innig.")
	if int(f.last_day)==int(w.day): return result(false,"Verbringt morgen wieder Zeit miteinander.")
	if not pay({"Früchte":1}): return result(false,"1 Frucht für ein gemeinsames Essen nötig.")
	f.bond=int(f.bond)+1
	sync_legacy_pair()
	f.last_day=int(w.day)
	f.news="Ihr habt einen schönen Tag zusammen verbracht."
	return result(true,"Gemeinsame Zeit · Beziehung %d/3."%int(f.bond),"collect")

func plan_baby() -> Dictionary:
	var f: Dictionary=w.family
	if not f.partner or int(f.bond)<3: return result(false,"Erst eine innige Beziehung (3/3) aufbauen.")
	if int(f.due)>=0: return result(false,"Ein Baby ist bereits unterwegs.")
	if resident_age("founder")>=ELDER_AGE or resident_age("partner")>=ELDER_AGE: return result(false,"Die beiden sind im Seniorenalter.")
	if f.home=="" or housing_capacity(pos(f.home))-housing_occupancy(pos(f.home))<1: return result(false,"Ein zusätzlicher Schlafplatz im gemeinsamen Zuhause fehlt.")
	if not creative() and not w.milestones.get("feuer",false): return result(false,"Ein warmes Feuer ist wichtig.")
	if not creative() and w.hunger_enabled and (int(w.residents.founder.hunger)>0 or int(w.residents.partner.hunger)>0): return result(false,"Die Eltern brauchen erst Nahrung.")
	if not pay({"Früchte":5,"Holz":2}): return result(false,"5 Früchte und 2 Holz für Vorräte und ein Kinderbett nötig.")
	f.due=int(w.day)+PREGNANCY_DAYS
	f.romance_at=int(w.tick)
	f.news="Ihr erwartet Nachwuchs!"
	award("nachwuchs")
	return result(true,"Ein kleines Wunder ist unterwegs! In 3 Spieltagen.","collect")

func move_grown_child(p: Vector2i) -> Dictionary:
	var f: Dictionary=w.family
	if f.home==key(p) or housing_capacity(p)<=housing_occupancy(p): return result(false,"Wähle ein anderes Zuhause mit einem freien Bett.")
	for child in f.children:
		if child.home=="" and int(w.day)-int(child.born)>=CHILD_GROW_DAYS:
			child.home=key(p)
			sync_residents()
			award("generation")
			return result(true,child.name+" zieht ins eigene Zuhause.","collect")
	return result(false,"Noch kein erwachsenes Kind bereit zum Ausziehen.")

func family_day() -> bool:
	var f: Dictionary=w.family
	if int(f.due)>=0 and int(w.day)>=int(f.due):
		var i=int(f.next_child)
		var female=(i%2==1)
		var names=["Mila","Finn","Lina","Noah","Maja","Ben","Ella","Tom"]
		var child_name: String=names[(i-1)%names.size()]+(" "+str(i) if i>names.size() else "")
		f.children.append({"id":i,"name":child_name,"female":female,"born":int(w.day),"home":""})
		f.next_child=i+1
		f.due=-1
		f.news=child_name+" ist geboren!"
		update_population()
		if w.residents.has("partner"): inherit_family("child:"+str(i),["founder","partner"])
		record_event("Geburt",child_name+" ist geboren!")
		award("geburt")
		return true
	for child in f.children:
		if int(w.day)-int(child.born)==CHILD_GROW_DAYS:
			f.news=child.name+" ist erwachsen und kann ausziehen oder mitarbeiten."
			return true
	return false

func family_status() -> String:
	var f: Dictionary=w.family
	var partner_id=romantic_partner("founder")
	if not f.partner and partner_id!="": return str(w.residents[partner_id].name)+" · "+social_status("founder",partner_id)+"\n"+str(adult_workers())+" Erwachsene im Dorf"
	var bed="Kein gemeinsames Zuhause gewählt"
	if f.home!="":
		var p=pos(f.home)
		bed="%d/%d Schlafplätze belegt"%[housing_occupancy(p),housing_capacity(p)]
	return "%s · Beziehung %d/3\n%s · %d Kinder (%d Erwachsene im Dorf)"%[("Partnerin" if bool(w.residents.partner.female) else "Partner")+" im Dorf" if f.partner else "Noch allein",int(f.bond),bed,f.children.size(),adult_workers()]


func new_world(mode: String, era: int, seed: int = 2070) -> void:
	w = {"version":3,"mode":mode,"era":clampi(era,0,8),"seed":seed,"day":1,"tick":0,"next":1,"res":{},"tiles":{},"plants":{},"animals":{},"milestones":{},"ach":{},"people":1,"research":0,"clothes":false,"job":false,"cursor":[0,0],"music":true,"effects":true,"nature":true,"crossPlant":"","crossAnimal":""}
	w.family=fresh_family()
	w.gen=2
	w.fences={}
	w.escape_enabled=true
	w.chatter_enabled=true
	w.escaped=0
	w.news=""
	w.news_id=0
	init_outdoors()
	init_residents()
	for r in data.RES: w.res[r]=0
	w.res.merge({"Holz":5,"Stein":4,"Früchte":5,"Metall":5 if era>=2 else 0,"Wissen":3 if era>=4 else 0},true)
	if era>0:
		w.milestones["werkzeug"]=true
		w.milestones["feuer"]=true
	for pair in [["beere",Vector2i(-2,0)],["apfel",Vector2i(2,-2)],["blume",Vector2i(0,2)]]:
		var p: Vector2i=pair[1]
		w.tiles[key(p)]={"terrain":"grass"}
		plant(pair[0],p,true,true)
	w.tiles[key(Vector2i(0,0))]={"terrain":"grass"}
	w.tiles[key(Vector2i(-1,-1))]={"terrain":"wood"}
	w.tiles[key(Vector2i(1,-1))]={"terrain":"rock"}

func key(p: Vector2i) -> String: return "%d,%d"%[p.x,p.y]
func pos(k: String) -> Vector2i:
	var a=k.split(",")
	return Vector2i(int(a[0]),int(a[1]))
func rand_at(p: Vector2i, salt: int=0) -> float:
	return float(abs(hash("%s:%s:%s"%[key(p),int(w.seed),salt]))%100000)/100000.0
func creative() -> bool: return w.mode=="creative"
# Das Grundgelände ist reine Rechnung aus Seed und Position – teuer (Hashes, Rauschen), aber
# unveränderlich. Es wird pro Welt zwischengespeichert; nur Höhlen hängen zusätzlich davon ab,
# ob dort Pflanzen oder Tiere stehen, das wird bei jedem Aufruf frisch geprüft.
var _ground_cache := {}
var _ground_cache_id := ""
func ground(p: Vector2i) -> String:
	var k=key(p)
	var t=w.tiles.get(k,{})
	if t.has("terrain"): return t.terrain
	var cid="%s:%s"%[w.get("seed",0),w.get("gen",1)]
	if cid!=_ground_cache_id:
		_ground_cache={}
		_ground_cache_id=cid
	var g=_ground_cache.get(p)
	if g==null:
		g=base_ground(p)
		_ground_cache[p]=g
	if g[0]=="cave":
		if not w.plants.has(k) and not w.animals.has(k): return "cave"
		return g[1]
	return g[0]
# [Gelände, Gelände falls die Höhle blockiert ist]
func base_ground(p: Vector2i) -> Array:
	if absf(p.x-(5+sin(p.y*.34)*2.0))<.76: return ["water","water"]
	var r=rand_at(p,1)
	var rest=base_land(p,r)
	if p==Vector2i(2,1) or (r>=.16 and r<.23 and rand_at(p,49)<.16): return ["cave",rest]
	return [rest,rest]
func base_land(p: Vector2i,r: float) -> String:
	if int(w.get("gen",1))>=2:
		# Welt-Generation 2: Wälder in Gruppen, offene Wiesen, Felsen in kleinen Nestern
		var f=smooth_noise(p,5.5,71)
		var dist=Vector2(p).length()
		if dist>3.2 and ((f>.60 and r<.86) or r<.035): return "wood"
		var stone=smooth_noise(p,4.0,83)
		if dist>2.2 and stone>.70 and rand_at(p,7)<.55: return "rock"
		if r<.22 and smooth_noise(p,3.0,91)>.52: return "wild"
		return "grass"
	return "wood" if r<.16 else "rock" if r<.23 else "wild" if r<.30 else "grass"
func corner_rand(c: Vector2i,salt: int) -> float:
	return float(abs(hash("%d:%d:%d:%d"%[c.x,c.y,int(w.seed),salt]))%100000)/100000.0
func smooth_noise(p: Vector2i,cell: float,salt: int) -> float:
	var q=Vector2(p)/cell
	var b=Vector2i(floori(q.x),floori(q.y))
	var f=q-Vector2(b)
	f=f*f*(Vector2(3,3)-2.0*f)
	var a=lerpf(corner_rand(b,salt),corner_rand(b+Vector2i(1,0),salt),f.x)
	var d=lerpf(corner_rand(b+Vector2i(0,1),salt),corner_rand(b+Vector2i(1,1),salt),f.x)
	return lerpf(a,d,f.y)
func tile(p: Vector2i) -> Dictionary: return w.tiles.get(key(p),{})
func building(p: Vector2i) -> String: return str(tile(p).get("build",""))
func building_level(p:Vector2i) -> int:
	var b=building(p)
	if b=="": return 1
	return clampi(int(tile(p).get("level",1)),1,1+data.UPGRADES.get(b,[]).size())

func upgrade_next(p:Vector2i) -> Dictionary:
	var levels:Array=data.UPGRADES.get(building(p),[])
	var idx=building_level(p)-1
	return levels[idx] if idx<levels.size() else {}

func building_name(p:Vector2i) -> String:
	var b=building(p)
	if b=="": return ""
	var level=building_level(p)
	return data.BUILD[b].name if level==1 else str(data.UPGRADES[b][level-2].name)

func building_art(p:Vector2i) -> String:
	var b=building(p)
	var level=building_level(p)
	if b=="friedhof": return ["grabfeld_1","grabfeld_2","grabfeld_3","grabfeld_3"][level-1]
	if b=="" or level==1: return str(data.BUILD.get(b,{}).get("art",b))
	var art:String=data.UPGRADES[b][level-2].art
	return b if art=="" else art

func upgrade_building(p:Vector2i) -> Dictionary:
	var next=upgrade_next(p)
	if next.is_empty(): return result(false,"Dieses Gebäude ist bereits vollständig ausgebaut oder hat keine Ausbaustufe.")
	if not creative() and int(w.era)<int(next.era): return result(false,"Der Ausbau ist ab "+str(data.ERAS[int(next.era)])+" möglich.")
	if w.construction.has(key(p)): return result(false,"Der Ausbau läuft bereits.")
	if int(next.get("duration",0))>0:
		return begin_construction(building(p),p,next,true)
	if not pay(next.cost): return result(false,"Es fehlen "+cost_text(next.cost)+".")
	var t=tile(p)
	var old_level=building_level(p)
	if t.has("facility") and int(t.facility.remaining)>0 and not t.facility.has("batch_amount"):
		t.facility.batch_amount=facility_spec(t).amount
	t.level=old_level+1
	if building(p)=="friedhof":
		assign_graves()
		if t.level>=3: award("friedhofgross")
	record_event("Ausbau",building_name(p)+" ist fertiggestellt.")
	award("ausbau")
	return result(true,building_name(p)+" · "+next.benefit,"build")

func facility_spec(t:Dictionary) -> Dictionary:
	var base:Dictionary=data.FACILITIES[t.build]
	var recipe=mining_recipe(t)
	if not recipe.is_empty(): base=recipe
	var level=clampi(int(t.get("level",1)),1,1+data.UPGRADES.get(t.build,[]).size())
	var f=base.duplicate()
	f.amount=int(base.amount)+(level-1)*ceili(float(base.amount)*.5)+int(tech_level("handwerk")/2.0)
	f.duration=maxi(2,int(base.duration)-level+1)
	f.capacity=30+15*(level-1)
	var syn=synergy(t)
	f.synergy=syn
	if not syn.is_empty(): f.amount=int(f.amount)+syn.size()
	return f

# Nachbarschaft lohnt sich: passende Gebäude/Gelände in der Nähe (2 Felder)
# geben je +1 Ertrag pro Charge. So wird die Planung des Dorfs wichtig.
const SYNERGY := {
	"wassermuehle":[["~water","Fluss direkt nebenan"]],
	"baeckerei":[["wassermuehle","Mühle in der Nähe"],["brunnen","Brunnen in der Nähe"]],
	"saegewerk":[["~wood","Wald in der Nähe"]],
	"raeucherei":[["~water","Fischwasser nebenan"],["meiler","Holzkohle vom Meiler"]],
	"gasthaus":[["markt","Marktplatz in der Nähe"],["baeckerei","Bäckerei in der Nähe"]],
	"werkstatt":[["saegewerk","Sägewerk liefert Bretter"],["lager","Lagerfeuer wärmt"]],
	"kompost":[["garten","Garten nebenan"],["acker","Acker nebenan"]],
	"trockenspeicher":[["acker","Acker nebenan"],["garten","Garten nebenan"]],
	"speicher":[["acker","Acker nebenan"]],
	"warenhaus":[["markt","Marktplatz in der Nähe"]],
	"kupferofen":[["meiler","Holzkohle vom Meiler"],["~rock","Felsen in der Nähe"]],
	"bronzegiesserei":[["meiler","Holzkohle vom Meiler"],["kupferofen","Kupferofen in der Nähe"]],
	"eisenschmiede":[["meiler","Holzkohle vom Meiler"],["werkstatt","Werkstatt in der Nähe"]],
	"aufbereitung":[["~rock","Felsen in der Nähe"]],
	"schule":[["brunnen","Dorfplatz mit Brunnen"]],
	"labor":[["schule","Schule in der Nähe"]],
	"lager":[["brunnen","Wasser vom Brunnen"]],
	"garten":[["brunnen","Brunnen zum Gießen"],["~water","Wasser nebenan"]],
	"fabrik":[["werkstatt","Werkstatt in der Nähe"]],
}
func synergy(t:Dictionary) -> Array:
	if not t.has("facility") or str(t.facility.get("at",""))=="": return []
	var a:=pos(str(t.facility.at))
	return synergy_at(str(t.build),a,footprint_size(a))
# Auch für die Vorschau beim Bauen: welche Nachbarschaftsboni hätte Gebäude k an Feld a?
func synergy_at(k:String,a:Vector2i,foot:int=1) -> Array:
	var out:Array=[]
	var rules:Array=SYNERGY.get(k,[])
	if rules.is_empty(): return out
	for rule in rules:
		var want:String=rule[0]
		var hit=false
		for y in range(a.y-2,a.y+foot+2):
			for x in range(a.x-2,a.x+foot+2):
				var q=Vector2i(x,y)
				if q.x>=a.x and q.x<a.x+foot and q.y>=a.y and q.y<a.y+foot: continue
				if want.begins_with("~"):
					if ground(q)==want.substr(1): hit=true
				elif building(plot_anchor(q) if occupied_plot(q) else q)==want: hit=true
				if hit: break
			if hit: break
		if hit: out.append(rule[1])
	return out

func season_factor(r:String) -> float:
	var season=season_index()
	var f=1.0
	if r in MARKET_FOOD: f=[1.15,0.8,0.85,1.4][season]
	if r in ["Getreide","Gemüse","Früchte"] and season==2: f=0.7
	if r in MARKET_FUEL: f=[1.0,0.85,1.15,1.5][season]
	if r=="Wintervorräte": f=[0.8,1.0,1.25,1.6][season]
	if r=="Wolle": f=[1.0,0.9,1.1,1.3][season]
	return f

func market_deals() -> Dictionary:
	var keys=MARKET_BASE.keys().filter(func(k):return market_known(k))
	if keys.size()<2: return {"deal":"","wanted":""}
	var a=posmod(int(w.day)*13+int(w.seed),keys.size())
	var b=posmod(int(w.day)*7+int(w.seed)*3+5,keys.size())
	if b==a: b=(a+1)%keys.size()
	return {"deal":keys[a],"wanted":keys[b]}

# Waren, die man in dieser Epoche schon kennt (sonst bleibt die Marktliste übersichtlich)
func market_known(r:String) -> bool:
	if creative(): return true
	if int(w.res.get(r,0))>0: return true
	if r in ["Holz","Stein","Früchte","Fleisch","Fische","Mahlzeiten","Feuerstein","Honig","Kräuter"]: return true
	if r in ["Getreide","Gemüse","Hülsenfrüchte","Wolle","Fasern","Wintervorräte"]: return int(w.era)>=1
	if r in ["Kupfererz","Kupfer","Zinnerz","Zinn","Bronze","Metall","Kohle","Holzkohle","Salz"]: return int(w.era)>=2
	if r in ["Eisenerz","Eisen","Werkzeuge"]: return int(w.era)>=3
	return int(w.era)>=5

func market_buy_price(r:String) -> int:
	if not MARKET_BASE.has(r): return 0
	var fluct=0.85+rand_at(Vector2i(int(w.day),r.hash()%997),41)*0.3
	var price=float(MARKET_BASE[r])*season_factor(r)*fluct
	if market_deals().deal==r: price*=0.6
	return maxi(1,int(round(price)))

func market_sell_price(r:String,market:Variant=null) -> int:
	if not MARKET_BASE.has(r): return 0
	var level=building_level(market) if market!=null and building(market)=="markt" else 1
	var spread=[0.55,0.65,0.75][clampi(level-1,0,2)]
	var price=float(market_buy_price(r))*spread
	if market_deals().deal==r: price=float(MARKET_BASE[r])*season_factor(r)*spread*0.8
	if market_deals().wanted==r: price*=1.6
	return maxi(1,int(round(price)))

func market_trend(r:String) -> String:
	var f=season_factor(r)
	if market_deals().deal==r: return "Angebot"
	if market_deals().wanted==r: return "gesucht"
	if f>=1.2: return "teuer"
	if f<=0.85: return "günstig"
	return ""

func market_sell(r:String,n:int,market:Variant=null) -> Dictionary:
	if not MARKET_BASE.has(r): return result(false,"Das kauft der Markt nicht.")
	n=mini(n,int(w.res.get(r,0)))
	if n<=0: return result(false,"Kein "+r+" im Lager.")
	var price=market_sell_price(r,market)
	pay({r:n})
	add("Münzen",price*n)
	w.market_earned=int(w.get("market_earned",0))+price*n
	award("markttag")
	if int(w.market_earned)>=200: award("kaufmann")
	mark("handel","tausch")
	return result(true,"%d %s verkauft · +%d Münzen."%[n,r,price*n],"coin")

func market_buy(r:String,n:int) -> Dictionary:
	if not MARKET_BASE.has(r): return result(false,"Das gibt es auf dem Markt nicht.")
	var price=market_buy_price(r)
	if not creative():
		var afford=int(int(w.res.get("Münzen",0))/price)
		n=mini(n,afford)
		if n<=0: return result(false,"%d Münzen nötig."%price)
		pay({"Münzen":price*n})
	add(r,n)
	award("markttag")
	mark("handel","tausch")
	return result(true,"%d %s gekauft · −%d Münzen."%[n,r,price*n],"collect")

# Händlerkarren: drei seltene Angebote, die nur während des Besuchs gelten
func trader_offers() -> Array:
	var offers:Array=[]
	var day=int(w.day)
	var rare=["Honig","Salz","Kräuter","Wolle","Werkzeuge","Kristalle","Gold","Fundstücke"].filter(func(r):return market_known(r) or int(w.era)>=2)
	if not rare.is_empty():
		var r:String=rare[posmod(day*3+int(w.seed),rare.size())]
		var amount=maxi(1,int(48/MARKET_BASE[r]))
		offers.append({"kind":"res","res":r,"amount":amount,"price":maxi(2,int(MARKET_BASE[r]*amount*0.7)),"sold":false})
	var animals=TRADER_ANIMALS.filter(func(k):return data.ANIMALS.has(k) and int(data.ANIMALS[k].era)<=int(w.era)+1)
	if not animals.is_empty():
		var k:String=animals[posmod(day*5+int(w.seed)*7,animals.size())]
		offers.append({"kind":"animal","type":k,"price":24+12*int(data.ANIMALS[k].era),"sold":false})
	var crops:Array=[]
	if w.has("seeds"):
		for c in data.CROPS:
			if crop_available(c): crops.append(c)
	if not crops.is_empty():
		var c:String=crops[posmod(day*11+int(w.seed),crops.size())]
		offers.append({"kind":"seed","crop":c,"amount":6,"price":10,"sold":false})
	return offers

func offer_text(o:Dictionary) -> String:
	match str(o.kind):
		"res": return "%d %s"%[int(o.amount),o.res]
		"animal": return str(data.ANIMALS[o.type].name)
		"seed": return "6× Saatgut "+str(data.CROPS[o.crop].name)
	return "?"

func buy_offer(i:int) -> Dictionary:
	if w.event.get("kind","")!="haendler" or not w.event.has("offers"): return result(false,"Gerade ist kein Händler im Dorf.")
	if i<0 or i>=w.event.offers.size(): return result(false,"Dieses Angebot gibt es nicht.")
	var o:Dictionary=w.event.offers[i]
	if o.sold: return result(false,"Schon verkauft.")
	if not creative() and int(w.res.get("Münzen",0))<int(o.price): return result(false,"%d Münzen nötig."%int(o.price))
	match str(o.kind):
		"res": add(o.res,int(o.amount))
		"seed": w.seeds[o.crop]=int(w.seeds.get(o.crop,0))+int(o.amount)
		"animal":
			var spot:Variant=empty_near(pos(w.event.place),true)
			if spot==null: return result(false,"Kein freier Platz für das Tier neben dem Händlerkarren.")
			w.animals[key(spot)]={"type":o.type,"trust":1,"generation":1,"skill":1+int(rand_at(spot,17)*3),"speed":1+int(rand_at(spot,18)*3),"lastBreed":-1}
			reset_animal(w.animals[key(spot)],spot)
			mark("tier","tier")
	if not creative(): pay({"Münzen":int(o.price)})
	o.sold=true
	award("haendler")
	record_event("Handel","Vom Händlerkarren gekauft: "+offer_text(o)+".")
	return result(true,offer_text(o)+" gekauft!","collect")

func trade_terms(market:Variant=null) -> Array[int]:
	if market!=null and building(market)=="markt":
		match building_level(market):
			2: return [2,2]
			3: return [1,1]
	return [3,2]

func rest_bench(p:Vector2i) -> Dictionary:
	if building(p)!="sitzbank": return result(false,"Wähle eine Holzbank.")
	if int(w.last_rest_day)==int(w.day): return result(false,"Du hast heute bereits eine Pause gemacht.")
	w.last_rest_day=int(w.day)
	var r:Dictionary=w.residents.founder
	r.energy=mini(100,int(r.energy)+20)
	r.mood=mini(100,int(r.mood)+12)
	award("ruhen")
	return result(true,"Eine gemütliche Pause · Energie und Stimmung erholt.","collect")

func comfort_day() -> void:
	for id in w.residents:
		var home=resident_home(id)
		if home=="": continue
		var center=pos(home)
		var bonus=0
		for y in range(-2,3):
			for x in range(-2,3):
				var q=center+Vector2i(x,y)
				var b=building(q)
				if data.BUILD.get(b,{}).get("decor",false): bonus+=1
				if b=="friedhof" and building_level(q)>1: bonus+=building_level(q)-1
		if bonus>0: w.residents[id].mood=mini(100,int(w.residents[id].mood)+mini(4,bonus))

# The lighting cycle is intentionally much longer than a game day.
# This keeps the relaxing visual phase independent of the aging simulation.
func sky_phase() -> float:
	if w.light_mode=="day": return 0.0
	if w.light_mode=="night": return 135.0
	return fposmod(float(w.sky_clock),180.0)

func sky_label() -> String:
	var t=sky_phase()
	return "Tag" if t<90.0 else ("Abend" if t<115.0 else ("Nacht" if t<150.0 else "Morgen"))

func night_amount() -> float:
	var t=sky_phase()
	if t<90.0: return 0.0
	if t<115.0: return smoothstep(90.0,115.0,t)
	if t<150.0: return 1.0
	return 1.0-smoothstep(150.0,180.0,t)

func tile_free(p: Vector2i) -> bool: return not occupied_plot(p) and ground(p)!="water" and building(p)=="" and not w.plants.has(key(p)) and animal_key_at(p)=="" and ground(p) not in ["wood","rock","cave"]
func result(success: bool, msg: String, sound: String="click") -> Dictionary: return {"ok":success,"message":msg,"sound":sound}
func add(r: String, n: int) -> void:
	w.res[r]=int(w.res.get(r,0))+n
	if n>0 and w.has("quest_counts"): w.quest_counts[r]=int(w.quest_counts.get(r,0))+n
func can_pay(c: Dictionary) -> bool:
	if creative(): return true
	for r in c:
		if int(w.res.get(r,0))<int(c[r]): return false
	return true
func pay(c: Dictionary) -> bool:
	if not can_pay(c): return false
	if not creative():
		for r in c: add(r,-int(c[r]))
	return true
func cost_text(c: Dictionary) -> String:
	if creative() or c.is_empty(): return "kostenlos"
	var parts=PackedStringArray()
	for r in c: parts.append("%d %s"%[int(c[r]),r])
	return " + ".join(parts)
func award(a: String) -> void:
	if not w.ach.has(a):
		w.ach[a]=int(w.day)
		if not a.begins_with("tech_"): tech_gain(2,false)
		if data.ACH.has(a) and w.has("chronicle"): record_event("Errungenschaft",str(data.ACH[a]))
func mark(k: String, a: String="") -> void:
	w.milestones[k]=true
	if a!="": award(a)
func place(k: String,p: Vector2i) -> Dictionary:
	var b=data.BUILD[k]
	if b.get("wonder",false) and PROG.wonder_built(self,k): return result(false,str(b.name)+" gibt es bereits – jedes Wunder nur einmal.")
	if (b.get("period_light",false) or b.get("period_build",false)) and int(w.era)<int(b.era): return result(false,"Dieses Bauwerk ist erst ab "+str(data.ERAS[int(b.era)])+" verfügbar.")
	if not farm_build_allowed(k): return result(false,"Erforsche zuerst "+tech_name(str(b.tech))+".")
	if w.fences.has(key(p)): return result(false,"Entferne zuerst den Zaun.")
	if not creative() and (w.era<b.era or (b.has("need") and not w.milestones.get(b.need,false))): return result(false,"Dafür fehlt noch eine Entdeckung.")
	if k in ["hoehle","bergwerk"]:
		if ground(p)!="cave" or building(p)!="" or w.plants.has(key(p)) or w.animals.has(key(p)): return result(false,"Suche einen natürlichen Höhleneingang.")
	elif (not tile_free(p) and not (ground(p)=="water" and b.get("water",false) and building(p)=="")) or ((ground(p)=="water")!=bool(b.get("water",false))):
		return result(false,"Nicht der richtige freie Bauplatz.")
	if k=="wassermuehle":
		var water_near=false
		for y in range(-1,3):
			for x in range(-1,3):
				if ground(p+Vector2i(x,y))=="water": water_near=true
		if not water_near: return result(false,"Die Wassermühle braucht ein 2×2-Grundstück am Fluss.")
	if int(b.get("duration",0))>0: return begin_construction(k,p,b,false)
	if not pay(b.cost): return result(false,"Es fehlen Rohstoffe: "+cost_text(b.cost))
	return finish_place(k,p)

func finish_place(k:String,p:Vector2i) -> Dictionary:
	var b:Dictionary=data.BUILD[k]
	w.tiles[key(p)]={"terrain":ground(p),"build":k}
	if k in ["acker","gewaechshaus"]:
		init_field(p);award("feldgebaut")
		if k=="gewaechshaus": award("glasgarten")
	if k=="regenfass": w.tiles[key(p)].water=0
	if k=="bergwerk":
		cave_map(p,1);award("mine_built")
	if k=="garten": w.tiles[key(p)].garden_ready=int(w.tick)+8
	if k=="friedhof": assign_graves();award("friedhof")
	if b.get("decor",false): award("dorfkunst")
	if b.get("wonder",false): w.tiles[key(p)].stage=1;record_event("Wunder",str(b.name)+": das Fundament steht.")
	if b.get("period_light",false): award("licht")
	if data.FACILITIES.has(k): w.tiles[key(p)].facility={"active":false,"remaining":0,"stock":0}
	if HOUSING.has(k):
		mark("heim","heim")
		if w.family.home=="": home_here(p)
		if k=="hoehle": award("hoehle")
	if not w.ach.has("bauen") and w.tiles.values().filter(func(t):return t.has("build")).size()>=5: award("bauen")
	return result(true,b.name+(" bezogen!" if k=="hoehle" else " gebaut!"),"build")
func gather(p: Vector2i) -> Dictionary:
	if w.plants.has(key(p)): return harvest(p)
	if occupied_plot(p) or building(p)!="" or ground(p) in ["water","cave"]: return result(false,"Hier kannst du nichts sammeln.")
	var g=ground(p)
	var r="Holz" if g=="wood" else "Stein" if g=="rock" else "Früchte"
	var n=3 if g!="grass" else 1
	add(r,n)
	tech_gain(1)
	if g in ["wood","rock"]: w.tiles[key(p)]={"terrain":"grass"}
	return result(true,"+%d %s gesammelt."%[n,r],"chop" if g=="wood" else "mine" if g=="rock" else "harvest")
func remove(p: Vector2i) -> Dictionary:
	var t=tile(p)
	if w.construction.has(key(p)): return cancel_construction(p)
	if animal_key_at(p)!="": return result(false,"Tiere werden nicht entfernt.")
	if w.plants.erase(key(p)): return result(true,"Pflanze entfernt.")
	if t.has("build"):
		if t.build=="friedhof" and cemetery_count(p)>0: return result(false,"Belegte Gräber bleiben als Erinnerung erhalten.")
		if HOUSING.has(t.build) and housing_occupancy(p)>0: return result(false,"Dieses Zuhause ist bewohnt. Erst umziehen.")
		if t.has("facility"):
			var output:String=facility_spec(t).output
			add(output,int(t.facility.stock))
			if data.MINING_RECIPES.has(t.build): mining_output(output,int(t.facility.stock))
		w.fields.erase(key(p))
		w.tiles[key(p)]={"terrain":t.terrain}
		for cell in w.footprints.keys():
			if w.footprints[cell]==key(p): w.footprints.erase(cell)
		return result(true,"Gebäude entfernt.")
	return result(false,"Hier steht nichts.")
func landscape(p: Vector2i,g: String) -> Dictionary:
	if occupied_plot(p) or not creative() or building(p)!="" or w.plants.has(key(p)) or animal_key_at(p)!="" or w.fences.has(key(p)): return result(false,"Bitte ein freies Feld wählen.")
	w.tiles[key(p)]={"terrain":g}
	return result(true,"Landschaft gestaltet.")
func learn(k: String) -> Dictionary:
	if k=="werkzeug":
		if w.milestones.get(k,false): return result(false,"Steinwerkzeug ist bekannt.")
		if not pay({"Holz":1,"Stein":2}): return result(false,"1 Holz und 2 Stein nötig.")
		mark(k,k)
	elif k=="feuer":
		if w.milestones.get(k,false): return result(false,"Feuer ist bekannt.")
		if not creative() and not w.milestones.get("werkzeug",false): return result(false,"Lerne zuerst Steinwerkzeug.")
		if not pay({"Holz":2,"Stein":1}): return result(false,"2 Holz und 1 Stein nötig.")
		mark(k,"funke")
	elif k=="metall":
		if not creative() and w.era<2: return result(false,"Metall ab Bronzezeit.")
		if not pay({"Kupfererz":2,"Holz":1}): return result(false,"2 Kupfererz aus der Höhle und 1 Holz nötig. Alternativ einen Schmelzofen betreiben.")
		add("Kupfer",2)
		mining_output("Kupfer",2)
		mark(k)
	return result(true, data.TASK[k]+" – geschafft!", "fire" if k=="feuer" else "collect")
func plant(k: String,p: Vector2i,initial: bool=false,mature: bool=false,traits: Dictionary={}) -> Dictionary:
	if occupied_plot(p): return result(false,"Dieses Feld ist bebaut oder reserviert.")
	var d=data.PLANTS[k]
	if not initial and not creative() and w.era<d.era: return result(false,"Noch nicht entdeckt.")
	if not tile_free(p) or w.fences.has(key(p)): return result(false,"Du brauchst freie Erde ohne Zaun.")
	if not initial and not pay({"Früchte":1}): return result(false,"1 Frucht für Saatgut nötig.")
	if traits.is_empty(): traits={"yield":1+int(rand_at(p,8)*3),"vigor":1+int(rand_at(p,9)*3),"color":d.color}
	w.plants[key(p)]={"type":k,"growth":100 if mature else 12,"traits":traits.duplicate(true),"generation":1}
	if k=="weizen": mark("anbau")
	return result(true,d.name+" gepflanzt.","build")
func harvest(p: Vector2i) -> Dictionary:
	var a=w.plants.get(key(p),{})
	if a.is_empty() or a.growth<100: return result(false,"Die Pflanze wächst noch.")
	var d=data.PLANTS[a.type]
	var n=int(d.base)+int(a.traits.yield)
	add(d.fruit,n)
	a.growth=40
	tech_gain(1)
	mark("ernten","ernten")
	return result(true,"+%d %s geerntet."%[n,d.fruit],"harvest")
func pet(k: String,p: Vector2i) -> Dictionary:
	if occupied_plot(p): return result(false,"Dieses Feld ist bebaut oder reserviert.")
	var d=data.ANIMALS[k]
	if not creative() and w.era<d.era: return result(false,"Tier erst in späterer Epoche.")
	if not tile_free(p): return result(false,"Suche ein freies Landfeld.")
	if not pay({"Früchte":2}): return result(false,"2 Früchte nötig.")
	w.animals[key(p)]={"type":k,"trust":1,"generation":1,"skill":1+int(rand_at(p,17)*3),"speed":1+int(rand_at(p,18)*3),"lastBreed":-1}
	reset_animal(w.animals[key(p)],p)
	mark("tier","tier")
	if k=="biene": award("biene")
	return result(true,d.name+" ist jetzt dein Freund.","collect")
func train(p: Vector2i) -> Dictionary:
	var k=animal_key_at(p)
	var a=w.animals.get(k,{})
	if a.is_empty(): return result(false,"Wähle zuerst ein Tier.")
	if a.trust>=3: return result(false,"Schon trainiert.")
	if not pay({"Früchte":1}): return result(false,"Eine Frucht nötig.")
	a.trust=int(a.trust)+1
	if a.trust>=3:
		award("train")
		if dog_loyal(a):
			a.escape_at=-1
			award("treuer_hund")
			return result(true,"Vertrauen 3/3 · Dein Hund bleibt auch ohne Zaun!","collect")
	return result(true,"Vertrauen %d/3"%int(a.trust),"collect")
func empty_near(p: Vector2i,animal: bool=false) -> Variant:
	if animal:
		# Prefer a free fenced pen for newborn animals when available nearby.
		for fk in w.fences:
			var q=pos(fk)
			if q.distance_to(p)<=5.1 and tile_free(q): return q
	for r in range(1,6):
		for x in range(-r,r+1):
			for y in range(-r,r+1):
				if maxi(absi(x),absi(y))==r and tile_free(p+Vector2i(x,y)) and (animal or not w.fences.has(key(p+Vector2i(x,y)))): return p+Vector2i(x,y)
	return null
func cross(p: Vector2i, animal: bool) -> Dictionary:
	if not creative() and w.era<1: return result(false,"Ab der Jungsteinzeit.")
	var collection=w.animals if animal else w.plants
	var slot="crossAnimal" if animal else "crossPlant"
	var k=animal_key_at(p) if animal else key(p)
	var a=collection.get(k,{})
	if a.is_empty(): return result(false,"Erst ein Lebewesen auswählen.")
	var b=collection.get(w[slot],{})
	if b.is_empty() or k==w[slot] or a.type!=b.type:
		w[slot]=k
		return result(true,"Erstes Exemplar gewählt. Wähle ein zweites derselben Art.")
	if animal and (a.trust<2 or b.trust<2 or a.lastBreed==w.day or b.lastBreed==w.day): return result(false,"Beide brauchen Vertrauen 2 und Ruhe bis morgen.")
	if not animal and (a.growth<100 or b.growth<100): return result(false,"Beide Pflanzen müssen reif sein.")
	var dst=empty_near(pos(k),animal)
	if dst==null: return result(false,"Kein Platz für Nachwuchs.")
	if not pay({"Früchte":3 if animal else 2}): return result(false,"Nicht genug Früchte.")
	var baby=a.duplicate(true)
	baby.generation=maxi(int(a.generation),int(b.generation))+1
	if animal:
		baby.trust=1
		baby.lastBreed=-1
		reset_animal(baby,dst)
		baby.skill=clampi(roundi((a.skill+b.skill)/2.0+rand_at(dst,21)-.5),1,5)
		baby.speed=clampi(roundi((a.speed+b.speed)/2.0+rand_at(dst,22)-.5),1,5)
		a.lastBreed=w.day
		b.lastBreed=w.day
		award("zucht")
	else:
		baby.growth=12
		baby.traits.yield=clampi(roundi((a.traits.yield+b.traits.yield)/2.0+rand_at(dst,23)-.5),1,5)
		baby.traits.vigor=clampi(roundi((a.traits.vigor+b.traits.vigor)/2.0+rand_at(dst,24)-.5),1,5)
		baby.traits.color=Color(a.traits.color).lerp(Color(b.traits.color),.5).to_html(false)
		award("kreuz")
	collection[key(dst)]=baby
	w[slot]=""
	return result(true,"Nachwuchs! Generation %d"%int(baby.generation),"collect")
func facility_toggle(p: Vector2i) -> Dictionary:
	var t=tile(p)
	if not t.has("facility"): return result(false,"Keine Produktion.")
	var f=t.facility
	if f.active:
		if data.MINING_RECIPES.has(t.build) and int(f.remaining)>0:
			f.stop_after=not bool(f.get("stop_after",false))
			return result(true,"Letzte Charge wird beendet, dann stoppt die Produktion." if f.stop_after else "Produktion läuft weiter.")
		f.active=false
		return result(true,"Produktion pausiert.")
	var workers=0
	for v in w.tiles.values():
		if v!=t and v.has("facility") and (v.facility.active or v.facility.remaining>0): workers+=1
	if not creative() and workers>=adult_workers() and f.remaining<=0: return result(false,"Ein freier erwachsener Bewohner fehlt. Vergrößere deine Familie.")
	f.active=true
	f.stop_after=false
	return result(true,"Produktion gestartet.","factory")
func collect(p: Vector2i) -> Dictionary:
	var t=tile(p)
	if not t.has("facility") or t.facility.stock<=0: return result(false,"Lager ist noch leer.")
	var r=facility_spec(t).output
	var n=int(t.facility.stock)
	add(r,n)
	if data.MINING_RECIPES.has(t.build): mining_output(r,n)
	t.facility.stock=0
	return result(true,"+%d %s aus dem Lager."%[n,r],"collect")
func trade(a: String,b: String,market:Variant=null) -> Dictionary:
	if a==b: return result(false,"Zwei verschiedene Rohstoffe auswählen.")
	var terms=trade_terms(market)
	if not pay({a:terms[0]}): return result(false,"%d %s nötig."%[terms[0],a])
	add(b,terms[1])
	mark("handel","tausch")
	return result(true,"%d %s gegen %d %s getauscht."%[terms[0],a,terms[1],b],"collect")
func research() -> Dictionary:
	if not creative() and w.era<4: return result(false,"Forschung ab Antike.")
	if not pay({"Holz":2,"Stein":2}): return result(false,"2 Holz und 2 Stein nötig.")
	add("Wissen",2)
	tech_gain(4)
	w.research=int(w.research)+1
	mark("forschung","forschung")
	return result(true,"+2 Wissen. Forschung abgeschlossen!","collect")
func clothing() -> Dictionary:
	if not creative() and w.era<7: return result(false,"Ab der Moderne.")
	if w.clothes: return result(false,"Kleidung bereits vorhanden.")
	if not pay({"Wolle":2}): return result(false,"2 Wolle nötig.")
	w.clothes=true
	return result(true,"Passende Kleidung gefunden.","collect")
func job() -> Dictionary:
	if not creative() and w.era<7: return result(false,"Ab der Moderne.")
	if not w.clothes: return result(false,"Erst Kleidung besorgen.")
	w.job=true
	mark("beruf","job")
	return result(true,"Bewerbung erfolgreich. Münzen pro Spieltag!","collect")
func remaining() -> PackedStringArray:
	var out=PackedStringArray()
	for k in data.MILE[int(w.era)]:
		if not w.milestones.get(k,false): out.append(data.TASK[k])
	return out
func load_edition() -> void:
	var raw=FileAccess.get_file_as_string("res://edition.json")
	if raw.is_empty(): return
	var e=JSON.parse_string(raw)
	if e is Dictionary:
		edition=str(e.get("edition","midnox"))
		beta=bool(e.get("beta",false))

func full_version() -> bool:
	return edition=="midnox" or entitled or beta

func era_locked(era:int) -> bool:
	return not full_version() and era>=FREE_ERAS

func advance() -> Dictionary:
	if w.era>=8: return result(false,"Du bist bereits in der Zukunft.")
	if era_locked(int(w.era)+1): return result(false,"Die "+str(data.ERAS[int(w.era)+1])+" gehört zur Vollversion.")
	var rem=remaining()
	if not creative() and not rem.is_empty(): return result(false,"Noch offen: "+", ".join(rem))
	var need:=PROG.era_requirement(int(w.era))
	if not creative() and PROG.level(self)<need: return result(false,"Erreiche zuerst Dorfstufe %d (jetzt %d) – baue mehr und vielfältiger."%[need,PROG.level(self)])
	w.era=int(w.era)+1
	for k in ["heim","handel","metall","forschung","beruf"]: w.milestones[k]=false
	award("epoche")
	record_event("Zeitalter","Willkommen in der "+str(data.ERAS[int(w.era)])+".")
	return result(true,"Willkommen: "+data.ERAS[int(w.era)],"collect")
func nearby(p: Vector2i,k: String,r: int) -> bool:
	for a in w.animals:
		var q=animal_position(a)
		if w.animals[a].type==k and absi(p.x-q.x)+absi(p.y-q.y)<=r: return true
	return false
func tick() -> bool:
	w.tick=int(w.tick)+1
	w.sky_clock=(int(w.sky_clock)+1)%180
	var changed=false
	var day_changed=int(w.tick)%12==0
	if day_changed:
		w.day=int(w.day)+1
		if food_day(): changed=true
		if w.job: add("Münzen",3)
		if family_day(): changed=true
		if life_day(): changed=true
		if auto_relationship_day(): changed=true
		if resident_day(): changed=true
		if wish_day(): changed=true
		comfort_day()
		if not creative(): PROG.wonder_day(self)
	if construction_tick(): changed=true
	if farm_tick(day_changed): changed=true
	if move_animals(day_changed): changed=true
	if wildlife_tick(): changed=true
	if resident_work(): changed=true
	if insect_tick(): changed=true
	if int(w.tick)%3==0 and check_wishes(): changed=true
	if fishing_ready() and int(w.fishing.ready)==int(w.tick): animal_news("Ein Fisch beißt an! Öffne Angeln und hole ihn ein.")
	for tk in w.tiles.keys():
		var t=w.tiles[tk]
		if not t.has("facility"): continue
		t.facility.at=tk
		if not t.facility.active: continue
		var f=t.facility
		var d=facility_spec(t)
		if f.remaining==0:
			if f.stock+d.amount>d.capacity or not pay(d.input): continue
			f.remaining=int(d.duration)
			f.batch_amount=int(d.amount)
		f.remaining=int(f.remaining)-1
		if f.remaining==0:
			f.stock=int(f.stock)+int(f.get("batch_amount",d.amount))
			f.erase("batch_amount")
			if f.get("stop_after",false): f.active=false;f.stop_after=false
			if d.output=="Wissen": mark("forschung","forschung")
			if d.output=="Wintervorräte": award("wintervorrat")
	for k in w.plants.keys():
		var a=w.plants[k]
		var before=int(a.growth)
		a.growth=mini(100,before+maxi(1,2+int(a.traits.vigor)+weather_growth_bonus())+(3 if nearby(pos(k),"biene",5) else 0)+(2 if insect_near(pos(k),"schmetterling") or insect_near(pos(k),"marienkaefer") else 0))
		if (before<100 and a.growth==100) or int(before/25.0)!=int(a.growth/25.0): changed=true
		if w.nature and a.growth==100 and int(w.tick)%12==0 and (nearby(pos(k),"biene",5) or nearby(pos(k),"vogel",5) or insect_near(pos(k),"schmetterling",3,true) or insect_near(pos(k),"heuschrecke",3,true)) and rand_at(pos(k),int(w.tick))<.25:
			var dst=empty_near(pos(k))
			if dst!=null and w.plants.size()<1500:
				plant(a.type,dst,true,false,a.traits)
				w.plants[key(dst)].generation=int(a.generation)+1
				award("wachsen")
				changed=true
	if int(w.tick)%4==0:
		for k in w.animals:
			var a=w.animals[k]
			if a.trust<3 or int(a.escape_at)>=0: continue
			if a.type=="affe":
				var found=false
				for pk in w.plants:
					var p=w.plants[pk]
					if data.PLANTS[p.type].kind=="tree" and p.growth>=100 and animal_position(k).distance_to(pos(pk))<=6.0:
						p.growth=55
						found=true
						changed=true
						break
				if not found: continue
			add(data.ANIMALS[a.type].resource,int(a.skill))
	return changed
# Abenteuer (Entdecken) und Endlos-Bauen haben getrennte Spielstände.
const MAIN_SLOT := "user://tiny-city-3d.json"
const ENDLESS_SLOT := "user://tiny-city-endless.json"
func slot() -> String: return ENDLESS_SLOT if creative() else MAIN_SLOT
func set_era(era:int) -> Dictionary:
	if not creative(): return result(false,"Epochen frei wählen geht nur im Endlos-Bauen.")
	if era_locked(era): return result(false,"Diese Epoche gehört zur Vollversion.")
	w.era=clampi(era,0,data.ERAS.size()-1)
	return result(true,"Epoche: "+str(data.ERAS[int(w.era)]),"build")
func save_game(path: String="") -> Error:
	if path=="": path=slot()
	var f=FileAccess.open(path+".tmp",FileAccess.WRITE)
	if f==null: return FileAccess.get_open_error()
	f.store_string(JSON.stringify(w))
	f.close()
	var err=DirAccess.rename_absolute(ProjectSettings.globalize_path(path+".tmp"),ProjectSettings.globalize_path(path))
	if err==OK: rotate_backups(path)
	return err
# Sicherungskopien: alle 5 Minuten Spielzeit eine, die letzten 3 bleiben (…-sicherung1 ist die neueste)
var _last_backup_ms := -10000000
func backup_path(path: String,i: int) -> String: return path.trim_suffix(".json")+"-sicherung%d.json"%i
func rotate_backups(path: String,force: bool=false) -> void:
	if not force and Time.get_ticks_msec()-_last_backup_ms<300000: return
	_last_backup_ms=Time.get_ticks_msec()
	var g=func(p): return ProjectSettings.globalize_path(p)
	for i in range(3,1,-1):
		if FileAccess.file_exists(backup_path(path,i-1)): DirAccess.rename_absolute(g.call(backup_path(path,i-1)),g.call(backup_path(path,i)))
	DirAccess.copy_absolute(g.call(path),g.call(backup_path(path,1)))
func backups(path: String) -> Array:
	var out=[]
	for i in range(1,4):
		var b=backup_path(path,i)
		if FileAccess.file_exists(b):
			var v=JSON.parse_string(FileAccess.get_file_as_string(b))
			if v is Dictionary and v.get("version")==3: out.append({"path":b,"day":int(v.get("day",1)),"era":int(v.get("era",0)),"mode":str(v.get("mode","")),"time":FileAccess.get_modified_time(b)})
	return out
# Hauptspielstand kaputt? Dann automatisch die neueste lesbare Sicherung nehmen.
func load_with_backup(path: String) -> bool:
	if load_game(path): return true
	if not FileAccess.file_exists(path): return false
	for b in backups(path):
		if load_game(b.path):
			w.news="Der Spielstand war beschädigt – die Sicherung von Tag %d wurde geladen."%int(b.day)
			w.news_id=int(w.get("news_id",0))+1
			return true
	return false
func load_game(path: String=MAIN_SLOT) -> bool:
	if not FileAccess.file_exists(path): return false
	var v=JSON.parse_string(FileAccess.get_file_as_string(path))
	if not v is Dictionary or v.get("version")!=3: return false
	# Alte Freies-Bauen-Welt im Hauptspeicher: in den eigenen Endlos-Speicher umziehen
	if path==MAIN_SLOT and str(v.get("mode",""))=="creative" and not FileAccess.file_exists(ENDLESS_SLOT):
		DirAccess.rename_absolute(ProjectSettings.globalize_path(MAIN_SLOT),ProjectSettings.globalize_path(ENDLESS_SLOT))
	for k in ["res","tiles","plants","animals","milestones","ach","era","cursor","music","effects","mode","day","tick","seed","people","job","clothes","nature","crossPlant","crossAnimal"]:
		if not v.has(k): return false
	w=v
	# 0.4 worlds keep everything, including the number of existing residents.
	if not w.has("family"):
		w.family=fresh_family(int(w.people)-1)
		for k in w.tiles:
			var t=w.tiles[k]
			if HOUSING.has(t.get("build","")):
				w.family.home=k
				break
	if not w.has("fences"): w.fences={}
	if not w.has("escape_enabled"): w.escape_enabled=true
	if not w.has("chatter_enabled"): w.chatter_enabled=true
	if not w.has("escaped"): w.escaped=0
	if not w.has("news"): w.news=""
	if not w.has("news_id"): w.news_id=0
	init_outdoors()
	init_residents()
	migrate_lighting()
	migrate_lifespans()
	assign_graves()
	if not w.family.has("romance_at"): w.family.romance_at=-1
	for k in w.animals:
		if not w.animals[k].has("position"): reset_animal(w.animals[k],pos(k),OLD_ANIMAL_GRACE_DAYS)
	update_population()
	return true

# Survival and construction are saved separately from the original small-building rules.
func food_stock() -> int:
	var total=0
	for k in ["Mahlzeiten","Früchte","Getreide","Fische","Honig","Gemüse","Hülsenfrüchte","Wintervorräte"]: total+=int(w.res.get(k,0))
	for t in w.tiles.values():
		if t.has("facility") and data.FACILITIES[t.build].output in ["Mahlzeiten","Wintervorräte"]: total+=int(t.facility.stock)
	return total

func consume_food() -> bool:
	if creative(): return true
	var foods=["Mahlzeiten","Fische","Früchte","Gemüse","Hülsenfrüchte","Getreide","Honig"]
	if season_index()==3: foods.push_front("Wintervorräte")
	else: foods.append("Wintervorräte")
	for k in foods:
		if int(w.res.get(k,0))>0:
			add(k,-1)
			return true
	# Anyone can eat a finished meal directly from the communal kitchen.
	for t in w.tiles.values():
		if t.has("facility") and data.FACILITIES[t.build].output in ["Mahlzeiten","Wintervorräte"] and int(t.facility.stock)>0:
			t.facility.stock=int(t.facility.stock)-1
			return true
	return false

func food_day() -> bool:
	if creative() or not w.hunger_enabled or int(w.day)<int(w.food_next): return false
	w.food_next=int(w.day)+3
	var missing=0
	# Children and hungry inhabitants are served first; stock is shared.
	var ids=w.residents.keys()
	ids.sort_custom(func(a,b):return int(w.residents[a].hunger)+(100 if resident_stage(a)=="Kind" else 0)>int(w.residents[b].hunger)+(100 if resident_stage(b)=="Kind" else 0))
	for id in ids:
		var r:Dictionary=w.residents[id]
		if consume_food():
			r.hunger=maxi(0,int(r.hunger)-40)
			r.energy=mini(100,int(r.energy)+8)
		else:
			# Schonzeit für Einsteiger: in den ersten 12 Spieltagen stirbt niemand an Hunger
			r.hunger=mini(75 if int(w.day)<12 else 100,int(r.hunger)+25)
			r.energy=maxi(10,int(r.energy)-12)
			r.mood=maxi(0,int(r.mood)-8)
			missing+=1
	if missing>0:
		animal_news("Nahrung fehlt für %d Bewohner! Ernten, angeln, jagen oder kochen – sonst werden sie schwach."%missing)
		w.news_hold=int(w.tick)+45
	else: award("versorgung")
	return true

func cook_meat(p:Vector2i) -> Dictionary:
	if building(p) not in ["lager","gasthaus","raeucherei","baeckerei"]: return result(false,"Wähle eine Küche oder Kochstelle.")
	if not pay({"Fleisch":1,"Holz":1}): return result(false,"1 Fleisch und 1 Holz nötig.")
	var n=3+building_level(p)
	add("Mahlzeiten",n)
	award("fleischmahl")
	return result(true,"Fleisch zubereitet · +%d Mahlzeiten."%n,"fire")

func weapon_name() -> String:
	var index=int(w.hunt_weapon)
	return str(WEAPONS[index].name) if index>=0 and index<WEAPONS.size() else "Keine Jagdwaffe"

func craft_weapon(index:int) -> Dictionary:
	if index<0 or index>=WEAPONS.size(): return result(false,"Unbekannte Jagdwaffe.")
	var d:Dictionary=WEAPONS[index]
	if int(w.era)<int(d.era): return result(false,"Erst in "+str(data.ERAS[d.era])+" verfügbar.")
	if not creative() and not w.milestones.get("werkzeug",false): return result(false,"Entdecke zuerst Steinwerkzeug.")
	if index in w.weapons:
		w.hunt_weapon=index
		return result(true,weapon_name()+" ausgerüstet.")
	if not pay(d.cost): return result(false,"Es fehlen "+cost_text(d.cost)+".")
	w.weapons.append(index)
	w.hunt_weapon=index
	return result(true,weapon_name()+" hergestellt.","build")

func hunt_wildlife(p:Vector2i) -> Dictionary:
	if not wild_near(p): return result(false,"In deiner Nähe ist kein Wildtier.")
	var kind:String=w.wildlife.kind
	if not GAME_MEAT.has(kind): return result(false,"Dieses Tier wird nur beobachtet oder verscheucht.")
	var index=int(w.hunt_weapon)
	if index<0 or index>=WEAPONS.size(): return result(false,"Stelle im Jagdmenü eine Jagdwaffe her.")
	if int(WEAPONS[index].power)<int(GAME_POWER[kind]): return result(false,"Für dieses große Wild ist eine stärkere Jagdwaffe nötig.")
	if kind in ["auerochse","mammut"] and not creative() and adult_workers()<2: return result(false,"Für dieses große Wild brauchst du zwei erwachsene Dorfbewohner.")
	var meat=int(GAME_MEAT[kind])
	w.wildlife={}
	w.wildlife_next=int(w.tick)+12
	add("Fleisch",meat)
	award("jagd")
	record_event("Jagd",str(WILD_NAMES[kind])+" · "+str(meat)+" Fleisch für das Dorf.")
	return result(true,"Erfolgreiche Jagd · +%d Fleisch. An der Kochstelle zubereiten."%meat,"collect")

func discover_love() -> Dictionary:
	if w.milestones.get("liebeswissen",false): return result(false,"Die Sprache der Liebe ist bereits bekannt.")
	if not creative() and not w.milestones.get("feuer",false): return result(false,"Entdecke zuerst Feuer und ein gemeinsames Zuhause.")
	if not pay({"Früchte":2}): return result(false,"2 Früchte für gemeinsame Zeit nötig.")
	mark("liebeswissen","liebeswissen")
	w.auto_love=true
	return result(true,"Liebe entdeckt. Erwachsene können nun eigenständig Beziehungen und Familien aufbauen.","collect")

func auto_relationship_day() -> bool:
	if not w.auto_love or not w.milestones.get("liebeswissen",false): return false
	var ids=w.residents.keys()
	var changed=false
	var inspected=0
	var today=int(w.day)
	var surplus=creative() or food_stock()>=int(w.people)+5
	for i in range(ids.size()):
		for j in range(i+1,ids.size()):
			inspected+=1
			if inspected>300: return changed
			var a:String=ids[(i+today)%ids.size()]
			var b:String=ids[(j+today)%ids.size()]
			if not w.residents.has(a) or not w.residents.has(b): continue
			if resident_age(a)<CHILD_GROW_DAYS or resident_age(b)<CHILD_GROW_DAYS or related(a,b): continue
			if resident_age(a)>=ELDER_AGE or resident_age(b)>=ELDER_AGE: continue
			var ra:Dictionary=w.residents[a]
			var rb:Dictionary=w.residents[b]
			if int(ra.get("hunger",0))>0 or int(rb.get("hunger",0))>0 or int(ra.mood)<40 or int(rb.mood)<40: continue
			if resident_home(a)=="" or resident_home(b)=="" or resident_anchor(a).distance_to(resident_anchor(b))>3.5: continue
			var pa=romantic_partner(a);var pb=romantic_partner(b)
			if (pa!="" and pa!=b) or (pb!="" and pb!=a): continue
			var pair=get_pair(a,b,true)
			if int(pair.get("auto_day",-1))==today: continue
			pair.auto_day=today
			var legacy=a in ["founder","partner"] and b in ["founder","partner"] and w.family.partner
			if int(pair.friend)<30:
				pair.friend=mini(100,int(pair.friend)+8)
				changed=true
			elif int(pair.love)<75 and int(pair.last)!=today:
				changed=social_action(a,b,"flirt").ok or changed
			elif not pair.married and surplus:
				changed=social_action(a,b,"heirat").ok or changed
			elif pair.married and surplus and ra.female!=rb.female and today-int(pair.get("last_baby",-99))>=8:
				if (legacy and int(w.family.due)>=0) or int(pair.due)>=0: continue
				var result_v=social_action(a,b,"baby")
				if result_v.ok:
					pair.last_baby=today
					changed=true
			if changed and not creative(): surplus=food_stock()>=int(w.people)+5
	return changed

func migrate_lifespans() -> void:
	if w.get("age_fix_12",false): return
	w.age_fix_12=true
	# Keep all deceased records; only correct living children's natural lifespan
	# when they would otherwise have died before a still-living parent.
	for r in w.residents.values():
		for uid in r.get("parents",[]):
			var id=id_for_uid(int(uid))
			if id!="": r.death_day=maxi(int(r.death_day),int(w.residents[id].death_day)+10)

func occupied_plot(p:Vector2i) -> bool: return w.footprints.has(key(p))
func plot_anchor(p:Vector2i) -> Vector2i:
	return pos(str(w.footprints.get(key(p),key(p))))
func construction_at(p:Vector2i) -> Dictionary:
	return w.construction.get(key(plot_anchor(p)),{})
func footprint_size(p:Vector2i) -> int:
	var t=tile(p)
	return maxi(1,int(t.get("footprint",1)))

func begin_construction(k:String,p:Vector2i,spec:Dictionary,upgrade:bool) -> Dictionary:
	var anchor=key(p)
	if w.construction.has(anchor): return result(false,"Dort läuft bereits ein Bauprojekt.")
	var old_size=footprint_size(p) if upgrade else 1
	var size=maxi(old_size,int(spec.get("footprint",old_size)))
	var cells=[]
	for y in range(size):
		for x in range(size):
			var q=p+Vector2i(x,y)
			var qk=key(q)
			if qk==anchor and upgrade: continue
			if w.footprints.get(qk,"")==anchor: continue
			if not tile_free(q) or w.fences.has(qk): return result(false,"Das Bauwerk braucht %d×%d freie Wiesenfelder nach rechts und unten auf der Karte."%[size,size])
			cells.append(qk)
	if not pay(spec.cost): return result(false,"Es fehlen "+cost_text(spec.cost)+".")
	for k2 in cells: w.footprints[k2]=anchor
	w.footprints[anchor]=anchor
	var duration:int=maxi(2,ceili(float(spec.get("duration",20))*(1.0-.05*tech_level("bau"))*PROG.build_factor(self)))
	w.construction[anchor]={"kind":k,"until":int(w.tick)+duration,"duration":duration,"size":size,"upgrade":upgrade,"cost":spec.cost.duplicate(),"new_cells":cells,"old_size":old_size}
	record_event("Baubeginn",str(spec.name)+" wird gebaut.")
	return result(true,"Baustelle angelegt · %d×%d Felder · etwa %d s."%[size,size,duration],"build")

func construction_status(p:Vector2i) -> String:
	var site=construction_at(p)
	if site.is_empty(): return ""
	return "%s · %d×%d Felder\nNoch %d s · %d%% fertig"%[str(data.BUILD[site.kind].name),int(site.size),int(site.size),maxi(0,int(site.until)-int(w.tick)),clampi(100-int(100.0*maxi(0,int(site.until)-int(w.tick))/maxi(1,int(site.duration))),0,100)]

func cancel_construction(p:Vector2i) -> Dictionary:
	var a=key(plot_anchor(p))
	var site:Dictionary=w.construction.get(a,{})
	if site.is_empty(): return result(false,"Keine Baustelle.")
	for c in site.new_cells: w.footprints.erase(c)
	if not site.upgrade or int(site.old_size)==1: w.footprints.erase(a)
	if not creative():
		for r in site.cost: add(r,int(site.cost[r]))
	w.construction.erase(a)
	return result(true,"Bauauftrag abgebrochen. Rohstoffe zurückgegeben.")

func help_construction(p:Vector2i) -> Dictionary:
	var site=construction_at(p)
	if site.is_empty(): return result(false,"Keine Baustelle mehr.")
	site.until=maxi(int(w.tick)+1,int(site.until)-5)
	award("bauarbeit")
	return result(true,"Bauarbeit spart 5 Sekunden.","build")

func construction_tick() -> bool:
	var changed=false
	for a in w.construction.keys():
		var site:Dictionary=w.construction[a]
		if int(w.tick)<int(site.until): continue
		var p=pos(a)
		w.construction.erase(a)
		if site.upgrade:
			var t=tile(p)
			var old_level=building_level(p)
			if t.has("facility") and int(t.facility.remaining)>0 and not t.facility.has("batch_amount"): t.facility.batch_amount=facility_spec(t).amount
			t.level=old_level+1
			award("ausbau")
			record_event("Ausbau",building_name(p)+" ist fertig.")
		else:
			finish_place(site.kind,p)
		tile(p).footprint=int(site.size)
		if int(site.size)==1: w.footprints.erase(a)
		if site.kind=="friedhof":
			assign_graves()
			award("friedhofgross")
		if int(site.size)>1: award("grossbau")
		animal_news(building_name(p)+" ist fertiggestellt!")
		changed=true
	return changed

# Agriculture and research: additive save migration for all existing worlds.
func init_farming() -> void:
	if not w.has("fields"): w.fields={}
	if not w.has("seeds"):
		w.seeds={}
		for c in data.CROPS: w.seeds[c]=3 if int(data.CROPS[c].era)<=maxi(1,int(w.era)) else 0
	if not w.has("tech"): w.tech={}
	if not w.has("insight"): w.insight=8+int(w.era)*3+mini(20,w.ach.size())
	if not w.has("insight_day"): w.insight_day=-1
	if not w.has("insight_actions"): w.insight_actions=0
	if not w.has("observed_day"): w.observed_day=-1
	if not w.has("field_harvests"): w.field_harvests=0
	for k in w.tiles:
		if w.tiles[k].get("build","") in ["acker","gewaechshaus"] and not w.fields.has(k): init_field(pos(k))

func init_field(p:Vector2i) -> void:
	w.fields[key(p)]={"crop":"","growth":0,"moisture":65,"fertility":80,"last_crop":"","last_water":-1}

func tech_level(branch:String) -> int:
	var n=0
	for i in range(9):
		if w.tech.has(branch+"_"+str(i)): n+=1
		else: break
	return n

func tech_name(k:String) -> String:
	var parts=k.split("_")
	return str(data.TECH_BRANCHES[parts[0]].nodes[int(parts[1])].name)

func tech_gain(amount:int,limited:bool=true) -> void:
	if not w.has("insight"): return
	if limited:
		if int(w.insight_day)!=int(w.day):
			w.insight_day=int(w.day);w.insight_actions=0
		amount=mini(amount,maxi(0,5-int(w.insight_actions)))
		w.insight_actions=int(w.insight_actions)+amount
	w.insight=int(w.insight)+amount

func observe_research() -> Dictionary:
	if int(w.observed_day)==int(w.day): return result(false,"Heute schon beobachtet. Morgen gibt es neue Erkenntnisse.")
	w.observed_day=int(w.day)
	tech_gain(2,false)
	return result(true,"Die Natur aufmerksam beobachtet · +2 Erkenntnisse.","collect")

func tech_research(branch:String,i:int) -> Dictionary:
	if not data.TECH_BRANCHES.has(branch) or i<0 or i>=9: return result(false,"Unbekannte Technologie.")
	var k=branch+"_"+str(i)
	var d:Dictionary=data.TECH_BRANCHES[branch].nodes[i]
	if w.tech.has(k): return result(false,"Bereits erforscht.")
	if int(w.era)<int(d.era): return result(false,"Erst ab "+str(data.ERAS[int(d.era)])+".")
	if i>0 and not w.tech.has(branch+"_"+str(i-1)): return result(false,"Erforsche zuerst die vorherige Stufe.")
	if not creative() and int(w.insight)<int(d.cost): return result(false,"Es fehlen Erkenntnisse. Beobachte die Natur oder arbeite im Dorf.")
	if not creative(): w.insight=int(w.insight)-int(d.cost)
	w.tech[k]=true
	award("tech_"+k)
	return result(true,str(d.name)+" erforscht!","collect")

func farm_build_allowed(k:String) -> bool:
	var needed:String=str(data.BUILD.get(k,{}).get("tech",""))
	return needed=="" or creative() or w.tech.has(needed)

func field_at(p:Vector2i) -> Dictionary:
	return w.fields.get(key(plot_anchor(p)),{})

func crop_available(c:String) -> bool:
	if not data.CROPS.has(c): return false
	var d:Dictionary=data.CROPS[c]
	return int(w.era)>=int(d.era) and (creative() or tech_level("acker")>=int(d.tech))

func crop_season(p:Vector2i,c:String) -> bool:
	return building(plot_anchor(p))=="gewaechshaus" or not w.seasons_enabled or data.CROPS[c].seasons.any(func(i):return int(i)==season_index())

func seed_trade(c:String) -> Dictionary:
	if not crop_available(c): return result(false,"Diese Sorte ist noch nicht entdeckt.")
	if not pay({"Früchte":2}): return result(false,"2 Früchte gegen 3 Portionen Saatgut.")
	w.seeds[c]=int(w.seeds.get(c,0))+3
	return result(true,"+3 Saatgut: "+str(data.CROPS[c].name)+".","collect")

func sow_field(p:Vector2i,c:String) -> Dictionary:
	p=plot_anchor(p)
	var f=field_at(p)
	if f.is_empty() or f.crop!="": return result(false,"Wähle einen leeren Acker.")
	if not crop_available(c): return result(false,"Sorte noch nicht verfügbar.")
	if not crop_season(p,c): return result(false,"Diese Sorte hat gerade keine Aussaatzeit.")
	if not creative() and int(w.seeds.get(c,0))<1: return result(false,"Kein Saatgut – tausche Früchte gegen Samen.")
	if not creative(): w.seeds[c]=int(w.seeds[c])-1
	if f.last_crop!="" and f.last_crop!=c:
		f.fertility=mini(100,int(f.fertility)+12)
		award("fruchtfolge")
	f.crop=c;f.growth=0
	award("saat");tech_gain(1)
	return result(true,str(data.CROPS[c].name)+" ausgesät.","build")

func field_water(p:Vector2i) -> Dictionary:
	var f=field_at(p)
	if f.is_empty(): return result(false,"Wähle einen Acker.")
	if int(f.moisture)>=95: return result(false,"Die Erde ist feucht genug.")
	if not pay({"Wasser":1}): return result(false,"Schöpfe Wasser am Ufer oder hole es am Regenfass.")
	f.moisture=mini(100,int(f.moisture)+35+3*tech_level("wasser"))
	f.last_water=int(w.day)
	award("feldwasser")
	return result(true,"Acker bewässert.","splash")

func field_compost(p:Vector2i) -> Dictionary:
	var f=field_at(p)
	if f.is_empty(): return result(false,"Wähle einen Acker.")
	if int(f.fertility)>=95: return result(false,"Der Boden ist bereits fruchtbar.")
	if not pay({"Kompost":1}): return result(false,"Stelle Kompost aus Pflanzenresten her.")
	f.fertility=mini(100,int(f.fertility)+30)
	award("duenger")
	return result(true,"Boden mit Kompost verbessert.","build")

func field_harvest(p:Vector2i) -> Dictionary:
	p=plot_anchor(p)
	var f=field_at(p)
	if f.is_empty() or f.crop=="" or int(f.growth)<100: return result(false,"Das Feld ist noch nicht erntereif.")
	var c:String=f.crop
	var d:Dictionary=data.CROPS[c]
	var n=maxi(2,int(d.yield_n)+tech_level("acker")+2*(building_level(p)-1)+int((float(f.fertility)-50)/15.0))
	add(d.resource,n)
	w.seeds[c]=int(w.seeds.get(c,0))+2
	f.last_crop=c;f.crop="";f.growth=0
	f.fertility=clampi(int(f.fertility)-(4 if d.resource=="Hülsenfrüchte" else 15),10,100)
	f.moisture=maxi(15,int(f.moisture)-10)
	mark("ernten","ernten")
	if d.resource=="Getreide": mark("anbau")
	award("feld_ernte");award("ernte_"+c);tech_gain(2)
	w.field_harvests=int(w.field_harvests)+1
	if int(w.field_harvests)>=5: award("acker5")
	if int(w.field_harvests)>=20: award("acker20")
	return result(true,"+%d %s · +2 Saatgut (%s)." % [n,str(d.resource),str(d.name)],"harvest")

func draw_seed_stock(c:String) -> String:
	return "∞" if creative() else str(int(w.seeds.get(c,0)))

func farm_status(p:Vector2i) -> String:
	var f=field_at(p)
	if f.is_empty(): return ""
	var c:String=f.crop
	var name_v="Unbestellt" if c=="" else str(data.CROPS[c].name)+" · "+("erntereif" if int(f.growth)>=100 else "%d%%"%int(f.growth))
	var pause=""
	if c!="" and not crop_season(p,c) and int(f.growth)<100: pause=" · Saisonruhe"
	return name_v+pause+"\nBoden %d%% · Feuchte %d%%"%[int(f.fertility),int(f.moisture)]

func ditch_supplied(p:Vector2i) -> bool:
	var visited={key(p):true}
	var queue:Array[Vector2i]=[p]
	var limit=24+tech_level("wasser")*6
	while not queue.is_empty() and visited.size()<=limit:
		var q:Vector2i=queue.pop_front()
		for dir in DIRECTIONS:
			var n:Vector2i=q+dir
			if ground(n)=="water" or building(n)=="brunnen": return true
			if building(n)=="bew_graben" and not visited.has(key(n)):
				visited[key(n)]=true;queue.append(n)
	return false

func farm_irrigated(p:Vector2i) -> bool:
	var size=footprint_size(p)
	for y in range(-1,size+1):
		for x in range(-1,size+1):
			if x>=0 and x<size and y>=0 and y<size: continue
			var q=p+Vector2i(x,y)
			if ground(q)=="water" or building(q)=="brunnen": return true
			if building(q)=="bew_graben" and ditch_supplied(q): return true
			if building(q)=="regenfass" and int(tile(q).get("water",0))>0:
				tile(q).water=int(tile(q).water)-1
				return true
	return false

func rain_collect(p:Vector2i) -> Dictionary:
	var t=tile(p)
	if building(p)!="regenfass": return result(false,"Wähle ein Regenfass.")
	var n=int(t.get("water",0))
	if n==0: return result(false,"Das Fass ist leer. Warte auf Regen.")
	t.water=0
	add("Wasser",n)
	return result(true,"+%d Wasser aus dem Regenfass."%n,"splash")

func preserve_food(resource:String) -> Dictionary:
	if resource not in ["Früchte","Gemüse","Getreide","Hülsenfrüchte"]: return result(false,"Nicht geeignet.")
	if not creative() and tech_level("lager")<2: return result(false,"Erforsche Vorratshaltung → Trocknen.")
	if not pay({resource:4}): return result(false,"Du brauchst 4 "+resource+".")
	var n=4+int(tech_level("lager")/3.0)
	add("Wintervorräte",n)
	award("wintervorrat")
	return result(true,"%d haltbare Einheiten eingelagert."%n,"collect")

func farm_tick(day_changed:bool) -> bool:
	var changed=false
	if day_changed:
		tech_gain(1,false)
		for t in w.tiles.values():
			if t.get("build","")=="regenfass" and w.weather_enabled and w.weather in ["regen","gewitter"]:
				t.water=mini(12+tech_level("wasser"),int(t.get("water",0))+3+tech_level("wasser"))
		# Small, predictable spoilage after farming begins; stored reserves never spoil.
		if not creative() and not w.fields.is_empty() and int(w.day)%7==0:
			var protected=8+8*tech_level("lager")
			for k in ["Früchte","Gemüse"]:
				var n=int(w.res.get(k,0))
				if n>protected: add(k,-1)
	for k in w.fields:
		var f:Dictionary=w.fields[k]
		var p=pos(k)
		var covered=building(p)=="gewaechshaus"
		if day_changed:
			var watered=int(f.moisture)<90 and farm_irrigated(p)
			if watered: award("bewaesserung")
			if watered or (not covered and w.weather_enabled and w.weather in ["regen","gewitter"]):
				f.moisture=mini(100,int(f.moisture)+30)
			else: f.moisture=maxi(0,int(f.moisture)-(5 if covered else 13))
		var c:String=f.crop
		if c=="" or int(f.growth)>=100 or not crop_season(p,c): continue
		if int(f.moisture)<10 and not creative(): continue
		var before=int(f.growth)
		var d:Dictionary=data.CROPS[c]
		var rate=100.0/(float(d.duration)*12.0)
		rate*=.5+.5*float(f.moisture)/100.0+.2*float(f.fertility)/100.0+.1*float(building_level(p)-1)
		if creative(): rate*=2
		f.growth=minf(100.0,float(f.growth)+rate)
		if int(before/10.0)!=int(float(f.growth)/10.0): changed=true
	return changed

func next_farm_crop(p:Vector2i) -> String:
	var f=field_at(p)
	var fallback=""
	for c in data.CROPS:
		if not crop_available(c) or not crop_season(p,c) or (not creative() and int(w.seeds.get(c,0))==0): continue
		if c!=f.last_crop: return c
		fallback=c
	return fallback

func farm_job_available(p:Vector2i) -> bool:
	var f=field_at(p)
	if f.is_empty(): return false
	return (f.crop!="" and int(f.growth)>=100) or (f.crop=="" and next_farm_crop(p)!="") or (int(f.moisture)<45 and can_pay({"Wasser":1})) or (int(f.fertility)<65 and can_pay({"Kompost":1}))

func farm_work(p:Vector2i) -> Dictionary:
	var f=field_at(p)
	if f.is_empty(): return result(false,"Acker nicht mehr verfügbar.")
	if f.crop!="" and int(f.growth)>=100: return field_harvest(p)
	if int(f.moisture)<45 and can_pay({"Wasser":1}): return field_water(p)
	if int(f.fertility)<65 and can_pay({"Kompost":1}): return field_compost(p)
	if f.crop=="":
		var c=next_farm_crop(p)
		if c!="": return sow_field(p,c)
	return result(false,"Pflanzen wachsen oder warten auf Saatzeit.")

# The underground is a separate, finite, deterministic three-level map.
# Depleted deposits, discoveries and explored cells survive save / reload.
const CAVE_SIZE := Vector2i(7,5)
const CAVE_ENTRY := Vector2i(0,2)
const CAVE_STAIRS := Vector2i(6,2)
const CAVE_TYPES := ["cave","mine"]
const CAVE_SPECIAL := {"empty":"Felsboden","wall":"Felswand","stairs":"Tieferer Stollen","entry":"Aufgang","pool":"Unterirdischer See","bat":"Fledermäuse","stalagmite":"Tropfsteine"}

func init_mining() -> void:
	if not w.has("caves"): w.caves={}
	if not w.has("mine_tools"): w.mine_tools=[]
	else: w.mine_tools=w.mine_tools.map(func(i):return int(i))
	if not w.has("mine_tool"): w.mine_tool=-1
	if not w.has("cave_lamp"): w.cave_lamp=false
	if not w.has("mine_count"): w.mine_count=0

func cave_valid(p:Vector2i) -> bool:
	return ground(p)=="cave" and building(p) in ["","hoehle","bergwerk"] and not w.plants.has(key(p))

func cave_map(p:Vector2i,depth:int) -> Dictionary:
	if not cave_valid(p) or depth<1 or depth>3: return {}
	var ck=key(p)
	if not w.caves.has(ck): w.caves[ck]={"levels":{}}
	var levels:Dictionary=w.caves[ck].levels
	var level_key=str(depth)
	if levels.has(level_key): return levels[level_key]
	var cells={}
	var spots:Array[Vector2i]=[]
	for y in range(CAVE_SIZE.y):
		for x in range(CAVE_SIZE.x):
			var q=Vector2i(x,y)
			var wall=(x in [0,6] and y in [0,4]) or (x in [2,4] and y==1)
			var kind="wall" if wall else ("entry" if q==CAVE_ENTRY else ("stairs" if q==CAVE_STAIRS and depth<3 else "empty"))
			cells[key(q)]={"type":kind,"left":0,"seen":false}
			if kind=="empty" and q!=CAVE_STAIRS and y!=2: spots.append(q)
	# Deterministically shuffle only the accessible side chambers.
	for i in range(spots.size()-1,0,-1):
		var j=int(rand_at(p,7100+depth*100+i)*float(i+1))
		var tmp=spots[i];spots[i]=spots[j];spots[j]=tmp
	var kinds:Array=[["flint","flint","stone","stone","salt","fungus","pool","relic","bat","stalagmite","copper","copper","crystal"],["copper","copper","tin","tin","iron","coal","salt","crystal","crystal","fungus","relic","bat","stalagmite"],["iron","iron","coal","coal","gold","gold","crystal","crystal","tin","salt","relic","bat","pool"]][depth-1]
	for i in range(mini(spots.size(),kinds.size())):
		var kind:String=kinds[i]
		var n=0
		if data.DEPOSITS.has(kind):
			n=1 if kind=="relic" else (3+int(rand_at(p,7200+depth*100+i)*6))
		cells[key(spots[i])]={"type":kind,"left":n,"seen":false}
	levels[level_key]=cells
	return cells

func cave_name(cell:Dictionary) -> String:
	var kind:String=cell.get("type","empty")
	if data.DEPOSITS.has(kind): return str(data.DEPOSITS[kind].name)
	return CAVE_SPECIAL.get(kind,"Felsboden")

func cave_can_walk(p:Vector2i,depth:int,q:Vector2i) -> bool:
	var cells=cave_map(p,depth)
	return cells.has(key(q)) and cells[key(q)].type!="wall"

func cave_reveal(p:Vector2i,depth:int,q:Vector2i) -> void:
	var cells=cave_map(p,depth)
	for y in range(-1,2):
		for x in range(-1,2):
			var k=key(q+Vector2i(x,y))
			if cells.has(k): cells[k].seen=true

func cave_open(p:Vector2i) -> Dictionary:
	if not cave_valid(p): return result(false,"Wähle einen natürlichen Höhleneingang oder ein Bergwerk.")
	cave_map(p,1);cave_reveal(p,1,CAVE_ENTRY)
	award("cave_first")
	return result(true,"Die erste Kammer ist entdeckt. Steuerkreuz zum Gehen.","collect")

func mine_tool_name() -> String:
	var i=int(w.mine_tool)
	return str(data.MINING_TOOLS[i].name) if i>=0 and i<data.MINING_TOOLS.size() else "Kein Abbauwerkzeug"

func craft_mine_tool(i:int) -> Dictionary:
	if i<0 or i>=data.MINING_TOOLS.size(): return result(false,"Unbekanntes Werkzeug.")
	var d:Dictionary=data.MINING_TOOLS[i]
	if int(w.era)<int(d.era): return result(false,"Erst ab "+str(data.ERAS[int(d.era)])+".")
	if i in w.mine_tools:
		w.mine_tool=i;return result(true,str(d.name)+" ausgerüstet.")
	if not creative() and not w.milestones.get("werkzeug",false): return result(false,"Entdecke zuerst Steinwerkzeug.")
	if not pay(d.cost): return result(false,"Es fehlen "+cost_text(d.cost)+".")
	w.mine_tools.append(i)
	w.mine_tool=i
	award("cave_tool")
	if i==data.MINING_TOOLS.size()-1: award("mine_tool_max")
	return result(true,str(d.name)+" hergestellt und ausgerüstet.","build")

func craft_cave_lamp() -> Dictionary:
	if w.cave_lamp: return result(false,"Du hast bereits eine Höhlenfackel.")
	if not creative() and not w.milestones.get("feuer",false): return result(false,"Entdecke zuerst Feuer.")
	if not pay({"Holz":2}): return result(false,"2 Holz nötig.")
	w.cave_lamp=true;award("cave_lamp")
	return result(true,"Höhlenfackel hergestellt. Du kannst tiefere Kammern erkunden.","fire")

func cave_depth_allowed(depth:int) -> bool:
	if depth<=1: return true
	if depth==2: return int(w.era)>=1 and (creative() or (w.cave_lamp and int(w.mine_tool)>=0))
	if depth==3: return int(w.era)>=3 and (creative() or (w.cave_lamp and int(w.mine_tool)>=1))
	return false

func cave_descend(p:Vector2i,depth:int,q:Vector2i) -> Dictionary:
	if q!=CAVE_STAIRS or not cave_can_walk(p,depth,q) or depth>=3: return result(false,"Gehe zum tieferen Stollen am Ende der Kammer.")
	if not cave_depth_allowed(depth+1):
		return result(false,"Ebene 2: Jungsteinzeit, Fackel und Steinklopfer. Ebene 3: Eisenzeit, Fackel und Bronzespitzhacke.")
	cave_map(p,depth+1);cave_reveal(p,depth+1,CAVE_ENTRY)
	award("cave_depth"+str(depth+1))
	return result(true,"Ebene %d erreicht."%(depth+1),"collect")

func deposit_available(cell:Dictionary) -> bool:
	var k:String=str(cell.get("type",""))
	if not data.DEPOSITS.has(k) or int(cell.get("left",0))<=0: return false
	var d:Dictionary=data.DEPOSITS[k]
	return int(w.era)>=int(d.era) and (creative() or int(w.mine_tool)>=int(d.tool))

func cave_extract(p:Vector2i,depth:int,q:Vector2i,bonus:int=0) -> Dictionary:
	if not cave_valid(p) or not cave_depth_allowed(depth): return result(false,"Diese Kammer ist noch nicht zugänglich.")
	var cells=cave_map(p,depth)
	var cell:Dictionary=cells.get(key(q),{})
	var kind:String=str(cell.get("type",""))
	if not data.DEPOSITS.has(kind): return result(false,"Hier gibt es kein abbaufähiges Vorkommen.")
	var d:Dictionary=data.DEPOSITS[kind]
	if int(cell.left)<=0: return result(false,"Dieses Vorkommen ist erschöpft.")
	if int(w.era)<int(d.era): return result(false,"Ab "+str(data.ERAS[int(d.era)])+" nutzbar.")
	if not deposit_available(cell): return result(false,"Stärkeres Bergbauwerkzeug nötig.")
	var power:int=1
	if int(w.mine_tool)>=0 and int(w.mine_tool)<data.MINING_TOOLS.size(): power=int(data.MINING_TOOLS[int(w.mine_tool)].power)
	if creative(): power=maxi(power,3)
	if int(d.tool)<0: power=2
	var n=mini(int(cell.left),power+int(tech_level("bergbau")/2.0)+bonus)
	cell.left=int(cell.left)-n
	add(str(d.resource),n)
	award("deposit_"+kind)
	if kind=="relic": award("cave_relic");tech_gain(3,false)
	if int(cell.left)==0: award("cave_depleted")
	w.mine_count=int(w.mine_count)+n
	if int(w.mine_count)>=25: award("mine_25")
	if int(w.mine_count)>=100: award("mine_100")
	tech_gain(1)
	return result(true,"+%d %s · noch %d im Vorkommen."%[n,str(d.resource),int(cell.left)],"collect" if int(d.tool)<0 else "mine")

func cave_observe(p:Vector2i,depth:int,q:Vector2i) -> Dictionary:
	var cells=cave_map(p,depth)
	var cell:Dictionary=cells.get(key(q),{})
	match str(cell.get("type","")):
		"bat":
			award("cave_bat")
			return result(true,"Die Fledermäuse flattern über dir. Keine Sorge, sie lassen dich in Ruhe.","wild")
		"pool":
			award("cave_pool")
			if int(cell.get("water_day",-1))==int(w.day): return result(false,"Heute wurde hier schon Wasser geschöpft.")
			cell.water_day=int(w.day);add("Wasser",2)
			return result(true,"+2 Wasser aus der Höhlenquelle.","splash")
		"stalagmite": return result(true,"Tropfen für Tropfen sind diese alten Tropfsteine entstanden.","collect")
	return result(false,"Hier gibt es nichts Besonderes zu beobachten.")

func mine_target(p:Vector2i) -> Dictionary:
	if building(p)!="bergwerk" or not cave_valid(p): return {}
	for depth in range(1,4):
		if not cave_depth_allowed(depth): break
		var cells=cave_map(p,depth)
		for k in cells:
			var cell:Dictionary=cells[k]
			var pref:String=tile(p).get("mine_preference","any")
			if (pref=="any" or pref==cell.type) and cell.type not in ["fungus","relic"] and deposit_available(cell): return {"depth":depth,"q":pos(k)}
	return {}

func mine_work(p:Vector2i) -> Dictionary:
	var target=mine_target(p)
	if target.is_empty(): return result(false,"Keine erreichbaren Lagerstätten mit passendem Werkzeug.")
	var r=cave_extract(p,int(target.depth),target.q,building_level(p)-1)
	if r.ok: award("mine_work")
	return r

func mining_recipe(t:Dictionary) -> Dictionary:
	var variants:Array=data.MINING_RECIPES.get(t.get("build",""),[])
	if variants.is_empty(): return {}
	return variants[clampi(int(t.get("facility",{}).get("recipe",0)),0,variants.size()-1)]

func select_mining_recipe(p:Vector2i,i:int) -> Dictionary:
	var t=tile(p)
	var rs:Array=data.MINING_RECIPES.get(t.get("build",""),[])
	if i<0 or i>=rs.size() or not t.has("facility"): return result(false,"Kein Rezept verfügbar.")
	if int(w.era)<int(rs[i].era): return result(false,"Dieses Rezept gehört zu einer späteren Epoche.")
	if bool(t.facility.active) or int(t.facility.stock)>0 or int(t.facility.remaining)>0: return result(false,"Produktion stoppen, laufende Charge beenden und Lager leeren.")
	t.facility.recipe=i
	return result(true,str(rs[i].name)+" ausgewählt.","collect")

func mining_output(resource:String,n:int) -> void:
	if n<=0: return
	match resource:
		"Holzkohle": award("smelt_charcoal")
		"Kupfer": award("smelt_copper")
		"Zinn": award("smelt_tin")
		"Bronze": award("smelt_bronze")
		"Eisen": award("smelt_iron")
		"Gold": award("smelt_gold")
	if resource in ["Kupfer","Bronze","Eisen"]:
		add("Metall",n)
		mark("metall")

# ---------- Weihnachten (echtes Datum): Schnee, Schlitten am Himmel, täglich Geschenke ----------
var date_override: Dictionary = {}

func xmas_day() -> int:
	var d: Dictionary=date_override if not date_override.is_empty() else Time.get_date_dict_from_system()
	return int(d.day) if int(d.month)==12 and int(d.day)<=26 else 0

func xmas_date_key() -> String:
	var d: Dictionary=date_override if not date_override.is_empty() else Time.get_date_dict_from_system()
	return "%04d-%02d-%02d"%[int(d.year),int(d.month),int(d.day)]

func gifts() -> Dictionary:
	if not w.has("gifts"): w.gifts={}
	return w.gifts

# Verteilt einmal pro echtem Tag Geschenke rund ums Zuhause. Gibt die Anzahl neuer Geschenke zurück.
func xmas_update() -> int:
	var day=xmas_day()
	if day==0:
		if not gifts().is_empty(): w.gifts={}
		return 0
	if str(w.get("xmas_drop",""))==xmas_date_key(): return 0
	w.xmas_drop=xmas_date_key()
	var big:bool=day>=24
	var want:int=3 if big else 1
	var center:Vector2i=pos(w.family.home) if str(w.family.home)!="" else Vector2i(int(w.cursor[0]),int(w.cursor[1]))
	var placed:int=0
	for i in range(160):
		if placed>=want: break
		var p:Vector2i=center+Vector2i(int(rand_at(Vector2i(i,day),61)*11.0)-5,int(rand_at(Vector2i(day,i),62)*11.0)-5)
		if p==center or gifts().has(key(p)) or not tile_free(p) or ground(p) in ["water","cave","wood","rock"]: continue
		gifts()[key(p)]={"big":big}
		placed+=1
	if placed>0: record_event("Weihnachten","Der Weihnachtsmann hat %d Geschenk%s im Dorf hinterlassen."%[placed,"e" if placed>1 else ""])
	return placed

func gift_at(p: Vector2i) -> bool: return gifts().has(key(p))

func open_gift(p: Vector2i) -> Dictionary:
	if not gift_at(p): return result(false,"Hier liegt kein Geschenk.")
	var g: Dictionary=gifts()[key(p)]
	gifts().erase(key(p))
	var pool:Array=["Holz","Stein","Früchte","Mahlzeiten"]
	if int(w.era)>=2: pool.append("Metall")
	var r: String=pool[int(rand_at(p,63)*pool.size())%pool.size()]
	var n:int=(6 if bool(g.big) else 3)+int(rand_at(p,64)*3.0)
	add(r,n)
	for res in w.residents.values(): res.mood=mini(100,int(res.mood)+(10 if bool(g.big) else 4))
	award("weihnachten")
	return result(true,"+%d %s aus dem Geschenk! Frohe Weihnachten!"%[n,r],"collect")
