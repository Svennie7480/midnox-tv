class_name CityModel
extends RefCounted
## Original Tiny City rules ported to native GDScript; all coordinates are unbounded.
const CATALOG_FILE = "res://catalog.json"
var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(CATALOG_FILE))
var w: Dictionary = {}
const HOUSING := {"huette":3,"haus":5,"hoehle":4}
const CHILD_GROW_DAYS := 10
const PREGNANCY_DAYS := 3

func fresh_family(legacy: int=0) -> Dictionary:
	return {"partner":false,"bond":0,"home":"","due":-1,"children":[],"next_child":1,"last_day":-1,"legacy_adults":maxi(0,legacy),"news":""}

func adult_workers() -> int:
	var f: Dictionary=w.family
	var n=1+int(f.partner)+int(f.legacy_adults)
	for child in f.children:
		if int(w.day)-int(child.born)>=CHILD_GROW_DAYS: n+=1
	return n

func update_population() -> void:
	w.people=1+int(w.family.partner)+int(w.family.legacy_adults)+w.family.children.size()

func housing_capacity(p: Vector2i) -> int:
	return int(HOUSING.get(building(p),0))

func housing_occupancy(p: Vector2i) -> int:
	var k=key(p)
	var f: Dictionary=w.family
	var n=0
	if f.home==k:
		n=1+int(f.partner)+int(int(f.due)>=0)
	for child in f.children:
		if child.home==k or (child.home=="" and f.home==k): n+=1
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
	if housing_capacity(p)-housing_occupancy(p)<family_members_at_home(): return result(false,"Hier passt eure Familie nicht hinein.")
	f.home=key(p)
	award("zuhause")
	return result(true,"Ein gemütliches Zuhause für deine Familie!","collect")

func meet_partner() -> Dictionary:
	var f: Dictionary=w.family
	if f.partner: return result(false,"Du hast bereits eine Partnerin.")
	if f.home=="" or housing_capacity(pos(f.home))-housing_occupancy(pos(f.home))<1: return result(false,"Erst ein Zuhause mit zwei Schlafplätzen wählen.")
	if not creative() and not w.milestones.get("feuer",false): return result(false,"Ein warmes Feuer ist wichtig. Entdecke zuerst Feuer.")
	if not pay({"Früchte":3}): return result(false,"3 Früchte für das Kennenlernen nötig.")
	f.partner=true
	f.bond=1
	f.news="Eine neue Dorfbewohnerin ist eingezogen."
	f.last_day=int(w.day)
	update_population()
	award("liebe")
	return result(true,"Deine Partnerin ist eingezogen! Beziehung 1/3.","collect")

func spend_time() -> Dictionary:
	var f: Dictionary=w.family
	if not f.partner: return result(false,"Lerne zuerst deine Partnerin kennen.")
	if f.bond>=3: return result(false,"Eure Beziehung ist bereits sehr innig.")
	if int(f.last_day)==int(w.day): return result(false,"Verbringt morgen wieder Zeit miteinander.")
	if not pay({"Früchte":1}): return result(false,"1 Frucht für ein gemeinsames Essen nötig.")
	f.bond=int(f.bond)+1
	f.last_day=int(w.day)
	f.news="Ihr habt einen schönen Tag zusammen verbracht."
	return result(true,"Gemeinsame Zeit · Beziehung %d/3."%int(f.bond),"collect")

func plan_baby() -> Dictionary:
	var f: Dictionary=w.family
	if not f.partner or int(f.bond)<3: return result(false,"Erst eine innige Beziehung (3/3) aufbauen.")
	if int(f.due)>=0: return result(false,"Ein Baby ist bereits unterwegs.")
	if f.home=="" or housing_capacity(pos(f.home))-housing_occupancy(pos(f.home))<1: return result(false,"Ein zusätzlicher Schlafplatz im gemeinsamen Zuhause fehlt.")
	if not creative() and not w.milestones.get("feuer",false): return result(false,"Ein warmes Feuer ist wichtig.")
	if not pay({"Früchte":5,"Holz":2}): return result(false,"5 Früchte und 2 Holz für Vorräte und ein Kinderbett nötig.")
	f.due=int(w.day)+PREGNANCY_DAYS
	f.news="Ihr erwartet Nachwuchs!"
	award("nachwuchs")
	return result(true,"Ein kleines Wunder ist unterwegs! In 3 Spieltagen.","collect")

