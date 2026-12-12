extends Node3D
const STEP := 2.0
const VIEW_RADIUS := 8
const MODEL = preload("res://city_model.gd")
var city := MODEL.new()
var cursor := Vector2i.ZERO
var center := Vector2i(999999,999999)
var buildings: Dictionary = {}
var ground_nodes: Dictionary = {}
var sigs: Dictionary = {}
var material_cache: Dictionary = {}
var mesh_cache: Dictionary = {}
var scene_root := Node3D.new()
var camera := Camera3D.new()
var cursor_mesh: MeshInstance3D
var angle := .8
var zoom_target := 23.0
var elapsed := 0.0
var tick_timer := 0.0
var smoke: Array = []
var creatures: Dictionary = {}
var music := AudioStreamPlayer.new()
var sounds: Dictionary = {}
var rng := RandomNumberGenerator.new()
var hud: Label
var era_label: Label
var status: Label
var field: Label
var hint: Label
var actions: VBoxContainer
var panel: PanelContainer
var scroll: ScrollContainer
var menu := "tile"
var world_mode := true
var on_title := true
var start_mode := "discover"
var start_era := 0
var trade_from := ""
var scene_ready := false
var sky_colors := ["#86aa75","#8fb279","#94b77e","#88aa77","#9bbd84"]
func _ready() -> void:
	rng.seed=2070
	add_child(scene_root)
	build_lighting()
	create_camera()
	create_ui()
	create_audio()
	if "--selftest" in OS.get_cmdline_user_args():
		run_selftest()
		return
	if city.load_game():
		cursor=Vector2i(int(city.w.cursor[0]),int(city.w.cursor[1]))
		start_mode=city.w.mode
		start_era=int(city.w.era)
	else:
		city.new_world("discover",0,2070)
	sync_world(true)
	update_camera()
	show_title()
func mat(hex: String, metallic: float = 0.0) -> StandardMaterial3D:
	var key := hex + str(metallic)
	if material_cache.has(key):
		return material_cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(hex)
	m.roughness = 0.87
	m.metallic = metallic
	material_cache[key] = m
	return m

func add_mesh(parent: Node3D, mesh: Mesh, p: Vector3, color: String, scale_v := Vector3.ONE) -> MeshInstance3D:
	var ob := MeshInstance3D.new()
	ob.mesh = mesh
	ob.material_override = mat(color)
	ob.position = p
	ob.scale = scale_v
	parent.add_child(ob)
	return ob

func box(parent: Node3D, p: Vector3, s: Vector3, color: String) -> MeshInstance3D:
	var k="box:"+str(s)
	if not mesh_cache.has(k):
		var m := BoxMesh.new()
		m.size=s
		mesh_cache[k]=m
	return add_mesh(parent,mesh_cache[k],p,color)

func sphere(parent: Node3D, p: Vector3, s: Vector3, color: String, detail := 7) -> MeshInstance3D:
	var k="sphere:"+str(detail)
	if not mesh_cache.has(k):
		var m := SphereMesh.new()
		m.radius=1
		m.height=2
		m.radial_segments=detail
		m.rings=4
		mesh_cache[k]=m
	return add_mesh(parent,mesh_cache[k],p,color,s)

func cone(parent: Node3D, p: Vector3, radius: float, height: float, top: float, color: String) -> MeshInstance3D:
	var k="cone:%s:%s:%s"%[radius,height,top]
	if not mesh_cache.has(k):
		var m := CylinderMesh.new()
		m.bottom_radius=radius
		m.top_radius=top
		m.height=height
		m.radial_segments=8
		m.rings=1
		mesh_cache[k]=m
	return add_mesh(parent,mesh_cache[k],p,color)

func coord(tile: Vector2i) -> Vector3:
	return Vector3(tile.x * STEP, 0, tile.y * STEP)

func river_column(y: int) -> int:
	return int(round(5.0 + sin(y * 0.47) * 1.4))

func build_lighting() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color("#bfd4b9")
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color("#e1edcb")
	e.ambient_light_energy = 0.72
	env.environment = e
	add_child(env)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -36, 0)
	sun.light_color = Color("#fff0c9")
	sun.light_energy = 1.15
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 43.0
	add_child(sun)

func attach_tile(t: Vector2i, kind: String) -> Node3D:
	var ob := Node3D.new()
	ob.position = coord(t)
	scene_root.add_child(ob)
	buildings[t] = {"kind":kind,"node":ob}
	return ob

func tree_at(t: Vector2i, pine: bool) -> void:
	if buildings.has(t): return
	var ob := attach_tile(t,"tree")
	var h := rng.randf_range(2.2,3.0)
	cone(ob,Vector3(0,h*.36,0),.175,h*.72,.10,"#7a583e")
	if pine:
		for j in range(3):
			cone(ob,Vector3(0,.8+j*.51,0),1.02-j*.21,1.32,0.03,["#3c7652","#508d5b","#69a267"][j])
	else:
		sphere(ob,Vector3(-.40,h*.72,.12),Vector3(.79,.74,.65),"#4e8754")
		sphere(ob,Vector3(.37,h*.80,-.15),Vector3(.83,.82,.73),"#61965a")
		sphere(ob,Vector3(0,h*.99,.03),Vector3(.69,.72,.64),"#78aa69")
		for i in range(3):
			sphere(ob,Vector3(cos(i*2.1)*.62,h*.76,sin(i*2.1)*.58),Vector3(.095,.095,.095),"#c97957",6)
	for i in range(4):
		cone(ob,Vector3(rng.randf_range(-.8,.8),.1,rng.randf_range(-.8,.8)),.07,.2,.0,"#729552")

