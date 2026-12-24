extends Node2D
## Illustrated isometric view; the model and save format remain independent.
## Terrain draw commands are cached until the map changes. Only the small
## animated actor layer redraws at 15 fps, avoiding expensive 3D on Fire TV.
const W := 114.0
const H := 58.0
const RADIUS := 16
const NAMES := ["oak","pine","birch","rock","blume","apfel","beere","weizen","birne","huette","lager","garten","bruecke","haus","markt","werkstatt","brunnen","schule","burg","fabrik","labor","buero","kuppel","pfad","katze","hund","affe","vogel","biene","schaf","pferd","elefant","huhn","kuh","human_early","human_late","human_woman_early","human_man_late","hoehle","child_early","child_late","heart","couple_early","couple_late"]
const VILLAGE_NAMES := ["erdbeere","heidelbeere","himbeere","sonnenblume","kuerbis","lavendel","pilze","minze","friedhof","elder_man","elder_woman","human_var_man","human_var_woman","schmetterling","libelle","marienkaefer","heuschrecke"]
const LANDSCAPE_NAMES := ["huette_2","huette_3","hoehle_2","hoehle_3","haus_2","haus_3","lager_2","lager_3","brunnen_2","brunnen_3","werkstatt_2","werkstatt_3","markt_2","markt_3","friedhof_2","friedhof_3","schule_2","labor_2","sitzbank","laterne","blumenkasten","holzstapel","vogeltraenke","blumenbeet","farn","ufergras","moossteine"]
const LIFE_PROPS := ["fackel","oelschale","stromlampe","trader","festtisch","strauss"]
const LARGE_NAMES := ["grabfeld_1","grabfeld_2","grabfeld_3","langhaus","speicher","gasthaus","warenhaus","gemeinschaftshaus","arkologie"]
const NIGHT_NAMES := ["eule","eule_flug","fledermaus","fledermaus_2","dachs","igel","hirsch","auerochse","mammut"]
const HEIGHTS := {
	"grabfeld_1":60.0,"grabfeld_2":70.0,"grabfeld_3":82.0,
	"langhaus":130.0,"speicher":145.0,"gasthaus":155.0,"warenhaus":160.0,"gemeinschaftshaus":158.0,"arkologie":220.0,
	"eule":31.0,"eule_flug":35.0,"fledermaus":21.0,"fledermaus_2":21.0,"dachs":30.0,"igel":18.0,"hirsch":70.0,"auerochse":77.0,"mammut":98.0,
	"fackel":56.0,"oelschale":42.0,"stromlampe":72.0,"trader":66.0,"festtisch":36.0,"strauss":20.0,
	"huette_2":110.0,"huette_3":119.0,"hoehle_2":111.0,"hoehle_3":117.0,"haus_2":119.0,"haus_3":135.0,"lager_2":88.0,"lager_3":100.0,"brunnen_2":98.0,"brunnen_3":102.0,"werkstatt_2":123.0,"werkstatt_3":132.0,"markt_2":100.0,"markt_3":112.0,"friedhof_2":61.0,"friedhof_3":78.0,"schule_2":126.0,"labor_2":136.0,
	"sitzbank":33.0,"laterne":63.0,"blumenkasten":32.0,"holzstapel":29.0,"vogeltraenke":32.0,"blumenbeet":25.0,"farn":26.0,"ufergras":39.0,"moossteine":17.0,
	"erdbeere":31.0,"heidelbeere":49.0,"himbeere":56.0,"sonnenblume":69.0,"kuerbis":38.0,"lavendel":52.0,"pilze":27.0,"minze":36.0,"friedhof":61.0,"elder_man":59.0,"elder_woman":59.0,"human_var_man":61.0,"human_var_woman":61.0,"schmetterling":21.0,"libelle":16.0,"marienkaefer":11.0,"heuschrecke":14.0,
	"oak":142.0,"pine":150.0,"birch":133.0,"rock":66.0,"blume":43.0,"apfel":139.0,"birne":139.0,"beere":69.0,"weizen":63.0,
	"huette":101.0,"lager":78.0,"garten":65.0,"bruecke":65.0,"haus":112.0,"markt":104.0,"werkstatt":118.0,"brunnen":98.0,"schule":121.0,"burg":151.0,"fabrik":145.0,"labor":125.0,"buero":133.0,"kuppel":129.0,"pfad":45.0,
	"katze":39.0,"hund":41.0,"affe":43.0,"vogel":24.0,"biene":17.0,"schaf":50.0,"pferd":66.0,"elefant":72.0,"huhn":33.0,"kuh":62.0,"human_early":61.0,"human_late":61.0,"human_woman_early":61.0,"human_man_late":61.0,"hoehle":106.0,"child_early":40.0,"child_late":40.0,"heart":32.0,"couple_early":63.0,"couple_late":63.0,"wolf":47.0,"wildschwein":43.0,"fuchs":35.0
}
var model: RefCounted
var selected := Vector2i.ZERO
var rotation_steps := 0
var zoom := 1.0
var textures: Dictionary = {}
var terrain_tex: Texture2D
var season_tex:Texture2D
var walk_tex: Texture2D
var wild_tex: Texture2D
var village_tex: Texture2D
var landscape_tex: Texture2D
var shoreline_cells: Array[Dictionary] = []
var light_layer: AtmosphereLayer
var glow_tex: GradientTexture2D
var night_strength := 0.0
var sprite_reveal := 1.0
var highlight_resident := ""
var sprite_meta: Dictionary
var person_idle := 0.0
var person_offset := Vector2.ZERO
var previous_target := Vector2.ZERO
var romance_spot := Vector2.ZERO
var rows: Array[Dictionary] = []
var visible_tiles: Dictionary = {}
var object_entries: Array[Dictionary] = []
var water_points: Array[Vector2] = []
var actors: ActorLayer
var origin := Vector2(560,390)
var clock := 0.0
var frame_timer := 0.0
var effect_time := 5.0
var effect_kind := ""
var effect_tile := Vector2i.ZERO
var pan: Tween
var person_tile := Vector2.ZERO
var person_target := Vector2.ZERO
var initialized := false
var ambience := true
var walk_tracks: Dictionary = {}
var romance_clock := -1.0
var romance_home := Vector2i.ZERO
var chatter_clock := -1.0
var chatter_actor := ""
var person_walking := false
var person_face := 1.0
var person_step := 0.0

func reset_living() -> void:
	walk_tracks.clear()
	night_strength=model.night_amount() if model!=null and not model.w.is_empty() else 0.0
	romance_clock=-1.0
	chatter_clock=-1.0

# Kleiner, alle paar Sekunden wechselnder Versatz innerhalb des Feldes (je Tier verschieden)
func graze_offset(r: float,amount: float) -> Vector2:
	var slot=int((clock+r*11.0)/2.4)
	var a=model.rand_at(Vector2i(slot,int(r*1000.0)),57)*TAU
	var m=.45+.55*model.rand_at(Vector2i(int(r*1000.0),slot),58)
	return Vector2(cos(a),sin(a)*.8)*amount*m
func dynamic_entry(id: String,kind: String,t: Vector2i,goal: Vector2,scale_v: float,phase: float,rate: float=0.65,graze: float=0.0) -> void:
	if not walk_tracks.has(id):
		walk_tracks[id]={"pos":goal,"goal":goal,"face":1.0,"step":phase*TAU,"walking":false,"speed":rate,"path":[],"path_goal":goal}
	var track: Dictionary=walk_tracks[id]
	track.goal=goal
	track.speed=rate
	track.graze=graze
	track.gr=phase
	object_entries.append({"id":id,"tile":t,"kind":kind,"point":project(track.pos),"scale":scale_v,"actor":true,"r":phase})

# ---------------------------------------------------------------- Wegfindung (0.24)
# Figuren laufen nicht mehr schnurgerade über Fluss, Bäume, Felsen und Häuser,
# sondern über begehbare Felder; Pfade und Brücken sind bevorzugt.
var nav: AStarGrid2D = null
var nav_rect := Rect2i()
var nav_dirty := true
var nav_sig := 0
var nav_built_at := -100000
var person_path: Array = []
var person_path_goal := Vector2(1e9,1e9)
func nav_cost(c: Vector2i) -> float:
	var b=model.building(c)
	if b in ["pfad","bruecke"]: return .45
	if b!="" or model.occupied_plot(c): return -1.0
	var g=model.ground(c)
	# Ohne Brücke darf an einer Furt gewatet werden – sehr teuer, nur wenn es nicht anders geht
	if g=="water": return 14.0
	if g=="grass": return 1.0
	if g=="wild": return 1.35
	return -1.0
func ensure_nav(a: Vector2i,b: Vector2i) -> void:
	var need=Rect2i(Vector2i(mini(a.x,b.x),mini(a.y,b.y))-Vector2i(6,6),Vector2i(absi(a.x-b.x),absi(a.y-b.y))+Vector2i(13,13))
	# Neuaufbau höchstens alle 1,5 s (refresh() kommt oft), außer der Bereich reicht nicht
	if nav!=null and nav_rect.encloses(need) and (not nav_dirty or Time.get_ticks_msec()-nav_built_at<1500): return
	nav_rect=need.merge(nav_rect) if nav!=null and not nav_dirty else need
	nav_rect=nav_rect.merge(Rect2i(selected-Vector2i(14,14),Vector2i(29,29)))
	nav=AStarGrid2D.new()
	nav.region=nav_rect
	nav.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	nav.default_compute_heuristic=AStarGrid2D.HEURISTIC_OCTILE
	nav.update()
	for y in range(nav_rect.position.y,nav_rect.end.y):
		for x in range(nav_rect.position.x,nav_rect.end.x):
			var c=Vector2i(x,y)
			var cost=nav_cost(c)
			if cost<0.0: nav.set_point_solid(c,true)
			else: nav.set_point_weight_scale(c,cost)
	nav_dirty=false
	nav_built_at=Time.get_ticks_msec()
func plan_path(from: Vector2,to: Vector2) -> Array:
	var a=Vector2i(roundi(from.x),roundi(from.y))
	var b=Vector2i(roundi(to.x),roundi(to.y))
	if a==b or Vector2(a).distance_to(Vector2(b))<1.1: return []
	ensure_nav(a,b)
	if not nav.is_in_boundsv(a) or not nav.is_in_boundsv(b): return []
	# Start- und Zielfeld dürfen belegt sein (Haustür, Feld, Ufer) – nur der Weg dazwischen nicht.
	var sa=nav.is_point_solid(a); var sb=nav.is_point_solid(b)
	nav.set_point_solid(a,false); nav.set_point_solid(b,false)
	var ids:Array[Vector2i]=nav.get_id_path(a,b)
	nav.set_point_solid(a,sa); nav.set_point_solid(b,sb)
	if ids.size()<2: return []
	var out:Array=[]
	for i in range(1,ids.size()-1):
		# leichte, gleichbleibende Versetzung, damit nicht alle auf derselben Linie laufen
		out.append(Vector2(ids[i])+Vector2(.18,.18))
	return out
func follow(pos: Vector2,goal: Vector2,path: Array,step: float) -> Vector2:
	var target: Vector2=goal if path.is_empty() else path[0]
	var np=pos.move_toward(target,step)
	if not path.is_empty() and np.distance_to(target)<.06: path.pop_front()
	return np

func person_goal(home: Vector2i,id: int) -> Vector2:
	# Pick a walkable adjoining field; otherwise stroll in front of the shelter.
	var base=Vector2(home)+Vector2(.29,.32)
	var turn=int(model.w.tick/5.0)+id*3
	var choices:Array[Vector2]=[base,Vector2(home)+Vector2(.39,.12),Vector2(home)+Vector2(.12,.45)]
	for d in [Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]:
		if model.walkable(home+d): choices.append(Vector2(home+d)+Vector2(.08,.10))
	return choices[posmod(turn,choices.size())]

func start_romance(home: Vector2i) -> void:
	romance_home=home
	romance_clock=0.0
	var rendezvous=Vector2(home)+unorient(Vector2(.43,.43))
	for d in [Vector2i(unorient(Vector2(1,0))),Vector2i(unorient(Vector2(0,1))),Vector2i(unorient(Vector2(-1,0))),Vector2i(unorient(Vector2(0,-1)))]:
		if model.walkable(home+d):
			rendezvous=Vector2(home+d)
			break
	romance_spot=rendezvous
	# Both adults approach the front, in clear view of the camera.
	person_target=rendezvous+Vector2(-.18,.06)
	if not walk_tracks.has("partner"):
		walk_tracks["partner"]={"pos":Vector2(home)+Vector2(.33,.33),"goal":rendezvous,"face":1.0,"step":0.0,"walking":true,"speed":1.2}
	walk_tracks.partner.goal=rendezvous+Vector2(.16,-.03)
	refresh()

func romantic() -> bool: return romance_clock>=0.0 and romance_clock<6.5

func chatter() -> void:
	chatter_actor="partner" if walk_tracks.has("partner") and fposmod(clock,2.0)<1.0 else "founder"
	chatter_clock=0.0

func resident_kind(id:String) -> String:
	var r:Dictionary=model.w.residents[id]
	var early:bool=int(model.w.era)<2
	if model.resident_stage(id)=="Kind": return "child_early" if early else "child_late"
	if model.resident_stage(id)=="Senior": return "elder_woman" if r.female else "elder_man"
	if int(r.variant)>0 and early: return "human_var_woman" if r.female else "human_var_man"
	return ("human_woman_early" if r.female else "human_early") if early else ("human_late" if r.female else "human_man_late")

