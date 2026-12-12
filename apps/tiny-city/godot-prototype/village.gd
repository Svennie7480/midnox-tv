extends Node3D
## Original 3D scene, Godot Compatibility renderer. A separate proof of concept, no save migration yet.
const SIZE := 17
const STEP := 2.0
const FACTORY := Vector2i(10, 7)
var cursor := Vector2i(10, 7)
var buildings: Dictionary = {}
var terrain: Dictionary = {}
var material_cache: Dictionary = {}
var scene_root := Node3D.new()
var camera := Camera3D.new()
var cursor_mesh: MeshInstance3D
var angle := 0.75
var camera_size := 23.0
var zoom_target := 23.0
var wood := 14
var metal := 10
var stone := 10
var goods := 0
var factory_stock := 0
var factory_running := false
var factory_progress := 0.0
var elapsed := 0.0
var smoke: Array[MeshInstance3D] = []
var music := AudioStreamPlayer.new()
var sounds: Dictionary = {}
var hud: Label
var field: Label
var status: Label
var inspect: Button
var collect: Button
var panel: PanelContainer
var rotation_btn: Button
var world_mode := true
var rng := RandomNumberGenerator.new()
var sky_colors := ["#86a77a", "#8eb080", "#96b383", "#8ca97c", "#a2ba90"]

func _ready() -> void:
	rng.seed = 2070
	add_child(scene_root)
	build_lighting()
	create_landscape()
	create_camera()
	create_ui()
	create_audio()
	select_tile(FACTORY)
	if "--selftest" in OS.get_cmdline_user_args():
		run_selftest()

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
	var m := BoxMesh.new()
	m.size = s
	return add_mesh(parent, m, p, color)

func sphere(parent: Node3D, p: Vector3, s: Vector3, color: String, detail := 7) -> MeshInstance3D:
	var m := SphereMesh.new()
	m.radius = 1
	m.height = 2
	m.radial_segments = detail
	m.rings = 4
	return add_mesh(parent, m, p, color, s)

func cone(parent: Node3D, p: Vector3, radius: float, height: float, top: float, color: String) -> MeshInstance3D:
	var m := CylinderMesh.new()
	m.bottom_radius = radius
	m.top_radius = top
	m.height = height
	m.radial_segments = 8
	m.rings = 1
	return add_mesh(parent, m, p, color)

func coord(tile: Vector2i) -> Vector3:
	return Vector3((tile.x - 8) * STEP, 0, (tile.y - 8) * STEP)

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

func create_landscape() -> void:
	# Flat terrain built as a continuous patchwork with a winding teal river.
	for y in range(SIZE):
		for x in range(SIZE):
			var t := Vector2i(x,y)
			var p := coord(t)
			var is_river: bool = x == river_column(y)
			terrain[t] = "water" if is_river else "grass"
			if is_river:
				box(scene_root, p + Vector3(0,-0.19,0), Vector3(STEP,0.24,STEP), "#4faaa9")
				for i in range(2):
					var wave := box(scene_root, p + Vector3(rng.randf_range(-.65,.65),-.058,rng.randf_range(-.7,.7)), Vector3(.55,.009,.055),"#8dd0c9")
					wave.rotation.y=rng.randf_range(-.12,.12)
			else:
				var col: String = sky_colors[rng.randi_range(0,sky_colors.size()-1)]
				box(scene_root, p + Vector3(0,-.18,0), Vector3(STEP,.36,STEP), col)
				var near_center := x>=8 and x<=14 and y>=5 and y<=12
				if not near_center and (x<river_column(y)-1 or x>river_column(y)+1):
					var choice := rng.randf()
					if choice<.18:
						tree_at(t, rng.randf()>.55)
					elif choice<.23:
						rock_at(t)
					elif choice<.38:
						flowers(p)
	# Paths, village, decorative fields.
	for x in range(7,15):
		var t := Vector2i(x,9)
		if terrain.get(t)=="grass":
			box(scene_root,coord(t)+Vector3(0,.012,0),Vector3(STEP,.024,1.04),"#cbb28a")
	for y in range(4,13):
		var t := Vector2i(11,y)
		if terrain.get(t)=="grass":
			box(scene_root,coord(t)+Vector3(0,.015,0),Vector3(1.04,.025,STEP),"#cbb28a")
	for spot in [Vector2i(9,6),Vector2i(13,7),Vector2i(9,11),Vector2i(13,11)]:
		make_house(spot)
	make_factory(FACTORY)
	make_farm(Vector2i(14,5))
	make_bridge(Vector2i(river_column(9),9))
	tree_at(Vector2i(8,7),false)
	tree_at(Vector2i(14,8),true)
	rock_at(Vector2i(12,5))
	# Life: cozy tiny sheep beside the meadow.
	make_sheep(coord(Vector2i(13,12))+Vector3(-.4,0,.2))
	make_sheep(coord(Vector2i(14,12))+Vector3(.2,0,-.3))