func move_grown_child(p: Vector2i) -> Dictionary:
	var f: Dictionary=w.family
	if f.home==key(p) or housing_capacity(p)<=housing_occupancy(p): return result(false,"Wähle ein anderes Zuhause mit einem freien Bett.")
	for child in f.children:
		if child.home=="" and int(w.day)-int(child.born)>=CHILD_GROW_DAYS:
			child.home=key(p)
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
		award("geburt")
		return true
	for child in f.children:
		if int(w.day)-int(child.born)==CHILD_GROW_DAYS:
			f.news=child.name+" ist erwachsen und kann ausziehen oder mitarbeiten."
			return true
	return false

func family_status() -> String:
	var f: Dictionary=w.family
	var bed="Kein gemeinsames Zuhause gewählt"
	if f.home!="":
		var p=pos(f.home)
		bed="%d/%d Schlafplätze belegt"%[housing_occupancy(p),housing_capacity(p)]
	return "%s · Beziehung %d/3\n%s · %d Kinder (%d Erwachsene im Dorf)"%["Partnerin im Dorf" if f.partner else "Noch allein",int(f.bond),bed,f.children.size(),adult_workers()]


func new_world(mode: String, era: int, seed: int = 2070) -> void:
	w = {"version":3,"mode":mode,"era":clampi(era,0,8),"seed":seed,"day":1,"tick":0,"next":1,"res":{},"tiles":{},"plants":{},"animals":{},"milestones":{},"ach":{},"people":1,"research":0,"clothes":false,"job":false,"cursor":[0,0],"music":true,"effects":true,"nature":true,"crossPlant":"","crossAnimal":""}
	w.family=fresh_family()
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
func ground(p: Vector2i) -> String:
	var t=w.tiles.get(key(p),{})
	if t.has("terrain"): return t.terrain
	if absf(p.x-(5+sin(p.y*.34)*2.0))<.76: return "water"
	var r=rand_at(p,1)
	if not w.plants.has(key(p)) and not w.animals.has(key(p)) and (p==Vector2i(2,1) or (r>=.16 and r<.23 and rand_at(p,49)<.16)): return "cave"
	return "wood" if r<.16 else "rock" if r<.23 else "wild" if r<.30 else "grass"
func tile(p: Vector2i) -> Dictionary: return w.tiles.get(key(p),{})
func building(p: Vector2i) -> String: return str(tile(p).get("build",""))
func tile_free(p: Vector2i) -> bool: return ground(p)!="water" and building(p)=="" and not w.plants.has(key(p)) and not w.animals.has(key(p)) and ground(p) not in ["wood","rock","cave"]
func result(success: bool, msg: String, sound: String="click") -> Dictionary: return {"ok":success,"message":msg,"sound":sound}
func add(r: String, n: int) -> void: w.res[r]=int(w.res.get(r,0))+n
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
	if not w.ach.has(a): w.ach[a]=int(w.day)
func mark(k: String, a: String="") -> void:
	w.milestones[k]=true
	if a!="": award(a)
func place(k: String,p: Vector2i) -> Dictionary:
	var b=data.BUILD[k]
	if not creative() and (w.era<b.era or (b.has("need") and not w.milestones.get(b.need,false))): return result(false,"Dafür fehlt noch eine Entdeckung.")
	if k=="hoehle":
		if ground(p)!="cave" or building(p)!="" or w.plants.has(key(p)) or w.animals.has(key(p)): return result(false,"Suche einen natürlichen Höhleneingang.")
	elif (not tile_free(p) and not (ground(p)=="water" and b.get("water",false) and building(p)=="")) or ((ground(p)=="water")!=bool(b.get("water",false))):
		return result(false,"Nicht der richtige freie Bauplatz.")
	if not pay(b.cost): return result(false,"Es fehlen Rohstoffe: "+cost_text(b.cost))
	w.tiles[key(p)]={"terrain":ground(p),"build":k}
	if data.FACILITIES.has(k): w.tiles[key(p)].facility={"active":false,"remaining":0,"stock":0}
	if HOUSING.has(k):
		mark("heim","heim")
		if w.family.home=="": home_here(p)
		if k=="hoehle": award("hoehle")
	if not w.ach.has("bauen") and w.tiles.values().filter(func(t):return t.has("build")).size()>=5: award("bauen")
	return result(true,b.name+(" bezogen!" if k=="hoehle" else " gebaut!"),"build")
func gather(p: Vector2i) -> Dictionary:
	if w.plants.has(key(p)): return harvest(p)
	if building(p)!="" or ground(p) in ["water","cave"]: return result(false,"Hier kannst du nichts sammeln.")
	var g=ground(p)
	var r="Holz" if g=="wood" else "Stein" if g=="rock" else "Früchte"
	var n=3 if g!="grass" else 1
	add(r,n)
	if g in ["wood","rock"]: w.tiles[key(p)]={"terrain":"grass"}
	return result(true,"+%d %s gesammelt."%[n,r],"chop" if g=="wood" else "mine" if g=="rock" else "harvest")