func rock_at(t: Vector2i) -> void:
	if buildings.has(t): return
	var ob := attach_tile(t,"rock")
	var a := sphere(ob,Vector3(-.23,.28,.1),Vector3(.55,.40,.48),"#a4aca0",5)
	a.rotation.y=.45
	sphere(ob,Vector3(.45,.17,-.25),Vector3(.31,.27,.29),"#899b91",5)

func flowers(p: Vector3) -> void:
	for i in range(4):
		var v := p+Vector3(rng.randf_range(-.8,.8),.13,rng.randf_range(-.8,.8))
		cone(scene_root,v,0.035,.25,.012,"#427d50")
		sphere(scene_root,v+Vector3(0,.13,0),Vector3(.095,.045,.095),["#f2c570","#d7a2c7","#f4e6b8"][i%3],5)

func roof(ob: Node3D, p: Vector3, w: float, d: float, h: float, color: String) -> void:
	var a := box(ob,p+Vector3(-w*.26,h*.23,0),Vector3(w*.61,.095,d),color)
	var b := box(ob,p+Vector3(w*.26,h*.23,0),Vector3(w*.61,.095,d),color)
	a.rotation.z=.55
	b.rotation.z=-.55
	var ridge := box(ob,p+Vector3(0,h*.52,0),Vector3(.12,.12,d+.08),"#8d6047")
	ridge.rotation.y=0
	for i in range(4):
		var z := -d*.42+i*d*.28
		for side in [-1.0,1.0]:
			var beam := box(ob,p+Vector3(side*w*.26,h*.27,z),Vector3(w*.62,.045,.04),"#a2654b")
			beam.rotation.z=-side*.55

func make_house(t: Vector2i) -> void:
	var ob := attach_tile(t,"house")
	box(ob,Vector3(0,.12,0),Vector3(1.74,.24,1.62),"#a5a79b")
	box(ob,Vector3(0,.86,0),Vector3(1.46,1.34,1.35),"#e8d1a5")
	for x in [-.65,.65]:
		box(ob,Vector3(x,.82,.69),Vector3(.10,1.31,.08),"#795740")
		box(ob,Vector3(x,.82,-.69),Vector3(.10,1.31,.08),"#795740")
		box(ob,Vector3(x,.82,.0),Vector3(.08,1.31,1.38),"#9b7b59")
	box(ob,Vector3(0,1.46,0),Vector3(1.58,.12,1.42),"#765943")
	roof(ob,Vector3(0,1.65,0),1.82,1.78,1.0,"#b97856")
	box(ob,Vector3(-.37,.49,.713),Vector3(.35,.66,.07),"#6b513d")
	for x in [.38,-.32]:
		box(ob,Vector3(x,1.03,.72),Vector3(.35,.32,.07),"#f3dc8e")
		box(ob,Vector3(x,1.03,.76),Vector3(.035,.32,.035),"#73583c")
		box(ob,Vector3(x,1.03,.76),Vector3(.35,.035,.035),"#73583c")
	box(ob,Vector3(.52,1.93,-.34),Vector3(.22,.65,.21),"#8e8275")
	for x in [-.72,.72]:
		sphere(ob,Vector3(x,.16,.78),Vector3(.18,.16,.13),"#659152",6)

func make_factory(t: Vector2i) -> void:
	var ob := attach_tile(t,"factory")
	box(ob,Vector3(0,.12,0),Vector3(1.92,.24,1.92),"#9da395")
	box(ob,Vector3(0,.95,0),Vector3(1.68,1.48,1.65),"#af7963")
	for y in [.34,.75,1.16,1.60]:
		box(ob,Vector3(0,y,.837),Vector3(1.68,.045,.05),"#94634d")
	for x in [-.56,0,.56]:
		box(ob,Vector3(x,1.06,.85),Vector3(.35,.45,.06),"#e5d8a6")
		box(ob,Vector3(x,1.06,.885),Vector3(.035,.45,.025),"#665f52")
		box(ob,Vector3(x,1.06,.885),Vector3(.35,.035,.025),"#665f52")
	box(ob,Vector3(0,.35,.87),Vector3(.53,.55,.06),"#72746a")
	roof(ob,Vector3(0,1.82,0),1.9,1.9,.9,"#676e5f")
	for x in [-.51,.5]:
		cone(ob,Vector3(x,2.29,-.55),.17,1.62,.135,"#976d5a")
		cone(ob,Vector3(x,3.0,-.55),.20,.12,.20,"#70665b")
		for i in range(3):
			var puff := sphere(ob,Vector3(x,3.3+i*.28,-.55),Vector3(.16+i*.06,.13+i*.05,.15+i*.05),"#d2ccba",6)
			puff.visible=false
			smoke.append({"mesh":puff,"tile":t,"index":i})
	for x in [-.69,.67]:
		box(ob,Vector3(x,.24,.98),Vector3(.31,.30,.26),"#b89865")

func make_farm(t: Vector2i) -> void:
	pass
	var ob := attach_tile(t,"farm")
	box(ob,Vector3(0,.04,0),Vector3(1.82,.08,1.8),"#9e7754")
	for x in range(4):
		box(ob,Vector3(-.65+x*.42,.065,0),Vector3(.24,.08,1.64),"#ba9264")
		for z in range(5):
			var p:=Vector3(-.65+x*.42,.23,-.71+z*.34)
			cone(ob,p,.035,.32,.014,"#728f44")
			sphere(ob,p+Vector3(0,.14,0),Vector3(.08,.13,.072),"#e4c56a",6)