func attach_tile(t: Vector2i, kind: String) -> Node3D:
	var ob := Node3D.new()
	ob.position = coord(t)
	scene_root.add_child(ob)
	buildings[t] = {"kind":kind,"node":ob}
	return ob

func tree_at(t: Vector2i, pine: bool) -> void:
	if buildings.has(t) or terrain.get(t)!="grass": return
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
	if buildings.has(t) or terrain.get(t)!="grass": return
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
			smoke.append(puff)
	for x in [-.69,.67]:
		box(ob,Vector3(x,.24,.98),Vector3(.31,.30,.26),"#b89865")

func make_farm(t: Vector2i) -> void:
	terrain[t]="grass"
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

func create_camera() -> void:
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.size=camera_size
	camera.current=true
	add_child(camera)
	var ring := TorusMesh.new()
	ring.inner_radius=.92
	ring.outer_radius=1.05
	ring.rings=16
	ring.ring_segments=8
	cursor_mesh=add_mesh(scene_root,ring,Vector3.ZERO,"#fff0b0")
	cursor_mesh.position.y=.08
	update_camera()

func update_camera() -> void:
	var target := coord(cursor)+Vector3(0.0,0.3,0.0)
	camera.size=camera_size
	camera.position=target+Vector3(cos(angle)*15,18,sin(angle)*15)
	camera.look_at(target,Vector3.UP)

func create_audio() -> void:
	music.stream=preload("res://audio/meadow.ogg")
	(music.stream as AudioStreamOggVorbis).loop=true
	music.volume_db=-13.0
	add_child(music)
	if DisplayServer.get_name() != "headless": music.play()
	var streams={"chop":preload("res://audio/chop.wav"),"mine":preload("res://audio/mine.wav"),"factory":preload("res://audio/factory.wav"),"collect":preload("res://audio/collect.wav"),"build":preload("res://audio/build.wav")}
	for k in streams:
		var p:=AudioStreamPlayer.new()
		p.stream=streams[k]
		p.volume_db=-5
		add_child(p)
		sounds[k]=p

func sfx(s: String) -> void:
	if DisplayServer.get_name() != "headless" and sounds.has(s): sounds[s].play()

func make_label(txt: String, size: int) -> Label:
	var l:=Label.new()
	l.text=txt
	l.add_theme_font_size_override("font_size",size)
	l.add_theme_color_override("font_color",Color("#f1ead6"))
	return l

func make_button(txt: String, cb: Callable) -> Button:
	var b:=Button.new()
	b.text=txt
	b.custom_minimum_size=Vector2(0,49)
	b.add_theme_font_size_override("font_size",19)
	b.pressed.connect(cb)
	return b