func remove(p: Vector2i) -> Dictionary:
	var t=tile(p)
	if w.animals.has(key(p)): return result(false,"Tiere bleiben bei dir.")
	if w.plants.erase(key(p)): return result(true,"Pflanze entfernt.")
	if t.has("build"):
		if HOUSING.has(t.build) and housing_occupancy(p)>0: return result(false,"Dieses Zuhause ist bewohnt. Erst umziehen.")
		if t.has("facility"):
			add(data.FACILITIES[t.build].output,int(t.facility.stock))
		w.tiles[key(p)]={"terrain":t.terrain}
		return result(true,"Gebäude entfernt.")
	return result(false,"Hier steht nichts.")
func landscape(p: Vector2i,g: String) -> Dictionary:
	if not creative() or building(p)!="" or w.plants.has(key(p)) or w.animals.has(key(p)): return result(false,"Bitte ein freies Feld wählen.")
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
		if not pay({"Stein":3,"Holz":1}): return result(false,"3 Stein und 1 Holz nötig.")
		add("Metall",3)
		mark(k)
	return result(true, data.TASK[k]+" – geschafft!", "fire" if k=="feuer" else "collect")
func plant(k: String,p: Vector2i,initial: bool=false,mature: bool=false,traits: Dictionary={}) -> Dictionary:
	var d=data.PLANTS[k]
	if not initial and not creative() and w.era<d.era: return result(false,"Noch nicht entdeckt.")
	if not tile_free(p): return result(false,"Du brauchst freie Erde.")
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
	mark("ernten","ernten")
	return result(true,"+%d %s geerntet."%[n,d.fruit],"harvest")
func pet(k: String,p: Vector2i) -> Dictionary:
	var d=data.ANIMALS[k]
	if not creative() and w.era<d.era: return result(false,"Tier erst in späterer Epoche.")
	if not tile_free(p): return result(false,"Suche ein freies Landfeld.")
	if not pay({"Früchte":2}): return result(false,"2 Früchte nötig.")
	w.animals[key(p)]={"type":k,"trust":1,"generation":1,"skill":1+int(rand_at(p,17)*3),"speed":1+int(rand_at(p,18)*3),"lastBreed":-1}
	mark("tier","tier")
	if k=="biene": award("biene")
	return result(true,d.name+" ist jetzt dein Freund.","collect")
func train(p: Vector2i) -> Dictionary:
	var a=w.animals.get(key(p),{})
	if a.is_empty(): return result(false,"Wähle zuerst ein Tier.")
	if a.trust>=3: return result(false,"Schon trainiert.")
	if not pay({"Früchte":1}): return result(false,"Eine Frucht nötig.")
	a.trust=int(a.trust)+1
	if a.trust>=3: award("train")
	return result(true,"Vertrauen %d/3"%int(a.trust),"collect")
func empty_near(p: Vector2i) -> Variant:
	for r in range(1,6):
		for x in range(-r,r+1):
			for y in range(-r,r+1):
				if maxi(absi(x),absi(y))==r and tile_free(p+Vector2i(x,y)): return p+Vector2i(x,y)
	return null
func cross(p: Vector2i, animal: bool) -> Dictionary:
	if not creative() and w.era<1: return result(false,"Ab der Jungsteinzeit.")
	var collection=w.animals if animal else w.plants
	var slot="crossAnimal" if animal else "crossPlant"
	var k=key(p)
	var a=collection.get(k,{})
	if a.is_empty(): return result(false,"Erst ein Lebewesen auswählen.")
	var b=collection.get(w[slot],{})
	if b.is_empty() or k==w[slot] or a.type!=b.type:
		w[slot]=k
		return result(true,"Erstes Exemplar gewählt. Wähle ein zweites derselben Art.")
	if animal and (a.trust<2 or b.trust<2 or a.lastBreed==w.day or b.lastBreed==w.day): return result(false,"Beide brauchen Vertrauen 2 und Ruhe bis morgen.")
	if not animal and (a.growth<100 or b.growth<100): return result(false,"Beide Pflanzen müssen reif sein.")
	var dst=empty_near(p)
	if dst==null: return result(false,"Kein Platz für Nachwuchs.")
	if not pay({"Früchte":3 if animal else 2}): return result(false,"Nicht genug Früchte.")
	var baby=a.duplicate(true)
	baby.generation=maxi(int(a.generation),int(b.generation))+1
	if animal:
		baby.trust=1
		baby.lastBreed=-1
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
		f.active=false
		return result(true,"Produktion pausiert.")
	var workers=0
	for v in w.tiles.values():
		if v!=t and v.has("facility") and (v.facility.active or v.facility.remaining>0): workers+=1
	if not creative() and workers>=adult_workers() and f.remaining<=0: return result(false,"Ein freier erwachsener Bewohner fehlt. Vergrößere deine Familie.")
	f.active=true
	return result(true,"Produktion gestartet.","factory")