func make_bridge(t: Vector2i) -> void:
	var ob := attach_tile(t,"bridge")
	for i in range(8):
		box(ob,Vector3(-.93+i*.267,.13,0),Vector3(.248,.18,1.24),"#bd9468")
	for z in [-.6,.6]:
		box(ob,Vector3(0,.43,z),Vector3(2.13,.10,.10),"#76573d")
		for x in [-.91,0,.91]:
			box(ob,Vector3(x,.26,z),Vector3(.10,.46,.10),"#866345")

func make_sheep(p: Vector3) -> void:
	var ob := Node3D.new()
	scene_root.add_child(ob)
	ob.position=p
	sphere(ob,Vector3(0,.45,0),Vector3(.38,.32,.52),"#eee9d4",7)
	sphere(ob,Vector3(.02,.48,.43),Vector3(.19,.20,.20),"#74786b",6)
	for x in [-.2,.2]:
		for z in [-.25,.25]:
			cone(ob,Vector3(x,.16,z),.055,.32,.045,"#6e6657")


func make_hut(t: Vector2i) -> void:
	var ob=attach_tile(t,"huette")
	box(ob,Vector3(0,.08,0),Vector3(1.6,.16,1.55),"#ac9472")
	cone(ob,Vector3(0,.76,0),.78,1.4,.35,"#ae7950")
	cone(ob,Vector3(0,1.33,0),.94,1.1,.03,"#c8a168")
	box(ob,Vector3(0,.33,.70),Vector3(.44,.66,.10),"#614b39")
	for x in [-.55,.55]: cone(ob,Vector3(x,.55,.48),.045,1.1,.035,"#806046")
func make_fire(t: Vector2i) -> void:
	var ob=attach_tile(t,"lager")
	for i in range(10):
		var a=i*TAU/10
		sphere(ob,Vector3(cos(a)*.65,.12,sin(a)*.65),Vector3(.16,.12,.15),"#9d9a87",6)
	for a in [0.7,-0.7]:
		var logg=box(ob,Vector3(0,.18,0),Vector3(.20,.18,1.0),"#80563a")
		logg.rotation.y=a
	cone(ob,Vector3(0,.48,0),.35,.72,.02,"#e89146")
	cone(ob,Vector3(.08,.36,.05),.20,.48,.01,"#fbd276")
func make_special(t: Vector2i,k: String) -> void:
	match k:
		"huette": make_hut(t)
		"haus": make_house(t)
		"fabrik": make_factory(t)
		"garten": make_farm(t)
		"bruecke": make_bridge(t)
		"lager": make_fire(t)
		"pfad":
			var ob=attach_tile(t,k)
			box(ob,Vector3(0,.02,0),Vector3(2.0,.04,1.4),"#c5ac7a")
		"brunnen":
			var ob=attach_tile(t,k)
			cone(ob,Vector3(0,.25,0),.68,.5,.68,"#8e9d9b")
			cone(ob,Vector3(0,.52,0),.49,.03,.49,"#65b8bb")
			for x in [-.65,.65]: box(ob,Vector3(x,1.04,0),Vector3(.12,1.72,.12),"#886247")
			roof(ob,Vector3(0,1.85,0),1.5,1.25,.75,"#b07550")
		"kuppel":
			var ob=attach_tile(t,k)
			cone(ob,Vector3(0,.14,0),.92,.28,.92,"#a8c5c2")
			sphere(ob,Vector3(0,.76,0),Vector3(.83,.81,.83),"#71bdc4",12)
			box(ob,Vector3(0,.28,.81),Vector3(.65,.56,.22),"#51797f")
		"burg":
			var ob=attach_tile(t,k)
			box(ob,Vector3(0,1.15,0),Vector3(1.45,2.3,1.45),"#a1a6a4")
			for x in [-.64,0,.64]:
				for z in [-.64,.64]: box(ob,Vector3(x,2.48,z),Vector3(.32,.36,.33),"#a1a6a4")
			box(ob,Vector3(0,.46,.75),Vector3(.40,.92,.08),"#664f40")
			box(ob,Vector3(0,1.64,.75),Vector3(.18,.42,.07),"#5b6d75")
		"markt":
			var ob=attach_tile(t,k)
			box(ob,Vector3(0,.06,0),Vector3(1.8,.12,1.65),"#c1aa80")
			for x in [-.75,.75]:
				for z in [-.60,.60]: box(ob,Vector3(x,.87,z),Vector3(.09,1.6,.09),"#815d40")
			for i in range(5): box(ob,Vector3(-.64+i*.32,1.68,0),Vector3(.32,.13,1.55),"#c77964" if i%2==0 else "#f1ddb3")
			box(ob,Vector3(0,.47,.35),Vector3(1.5,.58,.55),"#a17b55")
			for i in range(4): sphere(ob,Vector3(-.52+i*.34,.85,.35),Vector3(.13,.11,.13),"#d9b85e" if i%2==0 else "#bf7256",6)
		_:
			var ob=attach_tile(t,k)
			var color: String=city.data.BUILD[k].color
			box(ob,Vector3(0,.11,0),Vector3(1.87,.22,1.78),"#a9af9e")
			box(ob,Vector3(0,.92,0),Vector3(1.64,1.4,1.5),color)
			if k in ["labor","buero"]:
				box(ob,Vector3(0,1.71,0),Vector3(1.8,.18,1.65),"#57767a")
			else:
				roof(ob,Vector3(0,1.72,0),1.85,1.8,.85,"#a47755")
			for x in [-.52,.52]:
				box(ob,Vector3(x,1.07,.77),Vector3(.42,.46,.07),"#f1dca6" if k not in ["labor","buero"] else "#d5eeed")
				box(ob,Vector3(x,1.07,.81),Vector3(.045,.46,.025),"#52717a")
			box(ob,Vector3(0,.41,.79),Vector3(.40,.82,.07),"#6c5947")

