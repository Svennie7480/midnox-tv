extends Node2D
## Illustrated isometric view; the model and save format remain independent.
## Terrain draw commands are cached until the map changes. Only the small
## animated actor layer redraws at 15 fps, avoiding expensive 3D on Fire TV.
const W := 114.0
const H := 58.0
const RADIUS := 16
const NAMES := ["oak","pine","birch","rock","blume","apfel","beere","weizen","birne","huette","lager","garten","bruecke","haus","markt","werkstatt","brunnen","schule","burg","fabrik","labor","buero","kuppel","pfad","katze","hund","affe","vogel","biene","schaf","pferd","elefant","huhn","kuh","human_early","human_late","human_woman_early","human_man_late","hoehle","child_early","child_late","heart"]
const HEIGHTS := {
	"oak":142.0,"pine":150.0,"birch":133.0,"rock":66.0,"blume":43.0,"apfel":139.0,"birne":139.0,"beere":69.0,"weizen":63.0,
	"huette":101.0,"lager":78.0,"garten":65.0,"bruecke":65.0,"haus":112.0,"markt":104.0,"werkstatt":118.0,"brunnen":98.0,"schule":121.0,"burg":151.0,"fabrik":145.0,"labor":125.0,"buero":133.0,"kuppel":129.0,"pfad":45.0,
	"katze":39.0,"hund":41.0,"affe":43.0,"vogel":24.0,"biene":17.0,"schaf":50.0,"pferd":66.0,"elefant":72.0,"huhn":33.0,"kuh":62.0,"human_early":61.0,"human_late":61.0,"human_woman_early":61.0,"human_man_late":61.0,"hoehle":106.0,"child_early":40.0,"child_late":40.0,"heart":32.0
}
var model: RefCounted
var selected := Vector2i.ZERO
var rotation_steps := 0
var zoom := 1.0
var textures: Dictionary = {}
var terrain_tex: Texture2D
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
		person_tile=Vector2(selected)+Vector2(-.18,.34)
	person_target=Vector2(selected)+Vector2(-.18,.34)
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
			var animal: Dictionary=model.w.animals.get(k,{})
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
			if kind!="" and kind!="pfad":
				var nudge=Vector2((rand1-.5)*12,(rand2-.5)*6)*zoom if build=="" and plant.is_empty() else Vector2.ZERO
				object_entries.append({"tile":t,"kind":kind,"point":p+nudge,"scale":scale_v,"actor":false,"r":rand1})
			if not animal.is_empty():
				object_entries.append({"tile":t,"kind":animal.type,"point":p+Vector2(8,9)*zoom,"scale":1.0,"actor":true,"r":rand2})
			if model.HOUSING.has(build):
				var f: Dictionary=model.w.family
				var early: bool=int(model.w.era)<2
				var idx=0
				if f.home==k and f.partner:
					object_entries.append({"tile":t,"kind":"human_woman_early" if early else "human_late","point":p+Vector2(28,17)*zoom,"scale":1.0,"actor":true,"r":rand2})
				for child in f.children:
					if child.home!=k and not (child.home=="" and f.home==k): continue
					var adult: bool=int(model.w.day)-int(child.born)>=model.CHILD_GROW_DAYS
					var child_kind: String=("human_woman_early" if child.female else "human_early") if early else ("human_late" if child.female else "human_man_late")
					if not adult: child_kind="child_early" if early else "child_late"
					var dx: int=[-29,10,45,-47,0][idx%5]
					object_entries.append({"tile":t,"kind":child_kind,"point":p+Vector2(dx,26+7*(idx%3))*zoom,"scale":1.0 if adult else .95,"actor":true,"r":float(idx)*.21+rand2})
					idx+=1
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
			ellipse(self,q,17*zoom,6.7*zoom,Color(0.37,0.46,0.27,.10),12)
			if r<.30:
				for k in range(3):
					var loc=q+Vector2((k-1)*5,0)*zoom
					draw_line(loc,loc+Vector2(-2+k,-5-k%2)*zoom,Color(0.29,0.39,0.24,.40),1.2*zoom,true)
		if row.build=="pfad":
			ellipse(self,p,15*zoom,9*zoom,path_color)
			var linked=false
			for dir in [Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]:
				if model.building(t+dir) in ["pfad","bruecke"]:
					draw_line(p,project(Vector2(t+dir)),path_color,19*zoom,true)
					linked=true
			if not linked:
				draw_line(p+Vector2(-W*.19,H*.19)*zoom,p+Vector2(W*.19,-H*.19)*zoom,path_color,18*zoom,true)

func sprite(c: CanvasItem,kind: String,p: Vector2,sz: float=1.0, tint: Color=Color.WHITE) -> void:
	var tex: Texture2D=textures.get(kind)
	if tex==null: return
	var h=float(HEIGHTS[kind])*zoom*sz
	var w=h*float(tex.get_width())/float(tex.get_height())
	# Soft contact shadow made of nested translucent ellipses.
	if kind not in ["bruecke","biene","vogel","lager","heart"]:
		ellipse(c,p+Vector2(1,1)*zoom,w*.30,h*.075,Color(0.25,0.30,0.19,.12),16)
		ellipse(c,p,w*.20,h*.038,Color(0.25,0.30,0.19,.15),12)
	c.draw_texture_rect(tex,Rect2(p-Vector2(w*.5,h),Vector2(w,h)),false,tint)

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
	var entries=object_entries.duplicate()
	var person_pos=project(person_tile)
	entries.append({"tile":selected,"kind":"human_early" if model.w.era<2 else "human_man_late","point":person_pos,"scale":1.0,"actor":true,"r":.36})
	entries.sort_custom(func(a,b):return a.point.y<b.point.y)
	for e in entries:
		var kind: String=e.kind
		var p: Vector2=e.point
		var size_v: float=e.scale
		var r: float=e.r
		if e.actor:
			var motion=clock*.9+r*TAU
			p+=Vector2(sin(motion)*5.0,cos(motion*1.7)*2.5)*zoom
			if kind in ["biene","vogel"]:
				p.y-=(14+sin(motion*2.0)*5)*zoom
			if kind=="biene":
				sprite(c,kind,p+Vector2(-6,-6)*zoom,.75)
		if kind=="lager":
			var flicker=.92+.08*sin(clock*4.1)
			ellipse(c,p+Vector2(0,-20)*zoom,19*zoom,10*zoom,Color(.96,.63,.27,.15*flicker),16)
		sprite(c,kind,p,size_v)
		if kind in ["fabrik","werkstatt","lager"]:
			var f: Dictionary=model.tile(e.tile).get("facility",{})
			if f.get("active",false) and f.get("remaining",0)>0:
				for j in range(3):
					var ph=fposmod(clock*.23+j*.31,1.0)
					var rise=(float(HEIGHTS[kind])*.66+ph*42)*zoom
					ellipse(c,p+Vector2(12+ph*14+sin(clock+j)*4,-rise)*zoom,5+6*ph,3+4*ph,Color(.84,.83,.77,.20*(1-ph)),14)
	if model.w.family.home!="" and model.w.family.partner and int(model.w.family.bond)>=2:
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
	person_tile=person_tile.lerp(person_target,minf(1.0,dt*4.5))
	frame_timer+=dt
	if frame_timer>=.067:
		frame_timer=0.0
		actors.queue_redraw()