func create_ui() -> void:
	var layer:=CanvasLayer.new()
	add_child(layer)
	var ui:=Control.new()
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(ui)
	var header:=PanelContainer.new()
	header.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	header.offset_left=18
	header.offset_right=-18
	header.offset_top=16
	header.offset_bottom=84
	ui.add_child(header)
	var hs:=StyleBoxFlat.new()
	hs.bg_color=Color("#253d35ef")
	hs.set_corner_radius_all(13)
	hs.content_margin_left=16
	hs.content_margin_right=16
	hs.content_margin_top=11
	hs.content_margin_bottom=11
	header.add_theme_stylebox_override("panel",hs)
	var top:=HBoxContainer.new()
	header.add_child(top)
	var brand:=make_label("MIDNOX  /  TINY CITY   ·   3D-TECHNIKTEST",19)
	top.add_child(brand)
	var spacer:=Control.new()
	spacer.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	top.add_child(spacer)
	hud=make_label("",20)
	top.add_child(hud)
	panel=PanelContainer.new()
	panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER_RIGHT)
	panel.offset_left=-310
	panel.offset_right=-18
	panel.offset_top=-162
	panel.offset_bottom=166
	ui.add_child(panel)
	panel.add_theme_stylebox_override("panel",hs)
	var rows:=VBoxContainer.new()
	rows.add_theme_constant_override("separation",12)
	panel.add_child(rows)
	rows.add_child(make_label("DEIN ORT",13))
	field=make_label("",23)
	rows.add_child(field)
	status=make_label("",17)
	status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	status.custom_minimum_size=Vector2(252,85)
	rows.add_child(status)
	inspect=make_button("Benutzen",use_tile)
	rows.add_child(inspect)
	collect=make_button("Lager leeren",collect_goods)
	rows.add_child(collect)
	rotation_btn=make_button("Kamera drehen",func(): angle+=PI/2.0;update_camera())
	rows.add_child(rotation_btn)
	var zoom_row:=HBoxContainer.new()
	var minus:=make_button("−",func(): zoom_target=min(32.0,zoom_target+3))
	var plus:=make_button("+",func(): zoom_target=max(13.0,zoom_target-3))
	var mute:=make_button("Musik",func(): music.stream_paused=not music.stream_paused)
	for b in [minus,plus,mute]:
		b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		zoom_row.add_child(b)
	rows.add_child(zoom_row)
	var footer:=make_label("Steuerkreuz: Feld wählen   ·   OK: benutzen   ·   Zurück: Menütasten   ·   Touch: Feld antippen",16)
	footer.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	footer.position=Vector2(18,677)
	ui.add_child(footer)
	refresh_ui()

func select_tile(t: Vector2i) -> void:
	cursor=Vector2i(clampi(t.x,0,SIZE-1),clampi(t.y,0,SIZE-1))
	cursor_mesh.position=coord(cursor)+Vector3(0,.09,0)
	update_camera()
	refresh_ui()

func refresh_ui() -> void:
	if hud==null: return
	hud.text="Holz %d   ·   Stein %d   ·   Metall %d   ·   Waren %d"%[wood,stone,metal,goods]
	var kind: String=buildings.get(cursor,{}).get("kind",terrain.get(cursor,"grass"))
	var names={"factory":"Fabrik","tree":"Baum","rock":"Felsen","house":"Wohnhaus","farm":"Acker","bridge":"Brücke","water":"Fluss","grass":"Wiese"}
	field.text=names.get(kind,kind)
	collect.visible=kind=="factory"
	inspect.disabled=kind not in ["factory","tree","rock","grass"]
	if kind=="factory":
		inspect.text="Produktion pausieren" if factory_running else "Produktion starten"
		collect.disabled=factory_stock==0
		status.text="2 Holz + 2 Metall → 4 Waren\nLager: %d / 24\n%s"%[factory_stock,("Auftrag: %.0f s"%(max(0,8-factory_progress))) if factory_running and factory_progress>0 else ("Warte auf Material" if factory_running else "Produktion aus")]
	elif kind=="tree":
		inspect.text="Baum fällen"
		status.text="Dieser Baum liefert Holz."
	elif kind=="rock":
		inspect.text="Stein abbauen"
		status.text="Dieser Fels liefert Stein."
	elif kind=="grass":
		inspect.text="Wohnhaus bauen"
		status.text="Ein Haus bauen · im Techniktest kostenlos."
	else:
		inspect.text="Ansehen"
		status.text="Ein Teil deiner kleinen Welt."