func make_plant(t: Vector2i,p: Dictionary) -> void:
	var def=city.data.PLANTS[p.type]
	if def.kind=="tree":
		tree_at(t,false)
		var ob: Node3D=buildings[t].node
		ob.scale=Vector3.ONE*(.55+float(p.growth)*.0045)
		if p.growth>=100:
			for i in range(5):
				var a=i*TAU/5
				sphere(ob,Vector3(cos(a)*.64,1.8+sin(a)*.2,sin(a)*.64),Vector3(.11,.11,.11),str(p.traits.color),6)
	elif def.kind=="crop":
		make_farm(t)
		var ob: Node3D=buildings[t].node
		ob.scale.y=.45+float(p.growth)*.0055
	else:
		var ob=attach_tile(t,"plant")
		for i in range(6):
			var a=i*TAU/6
			var pos=Vector3(cos(a)*.45,.30,sin(a)*.45)
			if def.kind=="flower":
				cone(ob,pos,.025,.42,.02,"#4f8d52")
				sphere(ob,pos+Vector3(0,.22,0),Vector3(.13,.07,.13),str(p.traits.color),6)
			else:
				sphere(ob,pos,Vector3(.30,.32,.30),"#5a925c",6)
				if p.growth>=100: sphere(ob,pos+Vector3(.12,.23,.07),Vector3(.11,.11,.11),str(p.traits.color),6)
		ob.scale=Vector3.ONE*(.6+float(p.growth)*.004)

func make_creature(t: Vector2i,k: String) -> void:
	var ob=Node3D.new()
	scene_root.add_child(ob)
	ob.position=coord(t)
	creatures[t]=ob
	var colors={"katze":"#c99362","hund":"#b48b65","affe":"#a17850","vogel":"#658fb6","biene":"#e6bc5a","schaf":"#eee9d4","pferd":"#9e7353","elefant":"#a0a9a4","huhn":"#f0d9b1","kuh":"#e6d9ba"}
	var col: String=colors[k]
	if k=="biene":
		for i in range(4):
			var p=Vector3(cos(i*2.1)*.55,.7+i*.12,sin(i*2.1)*.6)
			sphere(ob,p,Vector3(.10,.09,.15),col,6)
			sphere(ob,p+Vector3(0,.03,.04),Vector3(.10,.09,.055),"#614c34",6)
			for s in [-1,1]: sphere(ob,p+Vector3(s*.09,.10,0),Vector3(.10,.025,.08),"#dfefe8",6)
		return
	if k in ["vogel","huhn"]:
		var h=.9 if k=="vogel" else .37
		sphere(ob,Vector3(0,h,0),Vector3(.22,.22,.30),col,7)
		sphere(ob,Vector3(0,h+.19,.21),Vector3(.14,.15,.15),col,6)
		sphere(ob,Vector3(0,h+.15,.35),Vector3(.075,.06,.11),"#e8a453",6)
		for s in [-1,1]: sphere(ob,Vector3(s*.24,h,.02),Vector3(.20,.05,.16),col,6)
		return
	var large=k in ["elefant","kuh","pferd"]
	var scale_v=1.3 if large else .78
	sphere(ob,Vector3(0,.43,0),Vector3(.32,.30,.49)*scale_v,col,8)
	sphere(ob,Vector3(0,.54,.48*scale_v),Vector3(.22,.23,.24)*scale_v,col,7)
	for x in [-.21,.21]:
		for z in [-.29,.28]: cone(ob,Vector3(x*scale_v,.19,z*scale_v),.055*scale_v,.38,.045*scale_v,col)
	for x in [-.12,.12]:
		sphere(ob,Vector3(x,.74,.43*scale_v),Vector3(.085,.13,.075),col,6)
		sphere(ob,Vector3(x,.59,.65*scale_v),Vector3(.032,.032,.032),"#473a32",6)
	if k in ["katze","hund","affe"]:
		var tail=cone(ob,Vector3(0,.55,-.51),.05,.45,.025,col)
		tail.rotation.x=-.45
	if k=="elefant": cone(ob,Vector3(0,.31,.85),.10,.55,.07,col)
	if k=="kuh": sphere(ob,Vector3(.29,.50,.0),Vector3(.08,.17,.22),"#705d4c",6)

func clear_tile(t: Vector2i) -> void:
	if buildings.has(t):
		buildings[t].node.queue_free()
		buildings.erase(t)
	if creatures.has(t):
		creatures[t].queue_free()
		creatures.erase(t)
	if ground_nodes.has(t):
		ground_nodes[t].queue_free()
		ground_nodes.erase(t)
	sigs.erase(t)