func resident_position(id:String) -> Vector2:
	if id=="founder": return person_tile
	if walk_tracks.has(id): return walk_tracks[id].pos
	return Vector2(model.resident_anchor(id))

func resident_ids_near(t:Vector2i) -> Array[String]:
	var ids:Array[String]=[]
	for id in model.w.residents:
		if resident_position(id).distance_to(Vector2(t))<1.05: ids.append(id)
	return ids

func resident_from_screen(p:Vector2) -> String:
	var point=p-position
	var closest=""
	var distance=INF
	for id in model.w.residents:
		if id!="founder" and not walk_tracks.has(id): continue
		var foot=project(resident_position(id))
		var h=float(HEIGHTS[resident_kind(id)])*zoom
		if absf(point.x-foot.x)>25*zoom or point.y<foot.y-h or point.y>foot.y+5*zoom: continue
		var d=point.distance_to(foot-Vector2(0,h*.5))
		if d<distance: distance=d;closest=id
	return closest

# Tippen auf ein Geschenk: großzügige Trefferfläche um das gezeichnete Päckchen
func gift_from_screen(p: Vector2) -> Variant:
	if not model.has_method("gifts"): return null
	var point=p-position
	var best: Variant=null
	var dist=46.0*zoom
	for k in model.gifts():
		var gt: Vector2i=model.pos(k)
		var q=project(Vector2(gt))+Vector2(18,-8)*zoom
		var d=q.distance_to(point)
		if d<dist: dist=d; best=gt
	return best
func actor_tile_from_screen(p: Vector2) -> Variant:
	# Touching a moving animal selects its stable pen/home anchor.
	var point=p-position
	var closest: Variant=null
	var distance=40.0*zoom
	for e in object_entries:
		if not (str(e.get("id","")).begins_with("animal:") or str(e.get("id","")).begins_with("insect:")): continue
		var track: Dictionary=walk_tracks[e.id]
		var q=project(track.pos)
		q.y-=float(HEIGHTS[e.kind])*zoom*.5
		var d=q.distance_to(point)
		if d<distance:
			distance=d
			closest=e.tile
	return closest

var grass := Color("#a3ae7c")
var shadow := Color("#4b513b")
var path_color := Color("#cdb58b")
var mood_tex: Texture2D
var snow_tex: Dictionary = {}
var snow_amount := 0.0
const SNOW_SOURCES := ["oak","pine","birch","rock","huette","lager","haus","markt","werkstatt","brunnen","schule","burg","fabrik","labor","buero","kuppel","hoehle","village_atlas","landscape_atlas","large_buildings","farm_atlas","mining_buildings","life_props"]
const NO_SNOW := ["elder_man","elder_woman","human_var_man","human_var_woman","schmetterling","libelle","marienkaefer","heuschrecke","trader","strauss","erdbeere","heidelbeere","himbeere"]
const HOMES := ["huette","huette_2","huette_3","haus","haus_2","haus_3","hoehle_2","hoehle_3","langhaus","gasthaus","gemeinschaftshaus","arkologie","lager_2","lager_3","werkstatt","werkstatt_2","werkstatt_3","schule","schule_2","burg","baeckerei","raeucherei"]
var res_tex: Texture2D
var trails: Array = []
var hide_cursor := false
# Der Boden (Wiese, Ufer, Höfe, Pfade, Felder) wird nur neu gezeichnet, wenn sich daran etwas ändert –
# vorher geschah das bei jedem Spieltakt (1×/s) und kostete auf dem Fire TV spürbar Zeit.
var ground_sig := 0
var asleep: Dictionary = {}
# Kleine Deko-Objekte bekommen nur einen Kontaktschatten, keinen Hof.
const SMALL_DECOR := ["sitzbank","laterne","blumenkasten","holzstapel","vogeltraenke","blumenbeet","fackel","oelschale","stromlampe","regenfass","kompost","pfad","bruecke","garten","acker","bew_graben","friedhof"]
const WORK_ICON := {"holz":3,"stein":4,"bergbau":4,"bau":5,"bauer":6,"ernte":6,"sammeln":7,"wasser":8,"pflege":-4,"kochen":-4,"fisch":-5,"jagd":-3}

class ActorLayer extends Node2D:
	var host: Node2D
	func _draw() -> void:
		if host != null: host.draw_actors(self)

class AtmosphereLayer extends Node2D:
	var host:Node2D
	func _draw() -> void:
		if host!=null: host.draw_lights(self)

func _ready() -> void:
	texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR
	for n in NAMES:
		var tex=load("res://art/"+n+".webp") as Texture2D
		assert(tex!=null,"Missing original sprite "+n)
		textures[n]=tex
	sprite_meta=JSON.parse_string(FileAccess.get_file_as_string("res://art/sprites.json"))
	walk_tex=preload("res://art/walk_atlas.webp")
	assert(sprite_meta.walk.size()>=16)
	wild_tex=load("res://art/wildlife_atlas.webp") as Texture2D
	for k in ["wolf","wildschwein","fuchs"]:
		textures[k]=wild_tex
	village_tex=load("res://art/village_atlas.webp") as Texture2D
	for k in VILLAGE_NAMES: textures[k]=village_tex
	landscape_tex=load("res://art/landscape_atlas.webp") as Texture2D
	assert(landscape_tex!=null)
	for k in LANDSCAPE_NAMES: textures[k]=landscape_tex
	var large=load("res://art/large_buildings.webp") as Texture2D
	for k in LARGE_NAMES: textures[k]=large
	var night=load("res://art/night_wildlife.webp") as Texture2D
	for k in NIGHT_NAMES: textures[k]=night
	var crops=load("res://art/crop_atlas.webp") as Texture2D
	for k in ["emmer","barley","oats","rye","peas","lentils","carrot","cabbage","beet","maize","flax","cotton"]: textures["crop_"+k]=crops
	var farms=load("res://art/farm_atlas.webp") as Texture2D
	for k in ["regenfass","bew_graben","kompost","trockenspeicher","wassermuehle","gewaechshaus"]: textures[k]=farms
	var mine_build=load("res://art/mining_buildings.webp") as Texture2D
	for k in ["meiler","kupferofen","bronzegiesserei","eisenschmiede","bergwerk","aufbereitung"]: textures[k]=mine_build
	var mine_ores=load("res://art/mining_deposits.webp") as Texture2D
	for k in ["ore_flint","ore_copper","ore_tin","ore_iron","ore_coal","ore_gold","ore_crystal","ore_salt","cave_fungus","cave_relic","cave_stalagmite","cave_pool"]: textures[k]=mine_ores
	var wonders=load("res://art/wonders.webp") as Texture2D
	for k in sprite_meta.static:
		if str(k).begins_with("wonder_"): textures[k]=wonders
	var props=load("res://art/life_props.webp") as Texture2D
	for k in LIFE_PROPS: textures[k]=props
	for age in ["early","late"]:
		var atlas=load("res://art/actions_"+age+".webp") as Texture2D
		for action in ["chop","cook","sleep","dance"]:
			for sex in ["m","f"]:
				for frame in range(2): textures["action_%s_%s_%s_%d"%[age,action,sex,frame]]=atlas
	mood_tex=load("res://art/mood_icons.png") as Texture2D
	for n in SNOW_SOURCES:
		var base=load("res://art/"+n+".webp") as Texture2D
		var cover=load("res://art/snow/"+n+".webp") as Texture2D
		if base!=null and cover!=null: snow_tex[base]=cover
	res_tex=load("res://art/res_icons.png") as Texture2D
	season_tex=load("res://art/seasons.webp") as Texture2D
	# Noise texture is continuous and independent of the tile colors.
	terrain_tex=load("res://art/meadow_detail.webp") as Texture2D
	actors=ActorLayer.new()
	actors.host=self
	actors.texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR
	add_child(actors)
	light_layer=AtmosphereLayer.new()
	light_layer.host=self
	var glow_material=CanvasItemMaterial.new()
	glow_material.blend_mode=CanvasItemMaterial.BLEND_MODE_ADD
	light_layer.material=glow_material
	glow_tex=GradientTexture2D.new()
	glow_tex.width=96
	glow_tex.height=96
	glow_tex.fill=GradientTexture2D.FILL_RADIAL
	glow_tex.fill_from=Vector2(.5,.5)
	glow_tex.fill_to=Vector2(1.0,.5)
	var grad=Gradient.new()
	grad.offsets=PackedFloat32Array([0.0,.23,.58,1.0])
	grad.colors=PackedColorArray([Color(1,.68,.28,.65),Color(1,.64,.24,.41),Color(.95,.48,.13,.11),Color(1,.42,.1,0)])
	glow_tex.gradient=grad
	add_child(light_layer)
	initialized=true

func bind_model(m: RefCounted) -> void:
	model=m

func orient(t: Vector2) -> Vector2:
	match posmod(rotation_steps,4):
		1: return Vector2(-t.y,t.x)
		2: return -t
		3: return Vector2(t.y,-t.x)
	return t
func unorient(t: Vector2) -> Vector2:
	match posmod(rotation_steps,4):
		1: return Vector2(t.y,-t.x)
		2: return -t
		3: return Vector2(-t.y,t.x)
	return t
func project_delta(t: Vector2) -> Vector2:
	var p=orient(t)
	return Vector2((p.x-p.y)*W*.5,(p.x+p.y)*H*.5)*zoom
func project(t: Vector2) -> Vector2:
	return origin+project_delta(t-Vector2(selected))
func tile_from_screen(p: Vector2) -> Vector2i:
	var d=(p-position-origin)/zoom
	var a=d.x/(W*.5)
	var b=d.y/(H*.5)
	var q=unorient(Vector2((a+b)*.5,(b-a)*.5))+Vector2(selected)
	return Vector2i(roundi(q.x),roundi(q.y))
func rotated_step(d: Vector2i) -> Vector2i:
	return Vector2i(unorient(Vector2(d)))

func standing_point(t:Vector2i) -> Vector2:
	if model!=null and model.occupied_plot(t):
		var a:Vector2i=model.plot_anchor(t)
		for d in [Vector2i(-1,0),Vector2i(0,-1)]:
			if model.walkable(a+d): return Vector2(a+d)+Vector2(.2,.2)
	if model!=null and model.ground(t)=="water":
		var bank:Variant=model.fishing_bank(t)
		if bank!=null:
			return Vector2(bank)+Vector2(t-Vector2i(bank))*.27
	return Vector2(t)+Vector2(-.18,.34)

# Wischen auf dem Tablet: Kamera folgt dem Finger stufenlos, ohne dass die Figur springt.
func pan_view(tile: Vector2i, offset: Vector2) -> void:
	if not initialized or model==null or model.w.is_empty(): return
	if pan!=null and pan.is_running(): pan.kill()
	# Erst neu aufbauen, dann verschieben: Boden und Objekte speichern ihre Bildschirmpunkte
	# relativ zum gewählten Feld. Ohne refresh() liefen Boden und Bäume auseinander.
	if tile!=selected:
		selected=tile
		refresh()
	position=offset
func settle_view() -> void:
	panning=false
	if pan!=null and pan.is_running(): pan.kill()
	pan=create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	pan.tween_property(self,"position",Vector2.ZERO,.16)
# Bildschirm-Verschiebung → nächstliegender Feld-Schritt (Umkehrung von project_delta)
func screen_to_tile_delta(d: Vector2) -> Vector2i:
	var a=project_delta(Vector2(1,0)); var b=project_delta(Vector2(0,1))
	var det=a.x*b.y-a.y*b.x
	if absf(det)<.001: return Vector2i.ZERO
	var t=Vector2((d.x*b.y-d.y*b.x)/det,(a.x*d.y-a.y*d.x)/det)
	return Vector2i(roundi(t.x),roundi(t.y))

var panning := false
func recenter(tile: Vector2i, animate: bool=false) -> void:
	if not initialized or model==null or model.w.is_empty(): return
	# Während der Finger die Karte schiebt, darf nichts die Kamera zurücksetzen (Spieltakt, Figur, Menü)
	if panning: return
	var delta=tile-selected
	if animate and delta.length_squared()>0 and delta.length_squared()<20:
		if pan!=null and pan.is_running(): pan.kill()
		position+=project_delta(Vector2(delta))
		pan=create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		pan.tween_property(self,"position",Vector2.ZERO,.19)
	else:
		if pan!=null and pan.is_running(): pan.kill()
		position=Vector2.ZERO
	selected=tile
	if not animate:
		person_tile=standing_point(selected)
	person_target=standing_point(selected)
	refresh()