func use_tile() -> void:
	var kind: String=buildings.get(cursor,{}).get("kind",terrain.get(cursor,"grass"))
	if kind=="factory":
		factory_running=not factory_running
		sfx("factory")
	elif kind=="tree" or kind=="rock":
		var ob: Node3D=buildings[cursor].node
		ob.queue_free()
		buildings.erase(cursor)
		if kind=="tree":
			wood+=3
			sfx("chop")
		else:
			stone+=3
			sfx("mine")
	elif kind=="grass":
		make_house(cursor)
		sfx("build")
	refresh_ui()

func collect_goods() -> void:
	if cursor==FACTORY and factory_stock>0:
		goods+=factory_stock
		factory_stock=0
		sfx("collect")
		refresh_ui()

func work(dt: float) -> void:
	if not factory_running: return
	if factory_progress<=0:
		if wood<2 or metal<2 or factory_stock+4>24: return
		wood-=2
		metal-=2
		factory_progress=0.001
	factory_progress+=dt
	if factory_progress>=8.0:
		factory_progress=0
		factory_stock+=4
	refresh_ui()

func _process(dt: float) -> void:
	elapsed+=dt
	camera_size=lerpf(camera_size,zoom_target,minf(1,dt*8))
	camera.size=camera_size
	for i in range(smoke.size()):
		smoke[i].visible=factory_running and factory_progress>0
		var phase:=fmod(elapsed*.45+float(i%3)*.33,1.0)
		smoke[i].position.y=3.15+phase*1.4
		smoke[i].position.z=-.55+phase*.38
		smoke[i].scale=Vector3.ONE*(.20+phase*.32)
	work(dt)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_UP: select_tile(cursor+Vector2i(0,-1))
			KEY_DOWN: select_tile(cursor+Vector2i(0,1))
			KEY_LEFT: select_tile(cursor+Vector2i(-1,0))
			KEY_RIGHT: select_tile(cursor+Vector2i(1,0))
			KEY_ENTER,KEY_SPACE: use_tile()
			KEY_ESCAPE,KEY_BACKSPACE:
				if inspect.has_focus(): inspect.release_focus()
				else: inspect.grab_focus()
			KEY_R: angle+=PI/2.0;update_camera()
			KEY_C: collect_goods()
			_: return
		get_viewport().set_input_as_handled()
	elif event is InputEventJoypadButton and event.pressed:
		match event.button_index:
			JOY_BUTTON_DPAD_UP: select_tile(cursor+Vector2i(0,-1))
			JOY_BUTTON_DPAD_DOWN: select_tile(cursor+Vector2i(0,1))
			JOY_BUTTON_DPAD_LEFT: select_tile(cursor+Vector2i(-1,0))
			JOY_BUTTON_DPAD_RIGHT: select_tile(cursor+Vector2i(1,0))
			JOY_BUTTON_A: use_tile()
			JOY_BUTTON_B: inspect.grab_focus()
			_: return
	elif event is InputEventScreenTouch and event.pressed:
		pick(event.position)
	elif event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
		pick(event.position)

func pick(screen_pos: Vector2) -> void:
	var start:=camera.project_ray_origin(screen_pos)
	var dir:=camera.project_ray_normal(screen_pos)
	var hit: Variant=Plane(Vector3.UP,0).intersects_ray(start,dir)
	if hit!=null:
		select_tile(Vector2i(roundi(hit.x/STEP)+8,roundi(hit.z/STEP)+8))

func run_selftest() -> void:
	select_tile(FACTORY)
	var orig_wood:=wood
	use_tile()
	assert(factory_running)
	work(1.0)
	assert(wood==orig_wood-2)
	work(7.1)
	assert(factory_stock==4)
	collect_goods()
	assert(goods==4 and factory_stock==0)
	select_tile(Vector2i(8,7))
	assert(buildings[cursor].kind=="tree")
	var prev:=wood
	use_tile()
	assert(wood==prev+3 and not buildings.has(cursor))
	print("PASS: Godot 3D world constructed; factory lifecycle, resource deduction, collection, tree action.")
	music.stop()
	for player in sounds.values(): player.stop()
	await get_tree().process_frame
	await get_tree().process_frame
	get_tree().quit()