func sync_world(force: bool=false) -> void:
	if force or absi(cursor.x-center.x)>2 or absi(cursor.y-center.y)>2: center=cursor
	for t in sigs.keys():
		if absi(t.x-center.x)>VIEW_RADIUS or absi(t.y-center.y)>VIEW_RADIUS: clear_tile(t)
	for y in range(center.y-VIEW_RADIUS,center.y+VIEW_RADIUS+1):
		for x in range(center.x-VIEW_RADIUS,center.x+VIEW_RADIUS+1):
			var t=Vector2i(x,y)
			var k=city.key(t)
			var g=city.ground(t)
			var b=city.building(t)
			var plant=city.w.plants.get(k,{})
			var animal=city.w.animals.get(k,{})
			var sig=g+"|"+b+"|"+(str(plant.type)+str(int(plant.growth/25.0)) if not plant.is_empty() else "")+"|"+str(animal.get("type",""))
			if sigs.get(t,"")==sig: continue
			clear_tile(t)
			sigs[t]=sig
			rng.seed=absi(hash(k+str(int(city.w.seed))))
			var ground_node=Node3D.new()
			scene_root.add_child(ground_node)
			ground_node.position=coord(t)
			ground_nodes[t]=ground_node
			var col: String="#56b1b1" if g=="water" else sky_colors[int(city.rand_at(t,3)*sky_colors.size())%sky_colors.size()]
			var plane=box(ground_node,Vector3(0,-.18 if g!="water" else -.25,0),Vector3(STEP,.36,STEP),col)
			plane.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if g=="water":
				box(ground_node,Vector3(.2,-.06,.45),Vector3(.65,.009,.035),"#8bd0c8")
			if b!="": make_special(t,b)
			elif not plant.is_empty(): make_plant(t,plant)
			elif g=="wood": tree_at(t,city.rand_at(t,6)<.4)
			elif g=="rock": rock_at(t)
			elif g=="wild": 
				for i in range(3):
					var p=Vector3(rng.randf_range(-.6,.6),.18,rng.randf_range(-.6,.6))
					sphere(ground_node,p,Vector3(.15,.07,.15),"#e7ca85",5)
			if not animal.is_empty(): make_creature(t,animal.type)
	smoke=smoke.filter(func(v):return is_instance_valid(v.mesh) and not v.mesh.get_parent().is_queued_for_deletion())

func create_camera() -> void:
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.size=23.0
	camera.current=true
	add_child(camera)
	var ring=TorusMesh.new()
	ring.inner_radius=.86
	ring.outer_radius=1.0
	ring.rings=24
	ring.ring_segments=8
	cursor_mesh=add_mesh(scene_root,ring,Vector3.ZERO,"#fff3b1")
	cursor_mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func update_camera() -> void:
	var target=coord(cursor)+Vector3(0,.6,0)
	camera.position=target+Vector3(cos(angle)*15,18,sin(angle)*15)
	camera.look_at(target)
	camera.h_offset=3.5
	cursor_mesh.position=coord(cursor)+Vector3(0,.10,0)

func create_audio() -> void:
	music.stream=preload("res://audio/meadow.ogg")
	(music.stream as AudioStreamOggVorbis).loop=true
	music.volume_db=-13.0
	add_child(music)
	if DisplayServer.get_name()!="headless": music.play()
	for k in ["chop","mine","factory","collect","build","fire","harvest","click"]:
		var p=AudioStreamPlayer.new()
		p.stream=load("res://audio/"+k+".wav")
		p.volume_db=-5
		add_child(p)
		sounds[k]=p

func sfx(s: String) -> void:
	if city.w.get("effects",true) and DisplayServer.get_name()!="headless" and sounds.has(s): sounds[s].play()

func label(txt: String,sz: int) -> Label:
	var l=Label.new()
	l.text=txt
	l.add_theme_font_size_override("font_size",sz)
	l.add_theme_color_override("font_color",Color("#f5eed9"))
	return l

func style_box(col: String,r: int=12) -> StyleBoxFlat:
	var b=StyleBoxFlat.new()
	b.bg_color=Color(col)
	b.set_corner_radius_all(r)
	b.content_margin_left=14
	b.content_margin_right=14
	b.content_margin_top=8
	b.content_margin_bottom=8
	return b

func button_style(b: Button) -> void:
	b.add_theme_stylebox_override("normal",style_box("#36554b",9))
	b.add_theme_stylebox_override("hover",style_box("#507963",9))
	b.add_theme_stylebox_override("pressed",style_box("#6d8758",9))
	var focus=style_box("#447360",9)
	focus.set_border_width_all(3)
	focus.border_color=Color("#f2d49c")
	b.add_theme_stylebox_override("focus",focus)
	b.add_theme_font_size_override("font_size",19)

func create_ui() -> void:
	var layer=CanvasLayer.new()
	add_child(layer)
	var ui=Control.new()
	layer.add_child(ui)
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var header=PanelContainer.new()
	ui.add_child(header)
	header.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	header.offset_left=26
	header.offset_right=-26
	header.offset_top=20
	header.offset_bottom=107
	header.add_theme_stylebox_override("panel",style_box("#213c35f2"))
	var top=VBoxContainer.new()
	header.add_child(top)
	era_label=label("MIDNOX  /  TINY CITY 3D",23)
	top.add_child(era_label)
	hud=label("",18)
	top.add_child(hud)
	panel=PanelContainer.new()
	ui.add_child(panel)
	panel.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE)
	panel.offset_left=-366
	panel.offset_right=-26
	panel.offset_top=125
	panel.offset_bottom=-74
	panel.add_theme_stylebox_override("panel",style_box("#203b34f5"))
	var v=VBoxContainer.new()
	v.add_theme_constant_override("separation",7)
	panel.add_child(v)
	field=label("",22)
	field.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	v.add_child(field)
	status=label("",17)
	status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	status.custom_minimum_size.y=68
	v.add_child(status)
	scroll=ScrollContainer.new()
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	scroll.follow_focus=true
	scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
	v.add_child(scroll)
	actions=VBoxContainer.new()
	actions.add_theme_constant_override("separation",7)
	actions.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	scroll.add_child(actions)
	var foot=PanelContainer.new()
	ui.add_child(foot)
	foot.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	foot.offset_left=26
	foot.offset_right=-26
	foot.offset_top=-60
	foot.offset_bottom=-20
	foot.add_theme_stylebox_override("panel",style_box("#223f36ef"))
	hint=label("",17)
	foot.add_child(hint)