var rand_cache := {}
var rand_seed := -1
func refresh() -> void:
	if not initialized or model==null or model.w.is_empty(): return
	if int(model.w.get("seed",0))!=rand_seed:
		rand_seed=int(model.w.get("seed",0)); rand_cache.clear()
	var sig_parts:Array=[selected,zoom,model.season_index(),int(model.w.era),rotation_steps,model.w.get("fields",{}).hash(),int(model.w.tick/10) if not model.w.get("fields",{}).is_empty() else 0]
	var ground_chars:=PackedByteArray()
	rows.clear()
	visible_tiles.clear()
	object_entries.clear()
	water_points.clear()
	shoreline_cells.clear()
	var shore_set={}
	for y in range(selected.y-RADIUS,selected.y+RADIUS+1):
		for x in range(selected.x-RADIUS,selected.x+RADIUS+1):
			var t=Vector2i(x,y)
			var p=project(Vector2(t))
			# generous cull margin for tall sprites and camera motion.
			if p.x< -160 or p.x>1440 or p.y< -90 or p.y>930: continue
			var ground: String=model.ground(t)
			var k: String=model.key(t)
			var build: String=model.building(t)
			var plant: Dictionary=model.w.plants.get(k,{})
			var rr=rand_cache.get(t)
			if rr==null:
				rr=Vector2(model.rand_at(t,31),model.rand_at(t,32))
				rand_cache[t]=rr
			var rand1: float=rr.x
			var rand2: float=rr.y
			var occ: bool=model.occupied_plot(t)
			var row={"tile":t,"point":p,"ground":ground,"build":build,"r":rand1}
			rows.append(row)
			ground_chars.append(ground.unicode_at(0) if ground!="" else 32)
			if build!="" or occ: sig_parts.append([t,build,model.construction_at(t).is_empty(),model.tile(t).get("level",0),model.garden_ready(t)])
			visible_tiles[t]=row
			if ground=="water":
				water_points.append(p)
				for off in [Vector2i.ZERO,Vector2i(-1,0),Vector2i(0,-1),Vector2i(-1,-1)]: shore_set[t+off]=true
			var kind=""
			var scale_v=1.0
			if (build=="acker" or occ) and model.building(model.plot_anchor(t))=="acker" and not model.field_at(t).is_empty():
				var f:Dictionary=model.field_at(t)
				if f.crop!="" and float(f.growth)>2:
					kind="crop_"+str(f.crop)
					scale_v=.25+.65*float(f.growth)/100.0
			elif build!="":
				kind=model.building_art(t)
				var foot:int=model.footprint_size(t)
				if foot>1:
					p=project(Vector2(t)+Vector2.ONE*float(foot-1)*.5)+Vector2(0,12.0*foot*zoom)
					scale_v=1.45 if foot==2 else 2.05
				elif build=="friedhof": scale_v=[1.2,1.4,1.65,2.05][model.building_level(t)-1]
			elif occ: pass
			elif not plant.is_empty():
				kind=plant.type
				scale_v=.53+.47*float(plant.growth)/100.0
			elif ground=="wood":
				kind=["oak","pine","birch"][int(rand1*3.0)%3]
				scale_v=.80+rand2*.31
			elif ground=="cave":
				kind="hoehle"
			elif ground=="rock":
				kind="rock"
				scale_v=.8+rand2*.25
			elif ground=="wild":
				kind="blume"
				scale_v=.70+rand2*.26
			if kind.begins_with("crop_"):
				# Ein volles Feld: mehrere Pflanzen entlang der Furchen statt einer einzelnen
				for cj in range(2):
					for ck in range(3):
						var off=Vector2(lerpf(-.22,.22,float(cj)),lerpf(-.3,.3,float(ck)/2.0))+Vector2(model.rand_at(t,1200+cj*3+ck)-.5,model.rand_at(t,1210+cj*3+ck)-.5)*.06
						object_entries.append({"tile":t,"kind":kind,"point":project(Vector2(t)+off)+Vector2(0,4)*zoom,"scale":scale_v*(.62+model.rand_at(t,1220+cj*3+ck)*.12),"actor":false,"r":rand1})
			elif kind!="" and kind not in ["pfad","garten"]:
				var nudge=Vector2((rand1-.5)*12,(rand2-.5)*6)*zoom if build=="" and plant.is_empty() else Vector2.ZERO
				object_entries.append({"tile":t,"kind":kind,"point":p+nudge,"scale":scale_v,"actor":false,"r":rand1})
			# Small botanical details are scenery only, never invisible obstacles or floating shadows.
			if kind=="" and ground=="grass" and build=="" and not occ:
				var shore=false
				for d in model.DIRECTIONS:
					if model.ground(t+d)=="water": shore=true;break
				var deco=""
				if shore and rand1<.48: deco="ufergras"
				elif rand1<.12: deco="farn"
				elif rand1<.22: deco="moossteine"
				if deco!="":
					var q=p+Vector2((rand2-.5)*24,(rand1-.5)*15)*zoom
					object_entries.append({"tile":t,"kind":deco,"point":q,"scale":.72+rand2*.48,"actor":false,"r":rand1})
	# The shoreline is built from water/land samples at cell centres, not hard tile diamonds.
	for cell in shore_set:
		var mask=0
		for i in range(4):
			var dir=[Vector2i.ZERO,Vector2i.RIGHT,Vector2i(1,1),Vector2i.DOWN][i]
			if model.ground(cell+dir)=="water": mask|=1<<i
		if mask!=0: shoreline_cells.append({"cell":cell,"mask":mask})
	build_trails()
	# All villagers have individual profiles and independent positions.
	var night:bool=model.night_amount()>.6
	asleep.clear()
	for id in model.w.residents:
		if id=="founder": continue
		var r:Dictionary=model.w.residents[id]
		var t:Vector2i=model.resident_anchor(id)
		var target:Variant=model.resident_target(id)
		var goal=person_goal(t,int(r.uid))
		if target!=null: goal=standing_point(target)
		if r.job in ["ruhe","tanzen"]: goal=Vector2(t)+Vector2(.28,.28)
		# Freizeit: ab und zu den Trampelpfad entlang zum Nachbarn spazieren
		elif target==null and r.job in ["frei","spielen"] and not trails.is_empty():
			var slot=int(model.w.tick/9.0)+int(r.uid)*5
			if posmod(slot,3)!=0:
				var near:Array=[]
				for tr in trails:
					if Vector2(t).distance_to(tr[0])<2.2: near.append(tr[1])
					elif Vector2(t).distance_to(tr[1])<2.2: near.append(tr[0])
				if not near.is_empty():
					var dest:Vector2=near[posmod(slot+int(r.uid),near.size())]
					var mid=Vector2(t).lerp(dest,.5+.08*float(posmod(int(r.uid),3)-1))
					goal=mid if posmod(slot,3)==1 else dest+Vector2(.55,.55)
		# Tagesablauf: nachts gehen alle ohne laufende Arbeit nach Hause und schlafen drinnen.
		if night and target==null and not (id=="partner" and romantic()) and model.resident_home(id)!="":
			goal=Vector2(model.pos(model.resident_home(id)))+Vector2(.3,.3)
			if walk_tracks.has(id) and walk_tracks[id].pos.distance_to(goal)<.12:
				asleep[id]=true
				continue
		if id=="partner" and romantic(): goal=romance_spot+Vector2(.16,-.03)
		var q=project(goal)
		if q.x< -200 or q.x>1480 or q.y< -200 or q.y>960: continue
		dynamic_entry(id,resident_kind(id),t,goal,.95 if model.resident_stage(id)=="Kind" else 1.0,float(int(r.uid)%9)*.12,1.25 if target!=null or (id=="partner" and romantic()) else .75)
	for k in model.w.insects:
		var t:Vector2i=model.pos(k)
		if not visible_tiles.has(t): continue
		var i:Dictionary=model.w.insects[k]
		var phase:float=model.rand_at(t,91)
		var angle=float(int(model.w.tick/3.0)%6)*TAU/6.0+phase*TAU
		var goal=Vector2(t)+Vector2(cos(angle),sin(angle))*.25
		dynamic_entry("insect:"+k,i.type,t,goal,1.0,phase,.34)
	# Moving animals have world-grid positions independent of camera/anchor.
	for k in model.w.animals:
		var a: Dictionary=model.w.animals[k]
		var t: Vector2i=model.pos(k)
		var loc: Vector2i=model.animal_position(k)
		var loc_screen=project(Vector2(loc))
		if not visible_tiles.has(t) and not visible_tiles.has(loc) and (loc_screen.x< -200 or loc_screen.x>1480 or loc_screen.y< -200 or loc_screen.y>960): continue
		var r: float=model.rand_at(t,32)
		# Zwischen den Feld-Schritten des Spiels grasen/stöbern Tiere sichtbar auf ihrem Feld herum
		var goal=Vector2(loc)+Vector2(.11,.14)
		if model.fenced(k):
			# Four safe little destinations entirely inside the pen.
			var step=posmod(int(model.w.tick/2.0)+int(r*9),4)
			goal=Vector2(t)+[Vector2(-.23,-.12),Vector2(.23,-.12),Vector2(.23,.21),Vector2(-.23,.21)][step]
		dynamic_entry("animal:"+k,a.type,t,goal,1.0,r,1.9 if int(a.escape_at)>=0 else .76,0.0 if model.fenced(k) or int(a.escape_at)>=0 else .30)
	if not model.w.wildlife.is_empty():
		var wild:Dictionary=model.w.wildlife
		var spot:Vector2i=model.wild_pos()
		dynamic_entry("wildlife",wild.kind,spot,Vector2(spot),1.0,.3,1.45 if wild.retreat else .87,0.0 if wild.retreat else .34)
	if not model.w.event.is_empty():
		var t:Vector2i=model.pos(model.w.event.place)
		if visible_tiles.has(t):
			object_entries.append({"tile":t,"kind":"trader" if model.w.event.kind=="haendler" else "festtisch","point":project(Vector2(t)+unorient(Vector2(.52,.23))),"scale":1.0,"actor":false,"r":.4})
	var live: Dictionary={}
	for e in object_entries:
		if e.has("id"): live[e.id]=true
	for id in walk_tracks.keys():
		if not live.has(id): walk_tracks.erase(id)
	object_entries.sort_custom(func(a,b):return a.point.y<b.point.y)
	sig_parts.append(ground_chars.hex_encode().hash())
	var sig=sig_parts.hash()
	# Wegenetz nur neu aufbauen, wenn sich Gebäude/Gelände geändert haben (plus alle 15 s zur Sicherheit)
	var nsig=[model.w.tiles.size(),model.w.footprints.size(),model.w.construction.size(),model.w.get("fences",{}).size(),model.w.plants.size(),int(model.w.tick/15)].hash()
	if nsig!=nav_sig:
		nav_sig=nsig
		nav_dirty=true
	if sig!=ground_sig:
		ground_sig=sig
		queue_redraw()
	actors.queue_redraw()
	light_layer.queue_redraw()

# Ausgetretene Trampelpfade zwischen benachbarten Gebäuden: das Dorf wirkt verbunden statt verstreut.
var trails_sig := 0
func build_trails() -> void:
	var spots:Array[Vector2i]=[]
	for row in rows:
		if row.build=="" or row.build in SMALL_DECOR or row.ground=="water": continue
		spots.append(row.tile)
	# Pfade nur neu berechnen, wenn sich die sichtbaren Gebäude geändert haben
	var sig=[spots,model.w.footprints.size(),model.w.tiles.size()].hash()
	if sig==trails_sig: return
	trails_sig=sig
	trails.clear()
	var seen:={}
	for a in spots:
		var best:=Vector2i(9999,9999)
		var best_d:=999.0
		var second:=Vector2i(9999,9999)
		var second_d:=999.0
		for b in spots:
			if b==a: continue
			var d=Vector2(a).distance_to(Vector2(b))
			if d<best_d:
				second=best;second_d=best_d
				best=b;best_d=d
			elif d<second_d: second=b;second_d=d
		for pair in [[best,best_d],[second,second_d]]:
			var b:Vector2i=pair[0]
			if float(pair[1])>7.5 or b.x==9999: continue
			var key_v=str(mini(a.x*10000+a.y,b.x*10000+b.y))+"|"+str(maxi(a.x*10000+a.y,b.x*10000+b.y))
			if seen.has(key_v): continue
			seen[key_v]=true
			var ca=Vector2(a)+Vector2.ONE*float(model.footprint_size(a)-1)*.5
			var cb=Vector2(b)+Vector2.ONE*float(model.footprint_size(b)-1)*.5
			var ok=true
			for k in range(1,8):
				var q=Vector2i(ca.lerp(cb,float(k)/8.0).round())
				if model.ground(q) in ["water","wood","rock","cave"] or (model.building(model.plot_anchor(q)) not in ["","pfad"] and model.plot_anchor(q)!=a and model.plot_anchor(q)!=b): ok=false;break
			if ok: trails.append([ca,cb,model.rand_at(a,77)])
			if trails.size()>=60: return

# Herbstlaub und Frühlingsblüten auf der Wiese, dichter in der Nähe von Bäumen
func season_ground(t:Vector2i,p:Vector2,r:float) -> void:
	var season:int=model.season_index()
	if season!=0 and season!=2: return
	var near_tree=false
	for d in model.DIRECTIONS:
		if model.ground(t+d)=="wood": near_tree=true;break
	var n=(5 if near_tree else 0)+(1 if r>.7 else 0)
	if n==0: return
	for i in range(n):
		var q=p+Vector2((model.rand_at(t,1300+i)-.5)*W*.7,(model.rand_at(t,1310+i)-.5)*H*.6)*zoom
		var k=model.rand_at(t,1320+i)
		if season==2:
			var col=[Color("#c8642c"),Color("#e0a33a"),Color("#a8452a"),Color("#d9832f")][int(k*4.0)%4]
			ellipse(self,q,3.4*zoom,1.7*zoom,col,8)
		else:
			var col=Color("#f6d9e6") if k<.6 else Color("#fdfbf2")
			for b in range(3): ellipse(self,q+Vector2((b-1)*2.2,(b%2)*1.2)*zoom,1.5*zoom,1.0*zoom,col,6)