func collect(p: Vector2i) -> Dictionary:
	var t=tile(p)
	if not t.has("facility") or t.facility.stock<=0: return result(false,"Lager ist noch leer.")
	var r=data.FACILITIES[t.build].output
	var n=int(t.facility.stock)
	add(r,n)
	t.facility.stock=0
	return result(true,"+%d %s aus dem Lager."%[n,r],"collect")
func trade(a: String,b: String) -> Dictionary:
	if a==b: return result(false,"Zwei verschiedene Rohstoffe auswählen.")
	if not pay({a:3}): return result(false,"3 "+a+" nötig.")
	add(b,2)
	mark("handel","tausch")
	return result(true,"3 %s gegen 2 %s getauscht."%[a,b],"collect")
func research() -> Dictionary:
	if not creative() and w.era<4: return result(false,"Forschung ab Antike.")
	if not pay({"Holz":2,"Stein":2}): return result(false,"2 Holz und 2 Stein nötig.")
	add("Wissen",2)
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
func advance() -> Dictionary:
	if w.era>=8: return result(false,"Du bist bereits in der Zukunft.")
	var rem=remaining()
	if not creative() and not rem.is_empty(): return result(false,"Noch offen: "+", ".join(rem))
	w.era=int(w.era)+1
	for k in ["heim","handel","metall","forschung","beruf"]: w.milestones[k]=false
	award("epoche")
	return result(true,"Willkommen: "+data.ERAS[int(w.era)],"collect")
func nearby(p: Vector2i,k: String,r: int) -> bool:
	for a in w.animals:
		var q=pos(a)
		if w.animals[a].type==k and absi(p.x-q.x)+absi(p.y-q.y)<=r: return true
	return false
func tick() -> bool:
	w.tick=int(w.tick)+1
	var changed=false
	if int(w.tick)%12==0:
		w.day=int(w.day)+1
		if w.job: add("Münzen",3)
		if family_day(): changed=true
	for t in w.tiles.values():
		if not t.has("facility") or not t.facility.active: continue
		var f=t.facility
		var d=data.FACILITIES[t.build]
		if f.remaining==0:
			if f.stock+d.amount>30 or not pay(d.input): continue
			f.remaining=int(d.duration)
		f.remaining=int(f.remaining)-1
		if f.remaining==0:
			f.stock=int(f.stock)+int(d.amount)
			if d.output=="Wissen": mark("forschung","forschung")
	for k in w.plants.keys():
		var a=w.plants[k]
		var before=int(a.growth)
		a.growth=mini(100,before+2+int(a.traits.vigor)+(3 if nearby(pos(k),"biene",5) else 0))
		if (before<100 and a.growth==100) or int(before/25.0)!=int(a.growth/25.0): changed=true
		if w.nature and a.growth==100 and int(w.tick)%12==0 and (nearby(pos(k),"biene",5) or nearby(pos(k),"vogel",5)) and rand_at(pos(k),int(w.tick))<.25:
			var dst=empty_near(pos(k))
			if dst!=null and w.plants.size()<1500:
				plant(a.type,dst,true,false,a.traits)
				w.plants[key(dst)].generation=int(a.generation)+1
				award("wachsen")
				changed=true
	if int(w.tick)%4==0:
		for k in w.animals:
			var a=w.animals[k]
			if a.trust<3: continue
			if a.type=="affe":
				var found=false
				for pk in w.plants:
					var p=w.plants[pk]
					if data.PLANTS[p.type].kind=="tree" and p.growth>=100 and pos(k).distance_to(pos(pk))<=6.0:
						p.growth=55
						found=true
						changed=true
						break
				if not found: continue
			add(data.ANIMALS[a.type].resource,int(a.skill))
	return changed
func save_game(path: String="user://tiny-city-3d.json") -> Error:
	var f=FileAccess.open(path+".tmp",FileAccess.WRITE)
	if f==null: return FileAccess.get_open_error()
	f.store_string(JSON.stringify(w))
	f.close()
	return DirAccess.rename_absolute(ProjectSettings.globalize_path(path+".tmp"),ProjectSettings.globalize_path(path))
func load_game(path: String="user://tiny-city-3d.json") -> bool:
	if not FileAccess.file_exists(path): return false
	var v=JSON.parse_string(FileAccess.get_file_as_string(path))
	if not v is Dictionary or v.get("version")!=3: return false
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
	update_population()
	return true