func clear_buttons() -> void:
	for b in actions.get_children():
		actions.remove_child(b)
		b.queue_free()

func add_button(t: String,cb: Callable) -> Button:
	var b=Button.new()
	b.text=t
	b.alignment=HORIZONTAL_ALIGNMENT_LEFT
	b.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
	b.custom_minimum_size=Vector2(0,48)
	button_style(b)
	actions.add_child(b)
	b.pressed.connect(cb)
	return b

func focus_first() -> void:
	if actions.get_child_count()>0:
		actions.get_child(0).grab_focus()

func show_title() -> void:
	on_title=true
	world_mode=false
	menu="title"
	clear_buttons()
	field.text="Deine kleine Welt"
	status.text="Entdecke die Epochen oder gestalte frei. Keine Zeitnot, keine Pflicht zum Geldverdienen."
	if FileAccess.file_exists("user://tiny-city-3d.json"): add_button("Weiterspielen",func(): city.load_game();begin())
	add_button("Spielmodus: "+("Freies Bauen" if start_mode=="creative" else "Entdecken"),func(): start_mode="discover" if start_mode=="creative" else "creative";show_title())
	add_button("Start: "+city.data.ERAS[start_era],func(): show_eras())
	add_button("Neue Welt",func(): 
		if FileAccess.file_exists("user://tiny-city-3d.json"): confirm_new()
		else: new_game())
	era_label.text="MIDNOX  /  TINY CITY 3D    ·    BETA 0.3"
	hud.text="Eine Welt voller kleiner Wunder"
	hint.text="Steuerkreuz / OK oder Touch · Wähle deinen Start"
	focus_first()

func confirm_new() -> void:
	clear_buttons()
	field.text="Neue Welt beginnen?"
	status.text="Der bisherige 3D-Spielstand wird überschrieben."
	add_button("Abbrechen",show_title)
	add_button("Neue Welt beginnen",new_game)
	focus_first()
func show_eras() -> void:
	clear_buttons()
	field.text="Startepoche wählen"
	for i in range(city.data.ERAS.size()):
		add_button(city.data.ERAS[i],func(): start_era=i;show_title())
	add_button("Zurück",show_title)
	focus_first()
func new_game() -> void:
	city.new_world(start_mode,start_era,int(Time.get_unix_time_from_system()))
	for t in sigs.keys(): clear_tile(t)
	begin()
func begin() -> void:
	on_title=false
	cursor=Vector2i(int(city.w.cursor[0]),int(city.w.cursor[1]))
	sync_world(true)
	update_camera()
	music.stream_paused=not city.w.music
	save()
	open_world()
func save() -> void:
	if on_title: return
	city.w.cursor=[cursor.x,cursor.y]
	var err=city.save_game()
	if err!=OK: hint.text="Speichern nicht möglich. Fehler "+str(err)

func open_world() -> void:
	world_mode=true
	menu="tile"
	tile_menu()
	for b in actions.get_children(): b.release_focus()
	update_labels()
	hint.text="Steuerkreuz: bewegen   ·   OK: Aktionen   ·   Touch: Feld wählen   ·   Zurück: Menü"

func open_menu() -> void:
	world_mode=false
	menu="tile"
	tile_menu()
	focus_first()
	hint.text="Steuerkreuz: Aktion wählen  ·  OK: bestätigen  ·  Zurück: Welt"

func act(r: Dictionary) -> void:
	if r.ok:
		sfx(r.sound)
		sync_world()
		save()
	update_labels()
	hint.text=r.message

func tile_menu() -> void:
	clear_buttons()
	var k=city.key(cursor)
	var t=city.tile(cursor)
	var b=city.building(cursor)
	if city.w.animals.has(k):
		add_button("Tier trainieren",func():act(city.train(cursor)))
		add_button("Zucht / Partner wählen",func():act(city.cross(cursor,true)))
	elif city.w.plants.has(k):
		add_button("Ernten",func():act(city.harvest(cursor)))
		add_button("Pflanzen kreuzen",func():act(city.cross(cursor,false)))
	elif b!="":
		if t.has("facility"):
			add_button("Produktion ein / aus",func():act(city.facility_toggle(cursor)))
			add_button("Gebäudelager abholen",func():act(city.collect(cursor)))
		if b=="markt": add_button("Tauschen",trade_menu)
	elif city.ground(cursor)!="water":
		var g=city.ground(cursor)
		add_button("Baum fällen" if g=="wood" else "Fels abbauen" if g=="rock" else "Sammeln",func():var r=city.gather(cursor);act(r);if_ok_tile(r))
	if b=="" and not city.w.plants.has(k) and not city.w.animals.has(k):
		add_button("Bauen",build_menu)
		add_button("Pflanzen",plant_menu)
		add_button("Tiere",animal_menu)
		if city.creative(): add_button("Gelände ändern",land_menu)
	if b!="" or city.w.plants.has(k):
		add_button("Entfernen",func():var r=city.remove(cursor);act(r);if_ok_tile(r))
	add_button("Welt & Fortschritt",progress_menu)
	add_button("Kamera & Einstellungen",settings_menu)
	update_labels()

func submenu(s: String) -> void:
	world_mode=false
	menu=s
	clear_buttons()
	field.text=s
	status.text="Wähle eine Option."
	add_button("‹ Zurück",open_menu)