func yard(t:Vector2i,build:String) -> void:
	var foot:int=model.footprint_size(t)
	var c=project(Vector2(t)+Vector2.ONE*float(foot-1)*.5)
	var era:int=int(model.w.era)
	var rx=W*.5*float(foot)*zoom
	var ry=H*.5*float(foot)*zoom
	if build in SMALL_DECOR:
		if build in ["sitzbank","laterne","blumenkasten","holzstapel","vogeltraenke","fackel","oelschale","stromlampe","regenfass","kompost"]:
			ellipse(self,c+Vector2(0,3)*zoom,rx*.32,ry*.28,Color(.30,.36,.48,.16) if model.season_index()==3 else Color(.12,.16,.06,.22),16)
		return
	# Hof: festgetretene Erde (früh), Kopfsteinpflaster (Mittelalter) oder Plattenweg (Moderne)
	var base=Color(.58,.47,.32,.24) if era<4 else (Color(.60,.55,.45,.22) if era<6 else Color(.66,.62,.54,.20))
	var winter:bool=model.season_index()==3
	if winter: base=Color(.62,.64,.70,.16)
	for i in range(3):
		var j=Vector2((model.rand_at(t,701+i)-.5)*.16*rx,(model.rand_at(t,711+i)-.5)*.16*ry)
		var col=base
		col.a*=[.55,.8,1.0][i]
		ellipse(self,c+j+Vector2(0,2)*zoom,rx*[.92,.78,.6][i],ry*[.9,.76,.58][i],col,28)
	if era>=4:
		for i in range(int(6*foot)):
			var a=model.rand_at(t,730+i)*TAU
			var d=sqrt(model.rand_at(t,760+i))*.82
			var q=c+Vector2(cos(a)*rx*d,sin(a)*ry*d+4*zoom)
			ellipse(self,q,3.2*zoom,1.7*zoom,Color(.42,.40,.36,.22) if i%2==0 else Color(.92,.90,.84,.25),8)
	elif not winter:
		for i in range(int(6*foot)):
			var a=model.rand_at(t,730+i)*TAU
			var d=.55+model.rand_at(t,760+i)*.45
			var q=c+Vector2(cos(a)*rx*d,sin(a)*ry*d+4*zoom)
			for b in range(3): draw_line(q,q+Vector2((b-1)*2.0,-4.0-b%2*2.0)*zoom,Color(.36,.47,.25,.45),1.2*zoom,true)
	# Kontaktschatten: das Gebäude steht auf dem Boden statt darüber zu schweben
	ellipse(self,c+Vector2(0,6)*zoom,rx*.62,ry*.5,Color(.30,.36,.48,.16) if winter else Color(.10,.12,.05,.20),24)

func draw_trail(tr:Array) -> void:
	var a:Vector2=tr[0]; var b:Vector2=tr[1]; var r:float=tr[2]
	var mid=a.lerp(b,.5)+Vector2(b.y-a.y,a.x-b.x).normalized()*(r-.5)*.8
	var pts=PackedVector2Array()
	for k in range(17):
		var f=float(k)/16.0
		var q=a.lerp(mid,f).lerp(mid.lerp(b,f),f)
		pts.append(project(q)+Vector2(0,4)*zoom)
	var era:int=int(model.w.era)
	var col=Color(.66,.55,.38,.26) if era<4 else (Color(.66,.62,.54,.30) if era<6 else Color(.74,.72,.66,.34))
	if model.season_index()==3: col=Color(.60,.64,.72,.30)
	draw_polyline(pts,col,15*zoom,true)
	col.a*=.9
	draw_polyline(pts,col.lightened(.12),7*zoom,true)

func ellipse(c: CanvasItem,p: Vector2,rx: float,ry: float,col: Color,segments: int=20) -> void:
	var points=PackedVector2Array()
	for i in range(segments):
		var a=TAU*i/segments
		points.append(p+Vector2(cos(a)*rx,sin(a)*ry))
	c.draw_colored_polygon(points,col)
func diamond(p: Vector2,scale_v: float=1.0) -> PackedVector2Array:
	var half=Vector2(W,H)*zoom*.5*scale_v
	return PackedVector2Array([p+Vector2(0,-half.y),p+Vector2(half.x,0),p+Vector2(0,half.y),p+Vector2(-half.x,0)])
# A garden occupies its actual tile surface. The soil and furrows share
# the same projection as terrain; they are never drawn as vertical sprites.
func garden_point(t:Vector2i,offset:Vector2) -> Vector2:
	return project(Vector2(t)+offset)

func garden_surface(t:Vector2i) -> void:
	# Hochbeet aus Holzbrettern: Schatten, Bretter mit Maserung, Eckpfosten, krümelige Erde, gemischte Pflanzen.
	var level:int=model.building_level(t)
	var wet:bool=model.tile(t).get("garden_watered",false)
	var ripe:bool=model.garden_ready(t)
	var h:=6.0*zoom
	var up:=Vector2(0,-h)
	var e:=.40
	var c0=garden_point(t,Vector2(-e,-e)); var c1=garden_point(t,Vector2(e,-e))
	var c2=garden_point(t,Vector2(e,e)); var c3=garden_point(t,Vector2(-e,e))
	# weicher Schatten
	var sh=PackedVector2Array([c0+Vector2(3,4)*zoom,c1+Vector2(5,3)*zoom,c2+Vector2(4,6)*zoom,c3+Vector2(2,5)*zoom])
	draw_colored_polygon(sh,Color(.12,.16,.08,.22))
	# Vorderseiten der Bretter (die beiden unteren Kanten), dunkleres Holz
	draw_colored_polygon(PackedVector2Array([c3,c2,c2+up,c3+up]),Color("#6e4c2e"))
	draw_colored_polygon(PackedVector2Array([c2,c1,c1+up,c2+up]),Color("#5d3f26"))
	for k in range(1,3):
		var f=float(k)/3.0
		draw_line(c3.lerp(c2,0)+up*f,c2+up*f,Color(.25,.16,.09,.35),1.0*zoom,true)
		draw_line(c2+up*f,c1+up*f,Color(.22,.14,.08,.35),1.0*zoom,true)
	# Erde (leicht erhöht), feucht dunkler
	var i0=garden_point(t,Vector2(-e+.05,-e+.05))+up; var i1=garden_point(t,Vector2(e-.05,-e+.05))+up
	var i2=garden_point(t,Vector2(e-.05,e-.05))+up; var i3=garden_point(t,Vector2(-e+.05,e-.05))+up
	draw_colored_polygon(PackedVector2Array([i0,i1,i2,i3]),Color("#5a3d2a") if wet else Color("#7a573b"))
	var ctr=(i0+i2)*.5
	ellipse(self,ctr,16*zoom,8*zoom,Color("#6b4a33") if wet else Color("#8d6746"),14)
	for i in range(30):
		var q=garden_point(t,Vector2((model.rand_at(t,601+i*2)-.5)*.66,(model.rand_at(t,602+i*2)-.5)*.66))+up
		var light=model.rand_at(t,640+i)>.55
		ellipse(self,q,(1.4+model.rand_at(t,670+i))*zoom,.7*zoom,Color(.63,.47,.32,.55) if light else Color(.27,.18,.12,.45),7)
	if wet:
		for i in range(5):
			var q=garden_point(t,Vector2((model.rand_at(t,700+i)-.5)*.6,(model.rand_at(t,710+i)-.5)*.6))+up
			ellipse(self,q,1.6*zoom,.6*zoom,Color(.85,.92,1,.5),6)
	# Oberkanten der Bretter, helles Holz mit Maserung
	var rim:=PackedVector2Array([c0+up,c1+up,c2+up,c3+up,c0+up])
	draw_polyline(rim,Color("#4a321e"),4.6*zoom,true)
	draw_polyline(rim,Color("#b08455"),3.0*zoom,true)
	draw_polyline(PackedVector2Array([c3+up+Vector2(0,-.8)*zoom,c2+up+Vector2(0,-.8)*zoom,c1+up+Vector2(0,-.8)*zoom]),Color(1,.9,.7,.35),1.0*zoom,true)
	# Eckpfosten
	for q in [c0,c1,c2,c3]:
		draw_line(q+Vector2(0,1)*zoom,q+up+Vector2(0,-3)*zoom,Color("#4f3520"),4.2*zoom,true)
		draw_line(q+up+Vector2(-.6,-3)*zoom,q+Vector2(-.6,0)*zoom,Color("#9c7347"),1.6*zoom,true)
	# Pflanzen: Reihen mit Kohl, Möhren und Salat
	var rows_n:int=3 if level==1 else 4
	var cols_n:int=3 if level==1 else (4 if level==2 else 5)
	var grow:float=1.0 if ripe else .62
	for row in range(rows_n):
		var x=lerpf(-.25,.25,float(row)/float(rows_n-1))
		var kind:int=(row+int(model.rand_at(t,690)*3.0))%3
		for col in range(cols_n):
			var root=garden_point(t,Vector2(x,lerpf(-.25,.25,float(col)/float(cols_n-1))))+up
			var sz:float=grow*zoom*(1.0 if level==1 else .86)*(.9+model.rand_at(t,800+row*7+col)*.2)
			ellipse(self,root+Vector2(0,1.2)*sz,4.0*sz,1.4*sz,Color(.18,.12,.08,.35),8)
			if kind==0: cabbage(root,sz,ripe)
			elif kind==1: carrot(root,sz,ripe)
			else: lettuce(root,sz)
	if level>1:
		for i in range(8):
			var v=lerpf(-.46,.46,float(i)/7.0)
			for off in [Vector2(v,.47),Vector2(.47,v)]:
				var q=garden_point(t,off)
				ellipse(self,q,3.6*zoom,2.0*zoom,Color("#7d7a62"),9)
				ellipse(self,q-Vector2(.6,1.0)*zoom,2.6*zoom,1.2*zoom,Color("#c2b89f"),9)
	if level==3:
		for i in range(4):
			var q=garden_point(t,Vector2(-.36,lerpf(-.3,.3,float(i)/3.0)))+up
			draw_line(q,q-Vector2(0,13)*zoom,Color("#7a5a38"),2.2*zoom,true)
			for k in range(3): ellipse(self,q-Vector2(-1.5+k*1.5,6+k*3)*zoom,2.6*zoom,2.0*zoom,Color("#6f9045") if k%2==0 else Color("#90b058"),9)

func cabbage(p:Vector2,s:float,ripe:bool) -> void:
	for k in range(6):
		var a=TAU*float(k)/6.0+.3
		var q=p+Vector2(cos(a)*4.2,sin(a)*2.0-1.5)*s
		ellipse(self,q,3.6*s,2.4*s,Color("#3f6346"),9)
		ellipse(self,q-Vector2(.5,.8)*s,2.6*s,1.6*s,Color("#6f9a7a"),9)
	var head=p-Vector2(0,3.2)*s
	ellipse(self,head,(3.6 if ripe else 2.6)*s,(3.0 if ripe else 2.1)*s,Color("#9cc19a"),12)
	ellipse(self,head-Vector2(.8,1.0)*s,1.8*s,1.2*s,Color("#d3e6c4"),10)
	draw_line(head+Vector2(-2,1)*s,head+Vector2(1.5,-1.5)*s,Color(.35,.52,.36,.6),.8*s,true)

func carrot(p:Vector2,s:float,ripe:bool) -> void:
	if ripe:
		ellipse(self,p-Vector2(0,.6)*s,2.0*s,1.3*s,Color("#d9772c"),9)
		ellipse(self,p-Vector2(.5,1.0)*s,1.0*s,.6*s,Color("#f2a05a"),8)
	for k in range(5):
		var a=-PI*.5+(float(k)-2.0)*.38
		var tip=p+Vector2(cos(a)*5.0,sin(a)*7.5)*s
		draw_line(p-Vector2(0,1)*s,tip,Color("#4f7a2e"),1.0*s,true)
		for j in range(3):
			var q=(p-Vector2(0,1)*s).lerp(tip,.45+.2*float(j))
			ellipse(self,q+Vector2(1.2,0)*s,1.3*s,.7*s,Color("#79a845"),7)
			ellipse(self,q-Vector2(1.2,0)*s,1.3*s,.7*s,Color("#6a9a3c"),7)

func lettuce(p:Vector2,s:float) -> void:
	for k in range(7):
		var a=TAU*float(k)/7.0
		var q=p+Vector2(cos(a)*3.4,sin(a)*1.7-1.8)*s
		ellipse(self,q,2.8*s,2.0*s,Color("#6f9e3a"),9)
		ellipse(self,q-Vector2(.3,.6)*s,2.0*s,1.3*s,Color("#a9cf5c"),9)
	ellipse(self,p-Vector2(0,2.6)*s,2.2*s,1.6*s,Color("#d4e98a"),10)

