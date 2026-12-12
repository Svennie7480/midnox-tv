extends Node2D
const MODEL = preload("res://city_model.gd")
const VIEW = preload("res://iso_world.gd")
var city := MODEL.new()
var cursor := Vector2i.ZERO
var world := VIEW.new()
var tick_timer := 0.0
var music := AudioStreamPlayer.new()
var sounds: Dictionary = {}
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

func _ready() -> void:
	add_child(world)
	world.bind_model(city)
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
	show_title()

func sync_world(force: bool=false) -> void:
	if force or world.selected!=cursor: world.recenter(cursor,not force)
	else: world.refresh()

func move_world(d: Vector2i) -> void:
	cursor+=world.rotated_step(d)
	world.recenter(cursor,true)
	world.person_target=Vector2(cursor)+Vector2(-.18,.34)

func zoom_by(amount: float) -> void:
	world.zoom=clampf(world.zoom+amount,.74,1.48)
	world.recenter(cursor,false)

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
	l.add_theme_color_override("font_color",Color("#443b2d"))
	return l

func style_box(col: String,r: int=12) -> StyleBoxFlat:
	var b=StyleBoxFlat.new()
	b.bg_color=Color(col)
	b.shadow_color=Color(0.22,0.21,0.13,.20)
	b.shadow_size=5
	b.shadow_offset=Vector2(0,2)
	b.set_corner_radius_all(r)
	b.content_margin_left=14
	b.content_margin_right=14
	b.content_margin_top=8
	b.content_margin_bottom=8
	return b

func button_style(b: Button) -> void:
	var normal=style_box("#e5dbc0",8)
	normal.shadow_size=0
	var hover=style_box("#d5d4b1",8)
	hover.shadow_size=0
	var pressed=style_box("#c9c69b",8)
	pressed.shadow_size=0
	b.add_theme_stylebox_override("normal",normal)
	b.add_theme_stylebox_override("hover",hover)
	b.add_theme_stylebox_override("pressed",pressed)
	var focus=style_box("#b9c392",8)
	focus.shadow_size=0
	focus.set_border_width_all(3)
	focus.border_color=Color("#6a7548")
	b.add_theme_stylebox_override("focus",focus)
	for color_name in ["font_color","font_hover_color","font_focus_color","font_pressed_color"]:
		b.add_theme_color_override(color_name,Color("#423d2e"))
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
	header.offset_left=34
	header.offset_right=-34
	header.offset_top=22
	header.offset_bottom=112
	header.add_theme_stylebox_override("panel",style_box("#efe6cfee",15))
	var top=VBoxContainer.new()
	header.add_child(top)
	era_label=label("MIDNOX  ·  TINY CITY",23)
	era_label.add_theme_color_override("font_color",Color("#41513b"))
	top.add_child(era_label)
	hud=label("",18)
	top.add_child(hud)
	panel=PanelContainer.new()
	ui.add_child(panel)
	panel.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE)
	panel.offset_left=-376
	panel.offset_right=-34
	panel.offset_top=132
	panel.offset_bottom=-82
	panel.add_theme_stylebox_override("panel",style_box("#f1e8d3fa",15))
	var v=VBoxContainer.new()
	v.add_theme_constant_override("separation",8)
	panel.add_child(v)
	field=label("",24)
	field.add_theme_color_override("font_color",Color("#43543b"))
	field.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	v.add_child(field)
	status=label("",17)
	status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	status.custom_minimum_size.y=75
	status.add_theme_color_override("font_color",Color("#6b604c"))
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
	foot.offset_left=34
	foot.offset_right=-34
	foot.offset_top=-64
	foot.offset_bottom=-22
	foot.add_theme_stylebox_override("panel",style_box("#efe6cfef",12))
	hint=label("",17)
	hint.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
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
	era_label.text="MIDNOX  ·  TINY CITY    /    BETA 0.4"
	hud.text="Eine Welt voller kleiner Wunder"
	hint.text="Steuerkreuz / OK oder Touch · Wähle deinen Start"
	focus_first()

func confirm_new() -> void:
	clear_buttons()
	field.text="Neue Welt beginnen?"
	status.text="Dein bisheriger Spielstand wird überschrieben."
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
	begin()
func begin() -> void:
	on_title=false
	cursor=Vector2i(int(city.w.cursor[0]),int(city.w.cursor[1]))
	sync_world(true)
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
		world.feedback(r.sound,cursor)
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
	add_button("Blickrichtung drehen",func():world.rotation_steps=(world.rotation_steps+1)%4;world.recenter(cursor,false))
	add_button("Näher heran",func():zoom_by(.14))
	add_button("Weiter heraus",func():zoom_by(-.14))
	add_button("Musik an / aus",func():city.w.music=not city.w.music;music.stream_paused=not city.w.music;save();hint.text="Musik "+("an" if city.w.music else "aus"))
	add_button("Geräusche an / aus",func():city.w.effects=not city.w.effects;save();hint.text="Geräusche "+("an" if city.w.effects else "aus"))
	add_button("Natürliche Vermehrung",func():city.w.nature=not city.w.nature;save();hint.text="Ausbreitung "+("an" if city.w.nature else "aus"))
	add_button("Lizenzen",license_menu)
	add_button("Hauptmenü",func():save();show_title())
	focus_first()

func license_menu() -> void:
	submenu("Lizenzen")
	status.text="Godot Engine 4.7.2 · MIT. Originale Tiny City-Illustrationen, Musik und Geräusche."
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
	era_label.text="MIDNOX  ·  TINY CITY     /     "+city.data.ERAS[int(city.w.era)]+"   ·   Tag "+str(int(city.w.day))+"   ·   "+("FREIES BAUEN" if city.creative() else "ENTDECKEN")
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
	if city.w.is_empty() or on_title: return
	tick_timer+=dt
	if tick_timer>=1.0:
		tick_timer-=1.0
		if city.tick(): sync_world()
		world.refresh()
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
		move_world(dir)
		tile_menu()
		for b in actions.get_children(): b.release_focus()
		get_viewport().set_input_as_handled()

func _unhandled_input(event: InputEvent) -> void:
	if on_title: return
	if (event is InputEventScreenTouch and event.pressed) or (event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT):
		cursor=world.tile_from_screen(event.position)
		world.recenter(cursor,true)
		world.person_target=Vector2(cursor)+Vector2(-.18,.34)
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
	open_menu()
	assert(world.visible_tiles.has(p))
	assert(world.object_entries.any(func(e):return e.tile==p and e.kind=="fabrik"))
	assert(city.place("huette",Vector2i(1,0)).ok or not city.tile_free(Vector2i(1,0)))
	assert(city.save_game("user://selftest-3d.json")==OK)
	var copy=MODEL.new()
	assert(copy.load_game("user://selftest-3d.json") and copy.w.res.Waren==4)
	cursor=Vector2i(30,-24)
	sync_world(true)
	assert(world.visible_tiles.has(cursor))
	for rot in range(4):
		world.rotation_steps=rot
		world.recenter(cursor,false)
		var target=cursor+Vector2i(2,-1)
		assert(world.tile_from_screen(world.project(Vector2(target)))==target)
	world.rotation_steps=0
	world.recenter(cursor,false)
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
	print("PASS Godot illustrated isometric scene, production, collection, gather, save, remote menu, streamed map.")
	get_tree().quit()