func build_menu() -> void:
	submenu("Bauen")
	for k in city.data.BUILD:
		var d=city.data.BUILD[k]
		if not city.creative() and (city.w.era<d.era or (d.has("need") and not city.w.milestones.get(d.need,false))): continue
		if bool(d.get("water",false))!=(city.ground(cursor)=="water"): continue
		add_button(d.name+" · "+city.cost_text(d.cost),func(): var r=city.place(k,cursor);act(r);if_ok_tile(r))
	focus_first()
func if_ok_tile(r: Dictionary) -> void:
	if r.ok: open_menu()
	hint.text=r.message
func plant_menu() -> void:
	submenu("Pflanzen")
	for k in city.data.PLANTS:
		var d=city.data.PLANTS[k]
		if city.creative() or city.w.era>=d.era:
			add_button(d.name,func():var r=city.plant(k,cursor);act(r);if_ok_tile(r))
	focus_first()
func animal_menu() -> void:
	submenu("Tiere anfreunden")
	for k in city.data.ANIMALS:
		var d=city.data.ANIMALS[k]
		if city.creative() or city.w.era>=d.era:
			add_button(d.name,func():var r=city.pet(k,cursor);act(r);if_ok_tile(r))
	focus_first()
func land_menu() -> void:
	submenu("Landschaft")
	for pair in [["grass","Wiese"],["water","Wasser"],["wood","Wald"],["rock","Felsen"]]:
		add_button(pair[1],func():var r=city.landscape(cursor,pair[0]);act(r);if_ok_tile(r))
	focus_first()
func progress_menu() -> void:
	submenu("Welt & Fortschritt")
	var rem=city.remaining()
	status.text="Nächste Epoche: "+("bereit" if rem.is_empty() else ", ".join(rem))
	for k in ["werkzeug","feuer","metall"]:
		add_button(city.data.TASK[k],func():act(city.learn(k)))
	add_button("Rohstoffe tauschen",trade_menu)
	add_button("Forschung (+2 Wissen)",func():act(city.research()))
	add_button("Kleidung besorgen",func():act(city.clothing()))
	add_button("Bewerben",func():act(city.job()))
	add_button("Nächste Epoche",func():act(city.advance()))
	add_button("Errungenschaften",achievement_menu)
	focus_first()
func trade_menu() -> void:
	submenu("Tausch: abgeben")
	status.text="3 Einheiten gegen 2 andere."
	for r in city.data.RES:
		add_button(r,func():trade_from=r;trade_to_menu())
	focus_first()
func trade_to_menu() -> void:
	submenu("Tausch: erhalten")
	status.text="3 "+trade_from+" abgeben"
	for r in city.data.RES:
		if r!=trade_from: add_button(r,func():act(city.trade(trade_from,r)))
	focus_first()
func achievement_menu() -> void:
	submenu("Errungenschaften")
	status.text="%d von %d erreicht"%[city.w.ach.size(),city.data.ACH.size()]
	for k in city.data.ACH:
		add_button(("✓  " if city.w.ach.has(k) else "○  ")+city.data.ACH[k],func():hint.text=city.data.ACH[k]+(" · erreicht" if city.w.ach.has(k) else " · noch zu entdecken"))
	focus_first()
func settings_menu() -> void:
	submenu("Einstellungen")
	add_button("Kamera drehen",func():angle+=PI/2;update_camera())
	add_button("Näher heran",func():zoom_target=maxf(14,zoom_target-3))
	add_button("Weiter heraus",func():zoom_target=minf(26,zoom_target+3))
	add_button("Musik an / aus",func():city.w.music=not city.w.music;music.stream_paused=not city.w.music;save();hint.text="Musik "+("an" if city.w.music else "aus"))
	add_button("Geräusche an / aus",func():city.w.effects=not city.w.effects;save();hint.text="Geräusche "+("an" if city.w.effects else "aus"))
	add_button("Natürliche Vermehrung",func():city.w.nature=not city.w.nature;save();hint.text="Ausbreitung "+("an" if city.w.nature else "aus"))
	add_button("Lizenzen",license_menu)
	add_button("Hauptmenü",func():save();show_title())
	focus_first()

func license_menu() -> void:
	submenu("Lizenzen")
	status.text="Godot Engine 4.7.2 · MIT. Originale Tiny City-Modelle, Musik und Geräusche."
	add_button("Godot MIT",func():show_license("res://LICENSE-GODOT.txt"))
	add_button("Drittanbieter-Hinweise",func():show_license("res://COPYRIGHT-GODOT.txt"))
	focus_first()
func show_license(path: String) -> void:
	submenu("Lizenzhinweise")
	status.text="Vollständige Lizenztexte"
	var l=label(FileAccess.get_file_as_string(path),15)
	l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x=300
	actions.add_child(l)
	focus_first()