# Acker: lebendige Erde mit plastischen Furchen, Klumpen, Steinchen und Wiesenrand.
func field_surface(t:Vector2i,p:Vector2) -> void:
	var f:Dictionary=model.field_at(t)
	var wet:bool=int(f.get("moisture",0))>=50
	draw_colored_polygon(diamond(p,1.03),Color("#6a4b35") if wet else Color("#86613f"))
	for i in range(3):
		var q=p+Vector2((model.rand_at(t,901+i)-.5)*40,(model.rand_at(t,911+i)-.5)*18)*zoom
		ellipse(self,q,(12+model.rand_at(t,921+i)*10)*zoom,(5+model.rand_at(t,931+i)*4)*zoom,Color(.56,.41,.27,.35) if i%2==0 else Color(.33,.23,.15,.25),14)
	# Furchen über die ganze Ackerfläche ausgerichtet: dunkler Graben, heller Kamm
	for j in range(5):
		var x=lerpf(-.4,.4,float(j)/4.0)
		var pts=PackedVector2Array(); var top=PackedVector2Array()
		for k in range(7):
			var y=lerpf(-.46,.46,float(k)/6.0)
			var wob=(model.rand_at(t,950+j*9+k)-.5)*.03
			var q=garden_point(t,Vector2(x+wob,y))
			pts.append(q); top.append(q-Vector2(0,1.6)*zoom)
		draw_polyline(pts,Color("#4a3322") if not wet else Color("#3b2819"),4.4*zoom,true)
		draw_polyline(top,Color("#b48a5e") if not wet else Color("#8d6a4a"),2.0*zoom,true)
	for i in range(14):
		var q=garden_point(t,Vector2((model.rand_at(t,980+i)-.5)*.86,(model.rand_at(t,995+i)-.5)*.86))
		if model.rand_at(t,1010+i)>.8:
			ellipse(self,q,2.2*zoom,1.3*zoom,Color("#8f8a7a"),8)
			ellipse(self,q-Vector2(.4,.6)*zoom,1.3*zoom,.7*zoom,Color("#cfc8b2"),7)
		else: ellipse(self,q,1.6*zoom,.8*zoom,Color(.3,.2,.13,.45),7)
	if wet:
		for i in range(4):
			var q=garden_point(t,Vector2((model.rand_at(t,1030+i)-.5)*.7,(model.rand_at(t,1040+i)-.5)*.7))
			ellipse(self,q,2.0*zoom,.7*zoom,Color(.8,.9,1,.45),6)
	# Wiesenrand an den Außenkanten des Ackers
	var a:Vector2i=model.plot_anchor(t)
	for side in [Vector2i(-1,0),Vector2i(0,-1),Vector2i(1,0),Vector2i(0,1)]:
		var nb:Vector2i=t+side
		if model.plot_anchor(nb)==a and model.occupied_plot(nb): continue
		for k in range(5):
			var along=lerpf(-.4,.4,float(k)/4.0)+(model.rand_at(t,1100+k+side.x*7+side.y*13)-.5)*.1
			var off=Vector2(side)*.47+(Vector2(0,along) if side.y==0 else Vector2(along,0))
			var q=garden_point(t,off)
			for b in range(4):
				var tip=q+Vector2((b-1.5)*2.2,-5.0-float(b%2)*2.5)*zoom
				draw_line(q,tip,Color("#55733a") if b%2==0 else Color("#7c9a4c"),1.3*zoom,true)
			if model.rand_at(t,1150+k+side.x*5+side.y*11)>.78:
				ellipse(self,q-Vector2(0,6)*zoom,1.8*zoom,1.5*zoom,Color("#f2e6a0") if k%2==0 else Color("#c9a6e0"),8)

# A marching-squares shoreline, with quadratic curves at exposed corners.
# Each patch shares exact edge crossing points with its neighbour. A diagonal
# river bend is connected; dry islands remain dry. Rendered water never changes
# the logical tile used for building, fishing, or save files.
func shore_polygon(cell:Vector2i,mask:int,threshold:float) -> PackedVector2Array:
	var result=PackedVector2Array()
	if mask==0: return result
	var corners=[Vector2.ZERO,Vector2.RIGHT,Vector2(1,1),Vector2.DOWN]
	for j in range(4):
		if (mask&(1<<j))==0: continue
		var a:Vector2=corners[j]
		result.append(project(Vector2(cell)+a))
		var next=(j+1)%4
		if (mask&(1<<next))!=0: continue
		var exit_point=a.lerp(corners[next],1.0-threshold)
		result.append(project(Vector2(cell)+exit_point))
		var lands=1
		var end=(next+1)%4
		while (mask&(1<<end))==0:
			lands+=1
			end=(end+1)%4
		var entry:Vector2=Vector2(corners[(end+3)%4]).lerp(corners[end],threshold)
		if lands==2:
			result.append(project(Vector2(cell)+entry))
		else:
			var control=Vector2(.5,.5)
			for i in range(1,9):
				var f=float(i)/8.0
				var q=exit_point.lerp(control,f).lerp(control.lerp(entry,f),f)
				result.append(project(Vector2(cell)+q))
	return result

func _draw() -> void:
	if not initialized: return
	# Continuous meadow with a soft painterly texture; no tile checkerboard.
	draw_rect(Rect2(-240,-200,1760,1120),grass)
	var phase=project_delta(Vector2(selected))
	var tile_size=512.0*zoom
	var off=Vector2(fposmod(phase.x,tile_size),fposmod(phase.y,tile_size))
	for j in range(-2,ceili(1120.0/tile_size)+2):
		for i in range(-2,ceili(1760.0/tile_size)+2):
			var season:int=model.season_index()
			var region=Rect2(Vector2(season%2,floori(season/2.0))*512.0,Vector2(512,512))
			draw_texture_rect_region(season_tex,Rect2(Vector2(i,j)*tile_size-off,Vector2.ONE*tile_size),region)
	# Overlapping rounded strips: damp grass, pale sand, shallow and deeper water.
	for band in [[.28,Color("#aab18b")],[.36,Color("#c8bda0")],[.43,Color("#9caf9d")],[.49,Color("#85a9a4")],[.59,Color("#749996")]]:
		for cell in shoreline_cells:
			var poly=shore_polygon(cell.cell,int(cell.mask),float(band[0]))
			if poly.size()>=3: draw_colored_polygon(poly,band[1])
	terrain_tone()
	for tr in trails: draw_trail(tr)
	for row in rows:
		if row.build!="" and row.ground!="water" and model.construction_at(row.tile).is_empty(): yard(row.tile,row.build)
	for row in rows:
		var p: Vector2=row.point
		var t: Vector2i=row.tile
		var r: float=row.r
		if row.ground=="water": continue
		if model.occupied_plot(t):
			var site:Dictionary=model.construction_at(t)
			if not site.is_empty():
				draw_colored_polygon(diamond(p,.94),Color(.64,.44,.24,.42))
				draw_polyline(PackedVector2Array([p+Vector2(-W*.42,0)*zoom,p+Vector2(0,H*.42)*zoom,p+Vector2(W*.42,0)*zoom]),Color("#9c794b"),2.0*zoom,true)
				if model.plot_anchor(t)==t:
					for j in range(3):
						var q=p+Vector2((j-1)*14,-5)*zoom
						draw_line(q,q-Vector2(0,29)*zoom,Color("#745333"),4*zoom,true)
						draw_line(q-Vector2(0,27)*zoom,q+Vector2(10,-30)*zoom,Color("#bb945d"),3*zoom,true)
			elif model.building(model.plot_anchor(t))=="acker":
				field_surface(t,p)
			elif model.footprint_size(model.plot_anchor(t))>1: draw_colored_polygon(diamond(p,.98),Color(.63,.50,.34,.12))
			continue
		# Sparse natural details: very subtle tonal grass patches and blades.
		if r<.56 and row.build=="":
			var q=p+Vector2((r-.26)*36,(model.rand_at(t,34)-.5)*22)*zoom
			if r<.30:
				for k in range(3):
					var loc=q+Vector2((k-1)*5,0)*zoom
					draw_line(loc,loc+Vector2(-2+k,-5-k%2)*zoom,Color(0.29,0.39,0.24,.40),1.2*zoom,true)
		if row.build=="" and row.ground in ["grass","wild"] and r>.63:
			var q=p+Vector2((model.rand_at(t,65)-.5)*34,(r-.8)*21)*zoom
			for i in range(3):
				var color=Color(.86,.86,.59,.20) if i==0 else Color(.48,.60,.34,.19)
				ellipse(self,q+Vector2((i-1)*4,2-i)*zoom,2.0*zoom,1.0*zoom,color,8)
		if row.build=="" and row.ground in ["grass","wild"]: season_ground(t,p,r)
		if row.build=="garten": garden_surface(t)
		if row.build=="pfad":
			ellipse(self,p,15*zoom,9*zoom,path_color)
			var linked=false
			for dir in [Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]:
				if model.building(t+dir) in ["pfad","bruecke"]:
					draw_line(p,project(Vector2(t+dir)),path_color,19*zoom,true)
					linked=true
			if not linked:
				draw_line(p+Vector2(-W*.19,H*.19)*zoom,p+Vector2(W*.19,-H*.19)*zoom,path_color,18*zoom,true)

# Großflächige, weiche Farbwechsel im Gras (sonnige Lichtungen, satte Senken,
# trockene Stellen) und Tiefe im Fluss – damit die Wiese nicht wie Tapete wirkt.
func terrain_tone() -> void:
	var season:int=model.season_index()
	var light=[Color(.93,.90,.55),Color(.95,.86,.48),Color(.92,.70,.38),Color(.95,.97,1.0)][season]
	var deep=[Color(.16,.30,.12),Color(.14,.28,.10),Color(.30,.22,.10),Color(.55,.62,.72)][season]
	for row in rows:
		var t:Vector2i=row.tile
		var p:Vector2=row.point
		if row.ground=="water":
			# dunklere Flussmitte, die sich zum Ufer hin aufhellt
			var edge=false
			for d in [Vector2i.LEFT,Vector2i.RIGHT]:
				if model.ground(t+d)!="water": edge=true
			if not edge:
				draw_colored_polygon(diamond(p,.82),Color(.22,.38,.42,.30))
			continue
		var n=model.smooth_noise(t,4.5,301)
		var rad=W*1.25*zoom
		if n>.62:
			draw_texture_rect(glow_tex,Rect2(p-Vector2(rad,rad*.55),Vector2(rad*2,rad*1.1)),false,Color(light.r,light.g,light.b,(n-.62)*.55))
		elif n<.36:
			draw_texture_rect(glow_tex,Rect2(p-Vector2(rad,rad*.55),Vector2(rad*2,rad*1.1)),false,Color(deep.r,deep.g,deep.b,(.36-n)*.85))
		# Waldboden: dunkler, moosiger Untergrund unter Baumgruppen
		if row.ground=="wood":
			var r2=W*.9*zoom
			draw_texture_rect(glow_tex,Rect2(p-Vector2(r2,r2*.5)+Vector2(0,4*zoom),Vector2(r2*2,r2)),false,Color(.10,.17,.07,.30))
		# trockene Erdstellen
		if row.ground=="grass" and row.build=="" and model.rand_at(t,377)<.035:
			ellipse(self,p+Vector2((row.r-.5)*20,3)*zoom,13*zoom,6*zoom,Color(.55,.44,.29,.30),14)
			ellipse(self,p+Vector2((row.r-.5)*20+3,2)*zoom,7*zoom,3*zoom,Color(.62,.51,.35,.30),10)

func fence(c: CanvasItem,p: Vector2,front: bool) -> void:
	var corners=diamond(p,.87)
	var pairs=[[0,1],[3,0]] if not front else [[1,2],[2,3]]
	var dark=Color("#73543d")
	var wood=Color("#b68e5e")
	var light=Color("#d2ab76")
	for pair in pairs:
		var a: Vector2=corners[pair[0]]
		var b: Vector2=corners[pair[1]]
		for height in [10.0,22.0]:
			var off=Vector2(0,-height*zoom)
			c.draw_line(a+off,b+off,dark,6.0*zoom,true)
			c.draw_line(a+off-Vector2(0,1.0)*zoom,b+off-Vector2(0,1.0)*zoom,wood,3.7*zoom,true)
		for t in [0.0,.5,1.0]:
			var q=a.lerp(b,t)
			c.draw_line(q,q-Vector2(0,28)*zoom,dark,8.0*zoom,true)
			c.draw_line(q-Vector2(1.3,1)*zoom,q-Vector2(1.3,27)*zoom,wood,5.0*zoom,true)
			c.draw_line(q-Vector2(2.0,2)*zoom,q-Vector2(2.0,25)*zoom,light,1.5*zoom,true)

# Frame selections use actual illustrated limb/wing poses, never a rotated
# or vertically bouncing standstill sprite. The static pose is the passing frame.
func frame_index(kind: String,gait: float,walking: bool) -> int:
	if not walking or not sprite_meta.walk.has(kind): return -1
	# Vierbeiner laufen mit fließend schwingenden Beinen (gait_draw) statt mit zwei Wechselbildern
	if LEG_SPLIT.has(kind): return -1
	var phase=posmod(floori(gait*2.0/PI),4)
	if kind in ["vogel","biene","schmetterling","libelle"]: return phase%2
	return 0 if phase==0 else (1 if phase==2 else -1)

