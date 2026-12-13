extends Node2D
## Illustrated isometric view; the model and save format remain independent.
## Terrain draw commands are cached until the map changes. Only the small
## animated actor layer redraws at 15 fps, avoiding expensive 3D on Fire TV.
const W := 114.0
const H := 58.0
const RADIUS := 16
const NAMES := ["oak","pine","birch","rock","blume","apfel","beere","weizen","birne","huette","lager","garten","bruecke","haus","markt","werkstatt","brunnen","schule","burg","fabrik","labor","buero","kuppel","pfad","katze","hund","affe","vogel","biene","schaf","pferd","elefant","huhn","kuh","human_early","human_late","human_woman_early","human_man_late","hoehle","child_early","child_late","heart","couple_early","couple_late"]
const VILLAGE_NAMES := ["erdbeere","heidelbeere","himbeere","sonnenblume","kuerbis","lavendel","pilze","minze","friedhof","elder_man","elder_woman","human_var_man","human_var_woman","schmetterling","libelle","marienkaefer","heuschrecke"]
const HEIGHTS := {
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
var walk_tex: Texture2D
var wild_tex: Texture2D
var village_tex: Texture2D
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
var origin := Vector2(450,385)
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
	romance_clock=-1.0
	chatter_clock=-1.0

func dynamic_entry(id: String,kind: String,t: Vector2i,goal: Vector2,scale_v: float,phase: float,rate: float=0.65) -> void:
	if not walk_tracks.has(id):
		walk_tracks[id]={"pos":goal,"goal":goal,"face":1.0,"step":phase*TAU,"walking":false,"speed":rate}
	var track: Dictionary=walk_tracks[id]
	track.goal=goal
	track.speed=rate
	object_entries.append({"id":id,"tile":t,"kind":kind,"point":project(track.pos),"scale":scale_v,"actor":true,"r":phase})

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

class ActorLayer extends Node2D:
	var host: Node2D
	func _draw() -> void:
		if host != null: host.draw_actors(self)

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
	# Noise texture is continuous and independent of the tile colors.
	terrain_tex=preload("res://art/meadow.webp")
	actors=ActorLayer.new()
	actors.host=self
	actors.texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR
	add_child(actors)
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
	if model!=null and model.ground(t)=="water":
		var bank:Variant=model.fishing_bank(t)
		if bank!=null:
			return Vector2(bank)+Vector2(t-Vector2i(bank))*.27
	return Vector2(t)+Vector2(-.18,.34)

func recenter(tile: Vector2i, animate: bool=false) -> void:
	if not initialized or model==null or model.w.is_empty(): return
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

func refresh() -> void:
	if not initialized or model==null or model.w.is_empty(): return
	rows.clear()
	visible_tiles.clear()
	object_entries.clear()
	water_points.clear()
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
			var rand1: float=model.rand_at(t,31)
			var rand2: float=model.rand_at(t,32)
			var row={"tile":t,"point":p,"ground":ground,"build":build,"r":rand1}
			rows.append(row)
			visible_tiles[t]=row
			if ground=="water": water_points.append(p)
			var kind=""
			var scale_v=1.0
			if build!="":
				kind=build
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
			if kind!="" and kind not in ["pfad","garten"]:
				var nudge=Vector2((rand1-.5)*12,(rand2-.5)*6)*zoom if build=="" and plant.is_empty() else Vector2.ZERO
				object_entries.append({"tile":t,"kind":kind,"point":p+nudge,"scale":scale_v,"actor":false,"r":rand1})
	# All villagers have individual profiles and independent positions.
	for id in model.w.residents:
		if id=="founder": continue
		var r:Dictionary=model.w.residents[id]
		var t:Vector2i=model.resident_anchor(id)
		var target:Variant=model.resident_target(id)
		var goal=person_goal(t,int(r.uid))
		if target!=null: goal=standing_point(target)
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
		var goal=Vector2(loc)+Vector2(.11,.14)
		if model.fenced(k):
			# Four safe little destinations entirely inside the pen.
			var step=posmod(int(model.w.tick/2.0)+int(r*9),4)
			goal=Vector2(t)+[Vector2(-.23,-.12),Vector2(.23,-.12),Vector2(.23,.21),Vector2(-.23,.21)][step]
		dynamic_entry("animal:"+k,a.type,t,goal,1.0,r,1.9 if int(a.escape_at)>=0 else .76)
	if not model.w.wildlife.is_empty():
		var wild:Dictionary=model.w.wildlife
		var spot:Vector2i=model.wild_pos()
		dynamic_entry("wildlife",wild.kind,spot,Vector2(spot),1.0,.3,1.45 if wild.retreat else .87)
	var live: Dictionary={}
	for e in object_entries:
		if e.has("id"): live[e.id]=true
	for id in walk_tracks.keys():
		if not live.has(id): walk_tracks.erase(id)
	object_entries.sort_custom(func(a,b):return a.point.y<b.point.y)
	queue_redraw()
	actors.queue_redraw()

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
	var soil=PackedVector2Array()
	for d in [Vector2(-.44,-.44),Vector2(.44,-.44),Vector2(.44,.44),Vector2(-.44,.44)]:
		soil.append(garden_point(t,d))
	draw_colored_polygon(soil,Color("#70513b"))
	var inset=PackedVector2Array()
	for d in [Vector2(-.39,-.39),Vector2(.39,-.39),Vector2(.39,.39),Vector2(-.39,.39)]: inset.append(garden_point(t,d))
	draw_colored_polygon(inset,Color("#96704e") if not model.tile(t).get("garden_watered",false) else Color("#76543f"))
	# Earth flecks stay within the soil footprint.
	for i in range(24):
		var dx=(model.rand_at(t,601+i*2)-.5)*.75
		var dy=(model.rand_at(t,602+i*2)-.5)*.75
		var q=garden_point(t,Vector2(dx,dy))
		ellipse(self,q,1.8*zoom,.6*zoom,Color(.31,.21,.15,.3),8)
	var ripe:bool=model.garden_ready(t)
	for row in range(3):
		var x=-.26+row*.26
		var a=garden_point(t,Vector2(x,-.36))
		var b=garden_point(t,Vector2(x,.36))
		draw_line(a,b,Color("#573f31"),5.2*zoom,true)
		draw_line(a-Vector2(0,1.3)*zoom,b-Vector2(0,1.3)*zoom,Color("#ad8258"),2.8*zoom,true)
		for col in range(3):
			var root=garden_point(t,Vector2(x,-.27+col*.27))
			var size_v=(1.0 if ripe else .55)*zoom
			# Small concentric irregular leaf clusters, rooted on the bed.
			if row==1:
				ellipse(self,root,2.9*size_v,2.1*size_v,Color("#c58d49"),10)
				for k in range(3):
					var tip=root+Vector2((k-1)*2.7,-5.0-absf(float(k-1)))*size_v
					draw_line(root,tip,Color("#5e783b"),1.7*size_v,true)
			else:
				for k in range(5):
					var ang=TAU*float(k)/5.0
					var q=root+Vector2(cos(ang)*3.3,sin(ang)*1.8-1.5)*size_v
					ellipse(self,q,3.4*size_v,2.2*size_v,Color("#4e6c33"),9)
					ellipse(self,q-Vector2(.4,.65)*size_v,2.2*size_v,1.5*size_v,Color("#8baa55"),8)
				ellipse(self,root-Vector2(0,2)*size_v,2.0*size_v,1.1*size_v,Color("#b3bd6d"),8)


func _draw() -> void:
	if not initialized: return
	# Continuous meadow with a soft painterly texture; no tile checkerboard.
	draw_rect(Rect2(-240,-200,1760,1120),grass)
	var phase=project_delta(Vector2(selected))
	var off=Vector2(fposmod(phase.x,512.0),fposmod(phase.y,512.0))
	for j in range(-1,4):
		for i in range(-1,4):
			draw_texture_rect(terrain_tex,Rect2(Vector2(i,j)*512.0-off,Vector2(512.0,512.0)),false)
	# Sand banks first, then water. The small overlap unifies adjacent cells.
	for p in water_points:
		draw_colored_polygon(diamond(p,1.16),Color("#c4bf95"))
		ellipse(self,p,W*.47*zoom,H*.29*zoom,Color("#c4bf95"),16)
	for p in water_points:
		draw_colored_polygon(diamond(p,1.025),Color("#739b99"))
	for row in rows:
		var p: Vector2=row.point
		var t: Vector2i=row.tile
		var r: float=row.r
		if row.ground=="water": continue
		# Sparse natural details: very subtle tonal grass patches and blades.
		if r<.56 and row.build=="":
			var q=p+Vector2((r-.26)*36,(model.rand_at(t,34)-.5)*22)*zoom
			if r<.30:
				for k in range(3):
					var loc=q+Vector2((k-1)*5,0)*zoom
					draw_line(loc,loc+Vector2(-2+k,-5-k%2)*zoom,Color(0.29,0.39,0.24,.40),1.2*zoom,true)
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
	var h=float(HEIGHTS[kind])*zoom*sz
	var w=h*src.size.x/src.size.y
	# Shadows touch the visible soles, trunk, or building foundation.
	# No remote oval on the grass below a transparent sprite margin.
	if kind in ["hund","katze","affe","schaf","pferd","elefant","huhn","kuh","human_early","human_late","human_man_late","human_woman_early","child_early","child_late","wolf","wildschwein","fuchs","elder_man","elder_woman","human_var_man","human_var_woman"]:
		var rx=maxf(2.0*zoom,w*float(meta.contact)*.48)
		var ry=clampf(h*.025,1.0*zoom,3.3*zoom)
		var strength=.12 if lift==0.0 else .06
		var q=p-Vector2(0,ry*.4)
		ellipse(c,q,rx,ry,Color(.25,.30,.19,strength),16)
		ellipse(c,q,rx*.67,ry*.60,Color(.25,.30,.19,strength),12)
	c.draw_set_transform(p-Vector2(0,lift),0.0,Vector2(face,1.0))
	c.draw_texture_rect_region(tex,Rect2(-w*float(meta.pivot),-h,w,h),src,tint)
	c.draw_set_transform(Vector2.ZERO)

func draw_actors(c: CanvasItem) -> void:
	if not initialized or model==null or model.w.is_empty(): return
	# Gentle water reflections, not bright white grid lines.
	for i in range(water_points.size()):
		if i%2!=0: continue
		var p: Vector2=water_points[i]
		var r=sin(clock*.7+float(i))*.5+.5
		var length=(9.0+r*13.0)*zoom
		var q=p+Vector2(-5,2)*zoom
		c.draw_line(q-Vector2(length,0)*.5,q+Vector2(length,0)*.5,Color(.84,.90,.84,.20+.12*r),1.4*zoom,true)
	# Selected tile has a soft golden, non-flashing outline.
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
		if e.actor and kind in ["biene","vogel","schmetterling","libelle"]:
			lift=((11.0 if kind in ["schmetterling","libelle"] else 16.0)+sin(clock*2.0+r*TAU)*2.0)*zoom
			walking=true
			step=clock*(19.0 if kind=="biene" else 12.0)+r*TAU
		if kind=="lager":
			var flicker=.92+.08*sin(clock*4.1)
			ellipse(c,p+Vector2(0,-20)*zoom,19*zoom,10*zoom,Color(.96,.63,.27,.15*flicker),16)
		if e.get("id","")!="" and e.get("id","")==highlight_resident:
			c.draw_arc(p-Vector2(0,1)*zoom,15*zoom,0,TAU,28,Color("#f6e3a1"),2*zoom,true)
		sprite(c,kind,p,size_v,Color.WHITE,step,walking,face,lift)
		if kind in ["fabrik","werkstatt","lager"]:
			var f: Dictionary=model.tile(e.tile).get("facility",{})
			if f.get("active",false) and f.get("remaining",0)>0:
				for j in range(3):
					var ph=fposmod(clock*.23+j*.31,1.0)
					var rise=(float(HEIGHTS[kind])*.66+ph*42)*zoom
					ellipse(c,p+Vector2(12+ph*14+sin(clock+j)*4,-rise)*zoom,5+6*ph,3+4*ph,Color(.84,.83,.77,.20*(1-ph)),14)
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
	if not model.w.wildlife.is_empty() and not model.w.wildlife.retreat:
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

func feedback(kind: String,t: Vector2i) -> void:
	effect_kind=kind
	effect_tile=t
	effect_time=0.0
	if actors!=null: actors.queue_redraw()

func _process(dt: float) -> void:
	if not initialized or model==null or model.w.is_empty(): return
	clock+=dt
	effect_time+=dt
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
	person_tile=person_tile.move_toward(goal,dt*sp)
	var delta=project_delta(person_tile-old)
	person_walking=delta.length_squared()>.00001
	if absf(delta.x)>.015: person_face=1.0 if delta.x>0 else -1.0
	if person_walking: person_step+=delta.length()/maxf(6.0*zoom,1.0)*PI*.5
	for id in walk_tracks:
		var track: Dictionary=walk_tracks[id]
		var src: Vector2=track.pos
		var target: Vector2=track.goal
		track.pos=src.move_toward(target,dt*float(track.speed))
		var change=project_delta(track.pos-src)
		track.walking=change.length_squared()>.00001
		if absf(change.x)>.012: track.face=1.0 if change.x>0 else -1.0
		if track.walking: track.step=float(track.step)+change.length()/maxf(4.5*zoom,1.0)*PI*.5
	frame_timer+=dt
	if frame_timer>=.067:
		frame_timer=0.0
		actors.queue_redraw()