func update_labels() -> void:
	if on_title: return
	era_label.text="MIDNOX  /  TINY CITY     •     "+city.data.ERAS[int(city.w.era)]+"   ·   Tag "+str(int(city.w.day))+"   ·   "+("FREIES BAUEN" if city.creative() else "ENTDECKEN")
	var pieces=PackedStringArray()
	for r in ["Holz","Stein","Früchte","Metall","Wissen","Waren","Münzen"]:
		pieces.append(r+" "+("∞" if city.creative() else str(int(city.w.res[r]))))
	hud.text="   ·   ".join(pieces)
	if menu!="tile": return
	var k=city.key(cursor)
	var p=city.w.plants.get(k,{})
	var a=city.w.animals.get(k,{})
	var t=city.tile(cursor)
	var b=city.building(cursor)
	var g=city.ground(cursor)
	field.text=city.data.BUILD[b].name if b!="" else {"wood":"Wald","rock":"Felsen","wild":"Wildwiese","grass":"Wiese","water":"Wasser"}[g]
	status.text="Feld %d, %d · %d Bewohner"%[cursor.x,cursor.y,int(city.w.people)]
	if not p.is_empty():
		field.text=city.data.PLANTS[p.type].name
		status.text="Wachstum %d%% · Generation %d · Ertrag %d"%[int(p.growth),int(p.generation),int(p.traits.yield)]
	elif not a.is_empty():
		field.text=city.data.ANIMALS[a.type].name
		status.text="Vertrauen %d/3 · Gen. %d\n%s"%[int(a.trust),int(a.generation),city.data.ANIMALS[a.type].job]
	elif t.has("facility"):
		var d=city.data.FACILITIES[b]
		var f=t.facility
		status.text="%s → %d %s\nLager %d/30 · %s"%[city.cost_text(d.input),int(d.amount),d.output,int(f.stock),("%ds"%int(f.remaining) if f.remaining>0 else "wartet auf Material") if f.active else "pausiert"]

func _process(dt: float) -> void:
	elapsed+=dt
	camera.size=lerpf(camera.size,zoom_target,minf(1,dt*7))
	if city.w.is_empty(): return
	for p in smoke:
		if not is_instance_valid(p.mesh): continue
		var f=city.tile(p.tile).get("facility",{})
		p.mesh.visible=f.get("active",false) and f.get("remaining",0)>0
		var phase=fmod(elapsed*.45+p.index*.33,1.0)
		p.mesh.position.y=3.1+phase*1.3
		p.mesh.scale=Vector3.ONE*(.2+phase*.3)
	for t in creatures:
		var ob=creatures[t]
		if not is_instance_valid(ob): continue
		var phase=elapsed*.9+float(t.x+t.y)
		ob.position=coord(t)+Vector3(sin(phase)*.22,absf(sin(phase*2))*.025,cos(phase)*.22)
		ob.rotation.y=phase*.35
	if on_title: return
	tick_timer+=dt
	if tick_timer>=1.0:
		tick_timer-=1.0
		if city.tick(): sync_world()
		update_labels()
		if int(city.w.tick)%12==0: save()

func _input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel") or (event is InputEventKey and event.pressed and event.keycode in [KEY_BACKSPACE,KEY_ESCAPE]):
		if not on_title:
			if world_mode: open_menu()
			else: open_world()
		get_viewport().set_input_as_handled()
		return
	if on_title or not world_mode: return
	var dir=Vector2i.ZERO
	if event.is_action_pressed("ui_up",true): dir=Vector2i(0,-1)
	elif event.is_action_pressed("ui_down",true): dir=Vector2i(0,1)
	elif event.is_action_pressed("ui_left",true): dir=Vector2i(-1,0)
	elif event.is_action_pressed("ui_right",true): dir=Vector2i(1,0)
	elif event.is_action_pressed("ui_accept"):
		open_menu()
		get_viewport().set_input_as_handled()
		return
	if dir!=Vector2i.ZERO:
		cursor+=dir
		sync_world()
		update_camera()
		tile_menu()
		for b in actions.get_children(): b.release_focus()
		get_viewport().set_input_as_handled()

func _unhandled_input(event: InputEvent) -> void:
	if on_title: return
	if (event is InputEventScreenTouch and event.pressed) or (event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT):
		var hit=Plane(Vector3.UP,0).intersects_ray(camera.project_ray_origin(event.position),camera.project_ray_normal(event.position))
		if hit!=null:
			cursor=Vector2i(roundi(hit.x/STEP),roundi(hit.z/STEP))
			sync_world()
			update_camera()
			open_menu()

func _notification(what: int) -> void:
	if what==NOTIFICATION_APPLICATION_PAUSED or what==NOTIFICATION_WM_CLOSE_REQUEST: save()

func run_selftest() -> void:
	city.new_world("creative",6,2070)
	on_title=false
	var p=Vector2i(0,0)
	assert(city.place("fabrik",p).ok)
	assert(city.facility_toggle(p).ok)
	for i in range(6): city.tick()
	assert(city.tile(p).facility.stock==4)
	assert(city.collect(p).ok and city.w.res.Waren==4)
	assert(city.gather(Vector2i(-1,-1)).ok)
	sync_world(true)
	update_camera()
	open_menu()
	assert(buildings.has(p))
	assert(city.place("huette",Vector2i(1,0)).ok or not city.tile_free(Vector2i(1,0)))
	assert(city.save_game("user://selftest-3d.json")==OK)
	var copy=MODEL.new()
	assert(copy.load_game("user://selftest-3d.json") and copy.w.res.Waren==4)
	cursor=Vector2i(30,-24)
	sync_world(true)
	assert(ground_nodes.has(cursor))
	open_world()
	var old=cursor
	var move_event=InputEventAction.new()
	move_event.action="ui_right"
	move_event.pressed=true
	_input(move_event)
	assert(cursor==old+Vector2i(1,0) and world_mode)
	var accept=InputEventAction.new()
	accept.action="ui_accept"
	accept.pressed=true
	_input(accept)
	assert(not world_mode)
	await get_tree().process_frame
	assert(get_viewport().gui_get_focus_owner()!=null)
	var back=InputEventAction.new()
	back.action="ui_cancel"
	back.pressed=true
	_input(back)
	assert(world_mode)
	print("PASS Godot native scene, production, collection, gather, save, remote menu, streamed map.")
	get_tree().quit()