func sprite(c: CanvasItem,kind: String,p: Vector2,sz: float=1.0, tint: Color=Color.WHITE, gait: float=0.0, walking: bool=false, face: float=1.0, lift: float=0.0) -> void:
	var tex: Texture2D=textures.get(kind)
	if tex==null: return
	var meta: Dictionary=sprite_meta.static[kind]
	var frame=frame_index(kind,gait,walking)
	if frame>=0:
		tex=village_tex if kind in VILLAGE_NAMES else (wild_tex if kind in ["wolf","wildschwein","fuchs"] else walk_tex)
		meta=sprite_meta.walk[kind][frame]
	var r: Array=meta.rect
	var src=Rect2(float(r[0]),float(r[1]),float(r[2]),float(r[3]))
	var h=height_for(kind)*zoom*sz
	var w=h*src.size.x/src.size.y
	if sprite_reveal<.999:
		var cut=src.size.y*(1.0-sprite_reveal)
		src=Rect2(src.position+Vector2(0,cut),Vector2(src.size.x,src.size.y-cut))
		c.draw_set_transform(p,0.0,Vector2(face,1.0))
		c.draw_texture_rect_region(tex,Rect2(-w*float(meta.pivot),-h*sprite_reveal,w,h*sprite_reveal),src,tint)
		c.draw_set_transform(Vector2.ZERO)
		return
	# Shadows touch the visible soles, trunk, or building foundation.
	# No remote oval on the grass below a transparent sprite margin.
	if kind in ["hund","katze","affe","schaf","pferd","elefant","huhn","kuh","human_early","human_late","human_man_late","human_woman_early","child_early","child_late","wolf","wildschwein","fuchs","elder_man","elder_woman","human_var_man","human_var_woman"]:
		# Kräftigerer Kontaktschatten mit dunklem Kern: Figuren stehen sichtbar auf dem Boden
		var rx=maxf(3.0*zoom,w*float(meta.contact)*.62)
		var ry=clampf(h*.05,1.8*zoom,5.0*zoom)
		var strength=.20 if lift==0.0 else .08
		var q=p-Vector2(0,ry*.25)
		ellipse(c,q,rx*1.15,ry*1.1,Color(.14,.17,.10,strength*.55),18)
		ellipse(c,q,rx,ry,Color(.14,.17,.10,strength),16)
		ellipse(c,q,rx*.55,ry*.55,Color(.10,.12,.07,strength*1.3),12)
	# Tiere atmen im Stand ganz leicht (kein starres Standbild)
	var breath=1.0
	if not walking and lift==0.0 and LEG_SPLIT.has(kind): breath=1.0+sin(clock*2.3+p.x*.031)*.014
	if walking and frame<0 and LEG_SPLIT.has(kind):
		# Tiere ohne gezeichnete Laufbilder: Vorder- und Hinterbeine schwingen gegengleich
		gait_draw(c,tex,src,w,h,float(meta.pivot),tint,gait,face,p-Vector2(0,lift),float(LEG_SPLIT[kind]))
		return
	c.draw_set_transform(p-Vector2(0,lift),0.0,Vector2(face,breath))
	c.draw_texture_rect_region(tex,Rect2(-w*float(meta.pivot),-h,w,h),src,tint)
	# Winter: Schneehauben auf Dächern, Baumkronen und Felsen
	if snow_amount>0.01 and frame<0 and snow_tex.has(tex) and kind not in NO_SNOW and not kind.begins_with("crop_"):
		c.draw_texture_rect_region(snow_tex[tex],Rect2(-w*float(meta.pivot),-h,w,h),src,Color(1,1,1,snow_amount*tint.a))
	c.draw_set_transform(Vector2.ZERO)

# Zielhilfe: hüpfender Pfeil und Leuchtring über dem Feld, das zum aktuellen Ziel passt
var goal_tile: Variant = null
func goal_marker(c: CanvasItem) -> void:
	if goal_tile==null or not visible_tiles.has(goal_tile): return
	var p=project(Vector2(goal_tile))
	var pulse=.5+.5*sin(clock*3.2)
	c.draw_polyline(diamond(p,1.0+.08*pulse),Color(1,.93,.55,.55+.35*pulse),2.5*zoom,true)
	var top=p-Vector2(0,(74.0+10.0*absf(sin(clock*3.0)))*zoom)
	var a=PackedVector2Array([top+Vector2(-13,-16)*zoom,top+Vector2(13,-16)*zoom,top])
	var stem=PackedVector2Array([top+Vector2(-5,-16)*zoom,top+Vector2(5,-16)*zoom,top+Vector2(5,-34)*zoom,top+Vector2(-5,-34)*zoom])
	for poly in [stem,a]:
		var sh=PackedVector2Array()
		for q in poly: sh.append(q+Vector2(2,2)*zoom)
		c.draw_colored_polygon(sh,Color(0,0,0,.28))
		c.draw_colored_polygon(poly,Color("#ffd34d"))
	c.draw_polyline(PackedVector2Array([a[0],a[2],a[1]]),Color("#8a5a00"),1.5*zoom,true)

# Wo bei jedem Tier die Beine beginnen (Anteil der Bildhöhe von oben)
const LEG_SPLIT := {"hirsch":.56,"auerochse":.64,"mammut":.68,"dachs":.70,"igel":.74,
	"schaf":.64,"kuh":.64,"pferd":.58,"hund":.62,"katze":.66,"wolf":.60,"wildschwein":.66,"fuchs":.64,"elefant":.66}
func gait_draw(c:CanvasItem,tex:Texture2D,src:Rect2,w:float,h:float,pivot:float,tint:Color,gait:float,face:float,origin:Vector2,split:float) -> void:
	var base=Transform2D(0.0,Vector2(face,1.0),0.0,origin)
	var bob=absf(sin(gait))*h*.018
	var left=-w*pivot
	# Rumpf mit leichtem Auf und Ab
	c.draw_set_transform_matrix(base)
	c.draw_texture_rect_region(tex,Rect2(left,-h-bob,w,h*split+1.0),Rect2(src.position,Vector2(src.size.x,src.size.y*split+1.0)),tint)
	# Beine: vordere und hintere Hälfte des Beinstreifens gegengleich geschert
	var hl=h*(1.0-split)
	var sy=src.size.y*split
	for half in range(2):
		var k=sin(gait+float(half)*PI)*.38
		var x0=left+float(half)*w*.5
		c.draw_set_transform_matrix(base*Transform2D(Vector2(1,0),Vector2(k,1),Vector2(x0,-hl-bob*.5)))
		c.draw_texture_rect_region(tex,Rect2(0,0,w*.5,hl+bob*.5),Rect2(src.position+Vector2(src.size.x*.5*float(half),sy),Vector2(src.size.x*.5,src.size.y-sy)),tint)
	c.draw_set_transform(Vector2.ZERO)

# Baugerüst um ein Wunder im Bau: Holzstangen bis knapp über die fertige Höhe
func scaffold(c:CanvasItem,p:Vector2,sz:float,reveal:float,kind:String) -> void:
	var h=height_for(kind)*zoom*sz
	var top=h*minf(1.0,reveal+.18)
	var half=W*.92*zoom
	var col=Color("#8a6238")
	for i in range(5):
		var x=lerpf(-half,half,float(i)/4.0)
		var y=-absf(x)*.5*H/W*0.0
		c.draw_line(p+Vector2(x,y),p+Vector2(x,y-top),col,3.0*zoom,true)
	for j in range(1,5):
		var yy=-top*float(j)/4.6
		c.draw_line(p+Vector2(-half,yy),p+Vector2(half,yy),Color("#a57b48"),2.4*zoom,true)
		c.draw_line(p+Vector2(-half,yy),p+Vector2(-half*.5,yy-top*.2),Color(.55,.4,.25,.6),1.6*zoom,true)
	c.draw_rect(Rect2(p+Vector2(-half*.35,-top-8*zoom),Vector2(half*.7,6*zoom)),Color("#c9a46a"))

func height_for(kind:String) -> float:
	if kind.begins_with("wonder_"): return float(sprite_meta.static[kind].get("height",150.0))
	if kind.begins_with("ore_"): return 42.0
	if kind in ["cave_pool","cave_fungus","cave_relic"]: return 31.0
	if kind=="cave_stalagmite": return 55.0
	if kind in ["meiler","kupferofen"]: return 62.0
	if kind in ["bronzegiesserei","eisenschmiede","bergwerk"]: return 87.0
	if kind=="aufbereitung": return 102.0
	if kind.begins_with("crop_"): return 31.0
	if kind in ["regenfass","kompost"]: return 38.0
	if kind=="bew_graben": return 27.0
	if kind=="trockenspeicher": return 62.0
	if kind in ["wassermuehle","gewaechshaus"]: return 89.0
	if not kind.begins_with("action_"): return float(HEIGHTS.get(kind,61.0))
	if "_sleep_" in kind: return 28.0
	if "_chop_" in kind: return 68.0
	return 63.0

func action_sprite(id:String,walking:bool) -> String:
	if walking or not model.w.residents.has(id) or model.resident_stage(id)=="Kind": return ""
	var r:Dictionary=model.w.residents[id]
	var action=""
	match r.job:
		"holz","kochen":
			var target:Variant=model.resident_target(id)
			if target!=null and resident_position(id).distance_to(standing_point(target))<.8: action="chop" if r.job=="holz" else "cook"
		"ruhe": action="sleep"
		"tanzen": action="dance"
	if action=="" and r.job=="frei" and model.w.event.get("kind","")=="fest" and model.w.event.get("used",false):
		if resident_position(id).distance_to(Vector2(model.pos(model.w.event.place)))<2.5: action="dance"
	if action=="": return ""
	return "action_%s_%s_%s_%d"%["early" if int(model.w.era)<2 else "late",action,"f" if r.female else "m",floori(clock*(1.1 if action=="sleep" else 3.0))%2]

func season_snow() -> float:
	if model==null or model.w.is_empty(): return 0.0
	if model.season_index()==3: return 1.0
	if model.has_method("xmas_day") and model.xmas_day()>0: return .8
	return 0.0

# Rauch aus Schornsteinen: im Herbst und Winter, abends und zur Weihnachtszeit
func chimney(c:CanvasItem,kind:String,p:Vector2,size_v:float,r:float) -> void:
	if kind not in HOMES: return
	var cold:bool=model.season_index()>=2 or snow_amount>0.0
	if not cold and night_strength<.3: return
	var h=float(HEIGHTS.get(kind,90.0))*size_v*zoom
	var top=p+Vector2((r-.5)*h*.35+h*.12,-h*.9)
	for j in range(4):
		var ph=fposmod(clock*.18+j*.25+r,1.0)
		var drift=Vector2(10+ph*26+sin(clock*.9+j+r*6.0)*5,-ph*58)*zoom
		ellipse(c,top+drift,(6+10*ph)*zoom,(4+7*ph)*zoom,Color(.90,.90,.88,.5*(1-ph)),14)

func resident_working(id:String,walking:bool) -> bool:
	if walking: return false
	var target:Variant=model.resident_target(id)
	return target!=null and resident_position(id).distance_to(standing_point(target))<.8

# Gedankenblase: zeigt, was ein Bewohner gerade tut, braucht oder sich wünscht (-99 = nichts).
func bubble_icon(id:String,working:bool,phase:float) -> int:
	var r:Dictionary=model.w.residents[id]
	var t=clock+phase*20.0
	if int(r.get("wish_joy",-1))>int(model.w.tick): return 0
	if r.job=="ruhe" or int(r.energy)<15: return 1 if fposmod(t,5.0)<3.2 else -99
	if working and WORK_ICON.has(r.job): return WORK_ICON[r.job] if fposmod(t,7.0)<3.0 else -99
	if int(r.get("hunger",0))>=50: return -2 if fposmod(t,6.0)<3.0 else -99
	if int(r.mood)<35: return 2 if fposmod(t,8.0)<3.0 else -99
	if not working and r.job in ["frei","spielen"] and walk_tracks.has(id) and not walk_tracks[id].walking:
		for other in walk_tracks:
			if other!=id and model.w.residents.has(other) and walk_tracks[other].pos.distance_to(walk_tracks[id].pos)<.75:
				if fposmod(t,6.0)<3.0: return 9
				break
	var wish=str(r.get("wish",""))
	if model.WISHES.has(wish):
		if fposmod(t,9.0)>=4.0: return -99
		var ic=int(model.WISHES[wish].icon)
		return ic if ic>=0 else -4
	if int(r.mood)>=85 and fposmod(t,15.0)<2.0: return 16
	return -99

func thought(c:CanvasItem,p:Vector2,icon:int,phase:float) -> void:
	var pop=1.0+sin(clock*3.0+phase*9.0)*.04
	var sz=34.0*zoom*pop
	var q=p+Vector2(14,-sin(clock*2.0+phase*5.0)*2.0)*zoom
	var box=Rect2(q-Vector2(sz*.5+6*zoom,sz*.5+5*zoom),Vector2(sz+12*zoom,sz+10*zoom))
	ellipse(c,box.get_center()+Vector2(1,3)*zoom,box.size.x*.52,box.size.y*.52,Color(0,0,0,.16),22)
	ellipse(c,box.get_center(),box.size.x*.52,box.size.y*.52,Color("#fbf6e8"),22)
	c.draw_circle(q+Vector2(-12*zoom,sz*.5+7*zoom),3.6*zoom,Color("#fbf6e8"),true)
	c.draw_circle(q+Vector2(-17*zoom,sz*.5+14*zoom),2.3*zoom,Color("#fbf6e8"),true)
	var tex:Texture2D=mood_tex if icon>=0 else res_tex
	var idx=icon if icon>=0 else -icon
	if icon==0:
		var glow=.5+.5*sin(clock*6.0)
		ellipse(c,q,sz*.62,sz*.62,Color(1,.86,.35,.18+.18*glow),18)
	c.draw_texture_rect_region(tex,Rect2(q-Vector2(sz,sz)*.5,Vector2(sz,sz)),Rect2(idx*96,0,96,96))

func sleigh(c:CanvasItem) -> void:
	# Alle 45 s fliegt der Weihnachtsmann mit seinen Rentieren übers Dorf – in Farbe, mit Schatten am Boden und Sternenstaub.
	var t:=fposmod(clock,45.0)
	if t>11.0: return
	# Der Schlitten fliegt über dem Dorf (Weltkoordinaten): beim Wischen wandert er mit der Karte
	# wie alles andere – er klebt nicht wie ein Aufkleber am Bildschirm.
	c.draw_set_transform(project(Vector2.ZERO)-origin)
	sleigh_draw(c,t)
	c.draw_set_transform(Vector2.ZERO)
func sleigh_draw(c:CanvasItem,t:float) -> void:
	var x:=1400.0-t*150.0
	var y:=230.0+sin(t*1.7)*16.0
	var fur:=Color("#8a5a36"); var fur_dark:=Color("#5e3b22"); var antler:=Color("#d9c39a")
	var red:=Color("#c4312f"); var gold:=Color("#e8c25a"); var ink:=Color(.18,.12,.1,.9)
	# Schatten tief unten auf der Wiese
	ellipse(c,Vector2(x-70,y+190),120,9,Color(.05,.08,.03,.07),24)
	# Sternenstaub hinter dem Schlitten
	for i in range(14):
		var f:=float(i)/14.0
		var tw:=.5+.5*sin(clock*9.0+float(i)*1.7)
		var q:=Vector2(x+34+f*150.0,y-4+sin(f*9.0+t*3.0)*9.0)
		c.draw_circle(q,(2.6-f*1.8)*(.6+tw*.4),Color(1,.92,.6,(1.0-f)*.85*tw),true)
	for i in range(4):
		var rx:=x-62.0-float(i)*40.0
		var ry:=y+sin(t*6.0+float(i))*3.0
		c.draw_line(Vector2(x-14,y-2),Vector2(rx+10,ry-4),Color("#7a4a2a"),1.6,true)
		var leg:=sin(t*14.0+float(i)*1.3)*4.0
		c.draw_line(Vector2(rx-6,ry+3),Vector2(rx-9+leg,ry+12),fur_dark,2.4,true)
		c.draw_line(Vector2(rx+6,ry+3),Vector2(rx+9-leg,ry+12),fur_dark,2.4,true)
		ellipse(c,Vector2(rx,ry),12,6,ink)
		ellipse(c,Vector2(rx,ry),11,5,fur)
		ellipse(c,Vector2(rx+1,ry+2),7,2.5,Color("#c9a27a"))
		c.draw_line(Vector2(rx-8,ry-2),Vector2(rx-11,ry-6),fur,4.0,true)
		c.draw_circle(Vector2(rx-11,ry-7),4.0,fur,true)
		c.draw_line(Vector2(rx-12,ry-10),Vector2(rx-16,ry-18),antler,1.8,true)
		c.draw_line(Vector2(rx-14,ry-15),Vector2(rx-19,ry-16),antler,1.4,true)
		c.draw_line(Vector2(rx-10,ry-10),Vector2(rx-8,ry-18),antler,1.8,true)
		c.draw_line(Vector2(rx-9,ry-15),Vector2(rx-4,ry-17),antler,1.4,true)
		c.draw_line(Vector2(rx-6,ry-2),Vector2(rx+2,ry-1),gold,1.6,true)
		if i==3:
			var glow:=.6+.4*sin(clock*5.0)
			c.draw_circle(Vector2(rx-15,ry-7),5.5,Color(1,.25,.2,.25*glow),true)
			c.draw_circle(Vector2(rx-15,ry-7),2.6,Color(1,.25,.2,.95),true)
		else: c.draw_circle(Vector2(rx-15,ry-7),1.6,fur_dark,true)
	# Schlitten mit Kufe und Geschenkesack
	c.draw_circle(Vector2(x+20,y-14),9.0,Color("#7b5a3a"),true)
	c.draw_circle(Vector2(x+20,y-14),7.5,Color("#a5794c"),true)
	var sl:=PackedVector2Array([Vector2(x-18,y-8),Vector2(x+22,y-8),Vector2(x+26,y-18),Vector2(x+30,y+4),Vector2(x-14,y+4)])
	c.draw_colored_polygon(sl,red)
	c.draw_polyline(PackedVector2Array([Vector2(x-18,y-8),Vector2(x+22,y-8),Vector2(x+26,y-18)]),gold,2.0,true)
	c.draw_line(Vector2(x-24,y+9),Vector2(x+30,y+9),gold,2.4,true)
	c.draw_arc(Vector2(x+30,y+5),4.0,-PI*.5,PI*.5,8,gold,2.4,true)
	# Weihnachtsmann
	c.draw_circle(Vector2(x+4,y-16),6.5,red,true)
	c.draw_circle(Vector2(x+4,y-24),4.4,Color("#f1c9a5"),true)
	c.draw_circle(Vector2(x+4,y-21),3.4,Color.WHITE,true)
	c.draw_colored_polygon(PackedVector2Array([Vector2(x,y-27),Vector2(x+9,y-27),Vector2(x+12,y-33)]),red)
	c.draw_circle(Vector2(x+12,y-33),1.6,Color.WHITE,true)

func weather_overlay(c:CanvasItem) -> void:
	var xmas:bool=model.has_method("xmas_day") and model.xmas_day()>0
	if xmas: sleigh(c)
	if not model.w.weather_enabled and not xmas: return
	var weather:String=model.w.weather if model.w.weather_enabled else "sonne"
	if xmas and weather not in ["regen","gewitter"]: weather="schnee"
	if weather in ["wolken","nebel","gewitter"]:
		c.draw_rect(Rect2(0,0,1280,720),Color(.60,.65,.62,.14 if weather=="nebel" else .08))
	if weather=="nebel":
		for j in range(4):
			var at=Vector2(fposmod(clock*9.0+float(j)*380.0,1800.0)-200.0,150.0+j*140.0)
			ellipse(c,at,300,55,Color(.86,.88,.84,.045),32)
	if weather not in ["regen","gewitter","schnee"]: return
	for j in range(65 if weather=="gewitter" else (120 if xmas else 42)):
		var x=fposmod(float(j)*173.2+clock*(19.0 if weather=="schnee" else -90.0),1280.0)
		var y=fposmod(float(j)*71.7+clock*(42.0 if weather=="schnee" else 510.0),720.0)
		var q=Vector2(x,y)
		if weather=="schnee": c.draw_circle(q+Vector2(sin(clock*1.3+float(j))*6.0,0),(1.3+float(j%3)*.45)*(1.7 if xmas else 1.0),Color(.97,.98,.96,.75),true)
		else: c.draw_line(q,q+Vector2(-5,17),Color(.78,.88,.95,.36),1.2,true)

func gift(c: CanvasItem,p: Vector2,big: bool,seed_v: float) -> void:
	var s:=(1.7 if big else 1.35)*zoom
	var bob:=sin(clock*2.4+seed_v)*2.0*zoom
	var base:=p+Vector2(0,-4*zoom+bob)
	ellipse(c,p+Vector2(0,4*zoom),15*s,5*s,Color(.15,.18,.1,.25))
	var w:=24.0*s
	var h:=18.0*s
	var body:=Color("#b8323a") if not big else Color("#2f7a4a")
	c.draw_rect(Rect2(base+Vector2(-w*.5,-h),Vector2(w,h)),body,true)
	c.draw_rect(Rect2(base+Vector2(-w*.55,-h-5*s),Vector2(w*1.1,6*s)),body.lightened(.12),true)
	var gold:=Color("#f2c95b")
	c.draw_rect(Rect2(base+Vector2(-2.5*s,-h-5*s),Vector2(5*s,h+5*s)),gold,true)
	c.draw_rect(Rect2(base+Vector2(-w*.55,-h-2.5*s),Vector2(w*1.1,2.6*s)),gold,true)
	c.draw_circle(base+Vector2(-5*s,-h-8*s),4.5*s,gold,true)
	c.draw_circle(base+Vector2(5*s,-h-8*s),4.5*s,gold,true)
	c.draw_rect(Rect2(base+Vector2(-w*.5,-h),Vector2(w,h)),Color(.2,.12,.08,.55),false,1.4*zoom)
	var tw:=fposmod(clock*1.3+seed_v,3.0)
	if tw<.6:
		var sp:=base+Vector2(w*.45,-h-10*s)
		var a:=1.0-absf(tw-.3)/.3
		c.draw_line(sp+Vector2(-5,0)*s,sp+Vector2(5,0)*s,Color(1,.97,.8,a),1.6*zoom,true)
		c.draw_line(sp+Vector2(0,-5)*s,sp+Vector2(0,5)*s,Color(1,.97,.8,a),1.6*zoom,true)

func draw_actors(c: CanvasItem) -> void:
	if not initialized or model==null or model.w.is_empty(): return
	# Langsam ziehende Wolkenschatten am Tag – die Landschaft wirkt lebendig
	if night_strength<.5 and model.w.get("effects",true):
		var vs=get_viewport_rect().size
		var cloudy=1.6 if str(model.w.get("weather","")) in ["wolken","regen","gewitter","nebel"] else 1.0
		for i in range(3):
			var sp=Vector2(14.0+i*5.0,5.0+i*2.0)
			var base=Vector2(fposmod(clock*sp.x+i*730.0,vs.x+900.0)-450.0,fposmod(clock*sp.y+i*410.0+180.0,vs.y+500.0)-250.0)
			var size=Vector2(520+i*120,260+i*60)*zoom
			c.draw_texture_rect(glow_tex,Rect2(base-size*.5,size),false,Color(.05,.09,.12,.10*cloudy*(1.0-night_strength*2.0)))
	# Gentle water reflections, not bright white grid lines.
	for i in range(water_points.size()):
		if i%2!=0: continue
		var p: Vector2=water_points[i]
		var r=sin(clock*.7+float(i))*.5+.5
		var length=(9.0+r*13.0)*zoom
		var q=p+Vector2(-5,2)*zoom
		c.draw_line(q-Vector2(length,0)*.5,q+Vector2(length,0)*.5,Color(.84,.90,.84,.20+.12*r),1.4*zoom,true)
		var sh=sin(clock*1.9+float(i)*2.3)
		if sh>.75: c.draw_circle(p+Vector2(6,-1)*zoom,1.3*zoom,Color(1,1,.92,(sh-.75)*2.4))
	# Selected tile has a soft golden, non-flashing outline.
	if not hide_cursor:
		var shape=diamond(origin,.9)
		c.draw_colored_polygon(shape,Color(.96,.89,.64,.15))
		var ring=shape.duplicate()
		ring.append(shape[0])
		c.draw_polyline(ring,Color("#f5e8ba"),2.7*zoom,true)
	# Draw actors sorted by their ground contacts for correct isometric occlusion.
	var entries:Array[Dictionary]=[]
	for e in object_entries:
		if romantic() and romance_clock>=1.65 and e.get("id","")=="partner": continue
		var item=e.duplicate()
		if item.has("id") and walk_tracks.has(item.id): item.point=project(walk_tracks[item.id].pos)
		entries.append(item)
	# Back fence rails and a front component sorted with actors.
	for k in model.w.fences:
		var tile: Vector2i=model.pos(k)
		if not visible_tiles.has(tile): continue
		var fp=project(Vector2(tile))
		fence(c,fp,false)
		entries.append({"tile":tile,"kind":"fence_front","point":fp+Vector2(0,H*.44*zoom),"scale":1.0,"actor":false,"r":0.0})
	var person_pos=project(person_tile)
	if romantic() and romance_clock>=1.65:
		entries.append({"kind":"couple_early" if model.w.era<2 else "couple_late","point":project(romance_spot),"scale":1.15,"actor":false,"r":0.0})
	else:
		entries.append({"tile":selected,"kind":resident_kind("founder"),"point":person_pos,"scale":1.0,"actor":true,"r":.36,"id":"founder"})
	entries.sort_custom(func(a,b):return a.point.y<b.point.y)
	var bubbles:Array=[]
	for e in entries:
		var kind: String=e.kind
		var p: Vector2=e.point
		var size_v: float=e.scale
		var r: float=e.r
		if kind=="fence_front":
			fence(c,p-Vector2(0,H*.44*zoom),true)
			continue
		var walking=false
		var step=0.0
		var face=1.0
		if e.get("id","")=="founder":
			walking=person_walking
			step=person_step
			face=person_face
		elif e.has("id") and walk_tracks.has(e.id):
			var track: Dictionary=walk_tracks[e.id]
			walking=track.walking
			step=track.step
			face=track.face
		var lift=0.0
		if e.actor and kind in ["biene","vogel","schmetterling","libelle","eule","fledermaus"]:
			lift=((11.0 if kind in ["schmetterling","libelle"] else 16.0)+sin(clock*2.0+r*TAU)*2.0)*zoom
			walking=true
			step=clock*(19.0 if kind=="biene" else 12.0)+r*TAU
		if kind in ["lager","lager_2","lager_3"]:
			var flicker=.92+.08*sin(clock*4.1)
			ellipse(c,p+Vector2(0,-20)*zoom,19*zoom,10*zoom,Color(.96,.63,.27,.15*flicker),16)
		if e.get("id","")!="" and e.get("id","")==highlight_resident:
			c.draw_arc(p-Vector2(0,1)*zoom,15*zoom,0,TAU,28,Color("#f6e3a1"),2*zoom,true)
		var art=action_sprite(str(e.get("id","")),walking)
		var rid:String=str(e.get("id",""))
		if rid!="" and rid!="founder" and model.w.residents.has(rid):
			var working=resident_working(rid,walking)
			if working and art=="":
				# Arbeitsbewegung: kurzes Bücken/Ausholen und etwas Staub an den Füßen
				# kein Hochhüpfen mehr (wirkte wie Schweben): leichtes Hin-und-her-Wiegen am Boden
				p.x+=sin(clock*5.2+r*7.0)*1.6*zoom
				var ph=fposmod(clock*1.6+r*3.0,1.0)
				if ph<.5:
					for j in range(3):
						var q=p+Vector2((j-1)*7+ph*10*(j-1),-ph*10)*zoom
						c.draw_circle(q,(2.6-ph*2.5)*zoom,Color(.78,.68,.5,.5*(1.0-ph*2.0)),true)
			var icon=bubble_icon(rid,working,r)
			if icon!=-99: bubbles.append([p-Vector2(0,float(HEIGHTS.get(kind,62.0))*size_v+18)*zoom,icon,r])
		if kind=="eule":
			if walking: art="eule_flug";lift=20*zoom
			else: lift=0.0
		if kind=="fledermaus" and floori(clock*6.0)%2==1: art="fledermaus_2"
		var tint=Color.WHITE
		if kind in ["oak","birch","apfel","birne","beere","heidelbeere","himbeere","erdbeere","weizen","blume","farn","ufergras"]:
			if model.season_index()==2: tint=Color(1.0,.79,.52)
			elif model.season_index()==3: tint=Color(.85,.88,.89)
		if kind.begins_with("wonder_") and not e.actor:
			var wt:Vector2i=model.plot_anchor(e.tile)
			sprite_reveal=model.PROG.wonder_reveal(model,wt)
			sprite(c,kind,p,size_v,tint)
			if sprite_reveal<.999: scaffold(c,p,size_v,sprite_reveal,kind)
			sprite_reveal=1.0
		else: sprite(c,art if art!="" else kind,p,size_v,tint,step,walking,face,lift)
		if not e.actor: chimney(c,kind,p,size_v,r)
		if not e.actor and model.tile(e.tile).has("facility"):
			var f: Dictionary=model.tile(e.tile).get("facility",{})
			if f.get("active",false) and f.get("remaining",0)>0:
				for j in range(3):
					var ph=fposmod(clock*.23+j*.31,1.0)
					var rise=(float(HEIGHTS.get(kind,90.0))*.66+ph*42)*zoom
					ellipse(c,p+Vector2(12+ph*14+sin(clock+j)*4,-rise)*zoom,5+6*ph,3+4*ph,Color(.84,.83,.77,.20*(1-ph)),14)
	for b in bubbles: thought(c,b[0],int(b[1]),float(b[2]))
	if not model.w.fishing.is_empty():
		var water:Vector2i=model.pos(model.w.fishing.water)
		if visible_tiles.has(water):
			var spot=project(Vector2(water))
			var bite:bool=model.fishing_ready()
			var bob=spot+Vector2(0,sin(clock*(6.0 if bite else 2.0))*(2.5 if bite else .7))*zoom
			# Ripple/float sit on the water plane, line leads to the fisherman's hand.
			for i in range(2):
				var phase=fposmod(clock*.65+i*.5,1.0)
				var points=PackedVector2Array()
				for j in range(21):
					var angle=TAU*float(j)/20.0
					points.append(spot+Vector2(cos(angle),sin(angle)*.47)*(4.0+phase*13.0)*zoom)
				c.draw_polyline(points,Color(.91,.94,.84,.55*(1.0-phase)),1.15*zoom,true)
			c.draw_circle(bob,3.3*zoom,Color("#e9ddbc"),true)
			c.draw_circle(bob-Vector2(0,1.9)*zoom,2.5*zoom,Color("#9f593e"),true)
			if person_tile.distance_to(Vector2(model.pos(model.w.fishing.bank)))<.85:
				var hand=person_pos+Vector2(9.0 if spot.x>person_pos.x else -9.0,-29.0)*zoom
				var tip=hand.lerp(spot,.47)-Vector2(0,23.0)*zoom
				c.draw_line(hand,tip,Color("#795234"),2.5*zoom,true)
				c.draw_line(hand,tip,Color("#bb9560"),1.15*zoom,true)
				c.draw_line(tip,bob,Color(.88,.85,.72,.9),1.0*zoom,true)
	if not model.w.wildlife.is_empty() and not model.w.wildlife.retreat and model.w.wildlife.kind in ["wolf","wildschwein"]:
		var wild_track:Dictionary=walk_tracks.get("wildlife",{})
		if not wild_track.is_empty():
			var sign_pos=project(wild_track.pos)-Vector2(0,float(HEIGHTS[model.w.wildlife.kind])+10)*zoom
			ellipse(c,sign_pos,7*zoom,9*zoom,Color("#f1d6a2"),12)
			c.draw_line(sign_pos-Vector2(0,5)*zoom,sign_pos+Vector2(0,1)*zoom,Color("#936542"),2*zoom,true)
			c.draw_circle(sign_pos+Vector2(0,4.0)*zoom,1.2*zoom,Color("#936542"))
	if romantic() and romance_clock>=1.65:
		var hp=project(romance_spot)
		# The embracing couple itself is sorted at its real ground contact.
		for i in range(3):
			var phase=fposmod(romance_clock*.6+i*.33,1.0)
			sprite(c,"heart",hp+Vector2(-23+i*23,-67-phase*42)*zoom,.65+phase*.2,Color(1,1,1,1.0-phase*.65))
	if chatter_clock>=0.0 and chatter_clock<1.25:
		var talk=person_pos
		if walk_tracks.has(chatter_actor): talk=project(walk_tracks[chatter_actor].pos)
		var q=talk+Vector2(13,-75)*zoom
		ellipse(c,q,17*zoom,10*zoom,Color("#efe4c9"))
		for i in range(3): c.draw_circle(q+Vector2((i-1)*7,0)*zoom,2.4*zoom,Color("#878465"),true)
	if model.w.family.home!="" and model.w.family.partner and int(model.w.family.bond)>=2 and not romantic():
		var home: Vector2i=model.pos(model.w.family.home)
		if visible_tiles.has(home):
			var hp: Vector2=project(Vector2(home))+Vector2(25,-100+sin(clock*1.3)*4)*zoom
			if int(model.w.family.due)>=0 or fposmod(clock,7.0)<2.0:
				sprite(c,"heart",hp,.86)
	if effect_time<1.5:
		var p=project(Vector2(effect_tile))
		var f=effect_time/1.5
		var tint=Color("#ccad69") if effect_kind in ["chop","build","mine"] else Color("#f4e1a0")
		tint.a=(1-f)*.8
		for j in range(6):
			var a=float(j)*TAU/6
			var q=p+Vector2(cos(a)*20*f,sin(a)*9*f-35*f)*zoom
			c.draw_circle(q,(2.8-f*1.5)*zoom,tint,true)

	# A progress bar is anchored at each visible site, not the player.
	for k in model.w.construction:
		var tile:Vector2i=model.pos(k)
		if not visible_tiles.has(tile): continue
		var site:Dictionary=model.w.construction[k]
		var v=1.0-clampf(float(int(site.until)-int(model.w.tick))/maxf(1.0,float(site.duration)),0,1)
		var q=project(Vector2(tile))-Vector2(22,35)*zoom
		c.draw_rect(Rect2(q,Vector2(44,5)*zoom),Color("#66513b"))
		c.draw_rect(Rect2(q,Vector2(44*v,5)*zoom),Color("#d8c178"))
	# Weihnachtsgeschenke obenauf, damit Figuren und Bäume sie nicht verdecken (leicht neben der Feldmitte)
	if model.has_method("gifts"):
		for k in model.gifts():
			var gt: Vector2i=model.pos(k)
			if not visible_tiles.has(gt): continue
			gift(c,project(Vector2(gt))+Vector2(18,6)*zoom,bool(model.gifts()[k].get("big",false)),float(gt.x*7+gt.y*3))
	goal_marker(c)
	weather_overlay(c)

func draw_lights(c:CanvasItem) -> void:
	if not initialized or model==null or model.w.is_empty() or night_strength<.015: return
	var count=0
	for e in object_entries:
		if e.actor: continue
		var kind:String=e.kind
		var h=float(HEIGHTS.get(kind,0))*zoom*float(e.scale)
		var p:Vector2=e.point
		if kind in ["fackel","oelschale","laterne","stromlampe","lager","lager_2","lager_3"]:
			var at=p-Vector2(0,h*.88 if kind in LIFE_PROPS or kind=="laterne" else h*.37)
			var radius=(49.0 if kind=="fackel" else 65.0 if kind in ["laterne","oelschale"] else 80.0)*zoom
			var flicker=1.0 if kind=="stromlampe" else .92+.08*sin(clock*4.1+float(e.r)*TAU)
			c.draw_texture_rect(glow_tex,Rect2(at-Vector2.ONE*radius,Vector2.ONE*radius*2),false,Color(1,.92,.7,night_strength*flicker*.80))
			if kind in ["fackel","oelschale","laterne","stromlampe"]: c.draw_circle(at,2.5*zoom,Color(1,.76,.35,night_strength*.7))
			count+=1
		elif kind in HOMES or kind in ["markt_3","warenhaus","fabrik","labor","buero","kuppel","gewaechshaus"]:
			# Warme Fenster: mehrere kleine Lichter über die Gebäudebreite verteilt
			var n=1 if kind.begins_with("huette") or kind.begins_with("hoehle") else (3 if kind in LARGE_NAMES else 2)
			var cool=kind in ["buero","labor","kuppel","fabrik","warenhaus","arkologie"]
			for j in range(n):
				var dx=(float(j)-float(n-1)*.5)*h*.42+(11*zoom if n==1 else 0.0)
				var at=p+Vector2(dx,-h*(.34+.06*float(j%2)))
				var radius=(30.0+6.0*float(n))*zoom
				var flick=.9+.1*sin(clock*2.3+float(j)*1.7+float(e.r)*9.0)
				c.draw_texture_rect(glow_tex,Rect2(at-Vector2.ONE*radius,Vector2.ONE*radius*2),false,(Color(.75,.85,1,night_strength*.55) if cool else Color(1,.78,.48,night_strength*.68))*Color(1,1,1,flick))
				c.draw_circle(at,2.2*zoom,Color(1,.86,.55,night_strength*.75*flick) if not cool else Color(.85,.92,1,night_strength*.7))
			count+=1
		if count>=26: break
	# A handful of tiny wandering fireflies, on the grass rather than buildings.
	var emitted=0
	for row in rows:
		if row.ground not in ["grass","wild"] or row.build!="" or float(row.r)>.032: continue
		var phase=float(row.r)*150.0
		var p:Vector2=row.point+Vector2(12*sin(clock*.75+phase),-14+5*cos(clock*.8+phase))*zoom
		var pulse=maxf(.0,sin(clock*1.4+phase))*night_strength
		var r=8.0*zoom
		c.draw_texture_rect(glow_tex,Rect2(p-Vector2.ONE*r,Vector2.ONE*r*2),false,Color(.95,1.0,.43,pulse*.63))
		c.draw_circle(p,1.15*zoom,Color(.89,1,.56,pulse*.8))
		emitted+=1
		if emitted>=18: break

func feedback(kind: String,t: Vector2i) -> void:
	effect_kind=kind
	effect_tile=t
	effect_time=0.0
	if actors!=null: actors.queue_redraw()

func _process(dt: float) -> void:
	if not initialized or model==null or model.w.is_empty(): return
	clock+=dt
	effect_time+=dt
	night_strength=lerpf(night_strength,float(model.night_amount()),minf(1.0,dt*1.7))
	snow_amount=season_snow()
	var tint=Color.WHITE.lerp(Color("#7786ad"),night_strength)
	# Warm evening light before moonlight. Only the world is tinted, not the HUD.
	var dusk=sin(night_strength*PI)*.19
	tint=tint.lerp(Color("#e6ba91"),dusk)
	self_modulate=tint
	actors.self_modulate=tint
	if romantic() and not model.w.family.partner: romance_clock=-1.0
	if romantic():
		romance_clock+=dt
		if romance_clock>=6.5:
			romance_clock=-1.0
			person_target=standing_point(selected)
			refresh()
	if chatter_clock>=0.0:
		chatter_clock+=dt
		if chatter_clock>=1.25: chatter_clock=-1.0
	if previous_target!=person_target:
		previous_target=person_target
		person_idle=0.0
		person_offset=Vector2.ZERO
	var fishing_here=not model.w.fishing.is_empty() and selected.distance_to(model.pos(model.w.fishing.water))<=1.0
	if fishing_here and not romantic():
		person_target=Vector2(model.pos(model.w.fishing.bank))+Vector2(model.pos(model.w.fishing.water)-model.pos(model.w.fishing.bank))*.27
		person_offset=Vector2.ZERO
	if not romantic() and not fishing_here:
		person_idle+=dt
		if person_idle>=4.0 and person_tile.distance_to(person_target+person_offset)<.02:
			person_idle=0.0
			person_offset=Vector2(.20,-.12) if person_offset==Vector2.ZERO else Vector2.ZERO
	var goal=person_target+person_offset if not romantic() else person_target
	if not romantic() and not fishing_here:
		var work:Variant=model.resident_target("founder")
		if work!=null: goal=standing_point(work)
	var old=person_tile
	var sp=1.8 if romantic() else 1.35
	if person_path_goal.distance_to(goal)>.3:
		person_path_goal=goal
		person_path=plan_path(person_tile,goal)
	person_tile=follow(person_tile,goal,person_path,dt*sp)
	var delta=project_delta(person_tile-old)
	person_walking=delta.length_squared()>.00001
	if absf(delta.x)>.015: person_face=1.0 if delta.x>0 else -1.0
	if person_walking: person_step+=delta.length()/maxf(6.0*zoom,1.0)*PI*.5
	for id in walk_tracks:
		var track: Dictionary=walk_tracks[id]
		var src: Vector2=track.pos
		var target: Vector2=track.goal
		if float(track.get("graze",0.0))>0.0: target+=graze_offset(float(track.gr),float(track.graze))
		if Vector2(track.get("path_goal",Vector2(1e9,1e9))).distance_to(target)>.6:
			track.path_goal=target
			track.path=plan_path(src,target)
		track.pos=follow(src,target,track.path,dt*float(track.speed))
		var change=project_delta(track.pos-src)
		track.walking=change.length_squared()>.00001
		if absf(change.x)>.012: track.face=1.0 if change.x>0 else -1.0
		if track.walking: track.step=float(track.step)+change.length()/maxf(4.5*zoom,1.0)*PI*.5
	frame_timer+=dt
	if frame_timer>=.067:
		frame_timer=0.0
		actors.queue_redraw()
		light_layer.queue_redraw()
