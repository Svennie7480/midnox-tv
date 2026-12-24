extends Node2D
const MODEL = preload("res://city_model.gd")
const VIEW = preload("res://iso_world.gd")
var city := MODEL.new()
var cursor := Vector2i.ZERO
var float_layer: CanvasLayer
var xmas_timer := 3.0
const GUIDE := preload("res://guide.gd")
const FUN := preload("res://fun.gd")
const PROG := preload("res://progress.gd")
var village_label: Label
var village_bar: ProgressBar
var quit_armed_ms := -10000
var away_info := {}
var fame_label: Label
var fame_bar: ProgressBar
var current_event := {}
const FAME_BY_SOUND := {"chop":1,"mine":1,"harvest":2,"collect":2,"build":5,"fire":3,"catch":3,"splash":1}
var goal_panel: PanelContainer
var goal_title: Label
var goal_how: Label
var goal_id := ""
var world := VIEW.new()
var interior := preload("res://interior_view.gd").new()
var cave := preload("res://cave_view.gd").new()
var cave_origin:=Vector2i.ZERO
var cave_pos:=Vector2i.ZERO
var cave_depth:=1
var cave_walk_mode:=true
var relation_a:=-1
var relation_b:=-1
var chronicle_page:=0
var tick_timer := 0.0
var music := AudioStreamPlayer.new()
var ambience := AudioStreamPlayer.new()
const MUSIC_DB := -11.0
var music_mood := ""
var last_track := ""
const TRACKS := {
	"tag":["res://audio/music_morgenwiese.ogg","res://audio/music_dorfleben.ogg","res://audio/meadow.ogg"],
	"abend":["res://audio/music_abendfeuer.ogg","res://audio/music_morgenwiese.ogg"],
	"nacht":["res://audio/music_sternennacht.ogg","res://audio/music_abendfeuer.ogg"],
	"weihnacht_tag":["res://audio/music_jinglebells.ogg","res://audio/music_dorfleben.ogg","res://audio/music_morgenwiese.ogg"],
	"weihnacht_nacht":["res://audio/music_stillenacht.ogg","res://audio/music_sternennacht.ogg"],
}
var sounds: Dictionary = {}
var hud: Label
var res_row: HBoxContainer
var res_slots := {}
const RES_ORDER := ["Holz","Stein","Früchte","Fleisch","Mahlzeiten","Fische","Metall","Wissen","Münzen"]
var era_label: Label
var status: Label
var field: Label
var hint: Label
var actions: VBoxContainer
var panel: PanelContainer
var scroll: ScrollContainer
var menu := "tile"
var world_mode := true
var header: PanelContainer
var greeting: CanvasLayer = null
var touch_bar: VBoxContainer
var on_title := true
var start_mode := "discover"
var start_era := 0
var trade_from := ""
var trade_site:Variant=null
var market_qty := 1
var shop: Variant = null
var shop_poll := 0.0
var shop_return := ""
var back_button: Button
var last_back_ms := -1000
var chatter_timer := 19.0
const CHATTER_COUNT := 16
var previous_chatter := 0
var selected_animal := ""
var selected_wild := false
var selected_site := false
var last_founder_uid := -1
var selected_resident := ""
var selected_resident_uid := -1
var selected_grave := -1
var selected_quest := ""

func back_action() -> void:
	if menu=="Vollversion":
		leave_buy()
		return
	if on_title:
		if menu!="title": show_title();return
		var now=Time.get_ticks_msec()
		if now-quit_armed_ms<2500: quit_game();return
		quit_armed_ms=now
		hint.text="Noch einmal Zurück drücken, um das Spiel zu beenden."
		return
	if world_mode:
		save()
		show_title()
	elif menu=="tile":
		open_world()
	elif menu=="Innenraum":
		leave_interior()
	elif menu=="Höhle":
		if cave_walk_mode: leave_cave()
		else: cave_panel(true)
	elif menu=="Höhlenwerkzeug":
		cave_panel(true)
	elif menu in ["Fähigkeiten","Stammbaum","Beziehungen"]:
		var id=city.id_for_uid(relation_a)
		if id!="": resident_menu(id)
		else: resident_list_menu()
	elif menu=="Beziehung":
		relationship_list(relation_a)
	elif menu=="Chronikeintrag":
		chronicle_menu(chronicle_page)
	elif menu=="Bewohner":
		resident_list_menu()
	elif menu=="Grab":
		cemetery_menu()
	elif menu=="Aufgabe":
		quest_menu()
	elif menu=="Familienmitglieder":
		family_menu()
	elif menu=="Tausch: erhalten":
		trade_menu(trade_site)
	elif menu in ["Markt: verkaufen","Markt: kaufen","Tausch: abgeben"] and trade_site!=null:
		market_menu(trade_site)
	elif menu=="Marktplatz" and trade_site!=null:
		cursor=trade_site
		tile_menu()
	elif menu=="Ereignis" and not current_event.is_empty():
		choose_event(current_event.choices.back())
	elif menu=="Dorfstufe & Wunder":
		village_menu()
	elif menu=="Willkommen zurück":
		open_world()
	elif menu in VILLAGE_MENUS:
		village_menu()
	elif menu=="Tageslicht":
		settings_menu()
	elif menu=="Errungenschaften":
		progress_menu()
	elif menu=="Technologiebaum":
		progress_menu()
	elif menu=="Technologiezweig":
		tech_menu()
	elif menu=="Technologie":
		tech_menu()
	elif menu=="Aussäen":
		field_menu()
	elif menu=="Saatgut" and not city.field_at(cursor).is_empty():
		field_menu()
	elif menu=="Lizenzen":
		settings_menu()
	elif menu=="Lizenzhinweise":
		license_menu()
	else:
		open_menu()

func back_native() -> void:
	var now=Time.get_ticks_msec()
	# Android can deliver both a key event and its go-back notification.
	if now-last_back_ms<280: return
	last_back_ms=now
	back_action()

func update_back() -> void:
	if back_button==null: return
	back_button.visible=not on_title or menu!="title"
	back_button.text="‹ Hauptmenü" if world_mode and not on_title else "‹ Zurück zur Welt" if menu=="tile" and not on_title else ("‹ Ignorieren (= "+str(current_event.choices.back()[0])+")" if menu=="Ereignis" and not current_event.is_empty() else "‹ Zurück")
	if actions.get_child_count()>0 and back_button.visible:
		var focusable=actions.get_children().filter(func(n):return n is Button)
		if not focusable.is_empty():
			var first=focusable.front()
			var last=focusable.back()
			first.focus_neighbor_top=first.get_path_to(back_button)
			last.focus_neighbor_bottom=last.get_path_to(back_button)
			back_button.focus_neighbor_top=back_button.get_path_to(last)
			back_button.focus_neighbor_bottom=back_button.get_path_to(first)


static var errlog: Logger = null
func _ready() -> void:
	# Fehlerprotokoll so früh wie möglich einhängen (einmal pro Programmstart)
	if errlog==null:
		errlog=preload("res://error_log.gd").new()
		OS.add_logger(errlog)
	add_child(world)
	world.bind_model(city)
	interior.host=self
	add_child(interior)
	cave.host=self
	add_child(cave)
	create_ui()
	create_audio()
	city.load_edition()
	start_shop()
	if city.beta:
		var ov=preload("res://beta_overlay.gd").new()
		ov.version=str(ProjectSettings.get_setting("application/config/version"))
		add_child(ov)
		header.offset_left=100
		res_row.add_theme_constant_override("separation",11)
	if city.beta or DisplayServer.is_touchscreen_available():
		create_touch_bar()
		actions.add_theme_constant_override("separation",12)
	# midnox.de-Intro beim Start (nicht in automatischen Tests ohne Bildschirm)
	if DisplayServer.get_name()!="headless" and not ("--selftest" in OS.get_cmdline_user_args()):
		add_child(preload("res://midnox_intro.gd").new())
	if "--selftest" in OS.get_cmdline_user_args():
		run_selftest()
		return
	if city.load_with_backup(city.MAIN_SLOT) or city.load_with_backup(city.ENDLESS_SLOT):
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
	world.person_target=world.standing_point(cursor)

func zoom_by(amount: float) -> void:
	world.zoom=clampf(world.zoom+amount,.74,1.48)
	world.recenter(cursor,false)

func create_audio() -> void:
	music.volume_db=MUSIC_DB
	add_child(music)
	music.finished.connect(next_track)
	ambience.volume_db=-17.0
	add_child(ambience)
	if DisplayServer.get_name()!="headless":
		next_track()
		update_ambience()
	var keys=["chop","mine","factory","collect","build","fire","harvest","click","splash","catch","wild","clap","levelup","reward","coin","event","alarm","success","fail","bonus","wolf","thunder"]
	for i in range(1,CHATTER_COUNT+1): keys.append("chatter_"+str(i))
	for k in keys:
		var p=AudioStreamPlayer.new()
		p.stream=load("res://audio/"+k+".wav")
		p.volume_db=-11 if k.begins_with("chatter_") else (-12 if k=="wolf" else (-3 if k in ["levelup","reward","bonus","coin"] else -5))
		add_child(p)
		sounds[k]=p

# Musik nach Tageszeit (im Dezember mit Weihnachtsliedern), Stücke wechseln sich ab
func current_mood() -> String:
	if city.w.is_empty() or on_title: return "tag"
	var night=city.night_amount()
	var xmas=city.xmas_day()>0
	if night>.7: return "weihnacht_nacht" if xmas else "nacht"
	if night>.15: return "weihnacht_nacht" if xmas else "abend"
	return "weihnacht_tag" if xmas else "tag"

func next_track() -> void:
	if DisplayServer.get_name()=="headless": return
	music_mood=current_mood()
	var list:Array=TRACKS[music_mood].filter(func(t):return t!=last_track)
	if list.is_empty(): list=TRACKS[music_mood]
	last_track=list[randi()%list.size()]
	var st=load(last_track)
	if st is AudioStreamOggVorbis: st.loop=false
	music.stream=st
	music.volume_db=MUSIC_DB
	music.play()
	music.stream_paused=not city.w.get("music",true) if not city.w.is_empty() else false

func update_music_mood() -> void:
	if DisplayServer.get_name()=="headless" or music.stream==null: return
	if current_mood()!=music_mood:
		var tw=create_tween()
		tw.tween_property(music,"volume_db",-40.0,2.5)
		tw.tween_callback(next_track)

func update_ambience() -> void:
	if DisplayServer.get_name()=="headless": return
	var want:="res://audio/amb_night.ogg" if (not city.w.is_empty() and not on_title and city.night_amount()>.5) else "res://audio/amb_day.ogg"
	var on:bool=city.w.is_empty() or city.w.get("effects",true)
	if ambience.stream==null or ambience.stream.resource_path!=want:
		var st=load(want)
		if st is AudioStreamOggVorbis: st.loop=true
		ambience.stream=st
		if on: ambience.play()
	if on and not ambience.playing: ambience.play()
	if not on and ambience.playing: ambience.stop()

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
	b.add_theme_font_size_override("font_size",22)

func create_ui() -> void:
	float_layer=CanvasLayer.new()
	float_layer.layer=5
	add_child(float_layer)
	var layer=CanvasLayer.new()
	add_child(layer)
	var ui=Control.new()
	layer.add_child(ui)
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	header=PanelContainer.new()
	ui.add_child(header)
	header.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	header.offset_left=34
	header.offset_right=-34
	header.offset_top=14
	header.offset_bottom=100
	header.add_theme_stylebox_override("panel",style_box("#efe6cfee",15))
	var top=VBoxContainer.new()
	header.add_child(top)
	era_label=label("MIDNOX  ·  TINY CITY",20)
	era_label.add_theme_color_override("font_color",Color("#41513b"))
	top.add_child(era_label)
	hud=label("",21)
	top.add_child(hud)
	# Rohstoffe als Symbol + Zahl (am Fernseher schneller erfasst als eine Textzeile)
	res_row=HBoxContainer.new()
	res_row.add_theme_constant_override("separation",18)
	res_row.visible=false
	top.add_child(res_row)
	var atlas=load("res://art/res_icons.png")
	for i in range(RES_ORDER.size()):
		var box=HBoxContainer.new()
		box.add_theme_constant_override("separation",5)
		box.tooltip_text=RES_ORDER[i]
		var tex=AtlasTexture.new()
		tex.atlas=atlas
		tex.region=Rect2(i*96,0,96,96)
		var ic=TextureRect.new()
		ic.texture=tex
		ic.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
		ic.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ic.custom_minimum_size=Vector2(28,28)
		box.add_child(ic)
		var n=label("0",20)
		n.add_theme_color_override("font_color",Color("#3f4a32"))
		box.add_child(n)
		res_row.add_child(box)
		res_slots[RES_ORDER[i]]={"box":box,"num":n}
	var spacer=Control.new()
	spacer.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	res_row.add_child(spacer)
	village_label=label("Dorf 1",20)
	village_label.add_theme_color_override("font_color",Color("#3f5a32"))
	res_row.add_child(village_label)
	village_bar=ProgressBar.new()
	village_bar.show_percentage=false
	village_bar.custom_minimum_size=Vector2(100,14)
	village_bar.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	var vbg=StyleBoxFlat.new(); vbg.bg_color=Color("#d9cdaa"); vbg.set_corner_radius_all(7)
	var vfg=StyleBoxFlat.new(); vfg.bg_color=Color("#6f9a45"); vfg.set_corner_radius_all(7)
	village_bar.add_theme_stylebox_override("background",vbg)
	village_bar.add_theme_stylebox_override("fill",vfg)
	res_row.add_child(village_bar)
	var gap=Control.new(); gap.custom_minimum_size=Vector2(14,0); res_row.add_child(gap)
	fame_label=label("Ruhm-Stufe 1",20)
	fame_label.add_theme_color_override("font_color",Color("#6b5a2a"))
	res_row.add_child(fame_label)
	fame_bar=ProgressBar.new()
	fame_bar.show_percentage=false
	fame_bar.custom_minimum_size=Vector2(100,14)
	fame_bar.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	var bg=StyleBoxFlat.new(); bg.bg_color=Color("#d9cdaa"); bg.set_corner_radius_all(7)
	var fg=StyleBoxFlat.new(); fg.bg_color=Color("#c9a13b"); fg.set_corner_radius_all(7)
	fame_bar.add_theme_stylebox_override("background",bg)
	fame_bar.add_theme_stylebox_override("fill",fg)
	res_row.add_child(fame_bar)
	panel=PanelContainer.new()
	ui.add_child(panel)
	panel.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE)
	panel.offset_left=-436
	panel.offset_right=-34
	panel.offset_top=116
	panel.offset_bottom=-82
	panel.add_theme_stylebox_override("panel",style_box("#f1e8d3fa",15))
	var v=VBoxContainer.new()
	v.add_theme_constant_override("separation",8)
	panel.add_child(v)
	field=label("",27)
	field.add_theme_color_override("font_color",Color("#43543b"))
	field.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	v.add_child(field)
	status=label("",20)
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
	back_button=Button.new()
	back_button.custom_minimum_size=Vector2(0,54)
	back_button.alignment=HORIZONTAL_ALIGNMENT_LEFT
	button_style(back_button)
	v.add_child(back_button)
	back_button.pressed.connect(back_action)
	# Zielkarte links oben: immer das nächste Ziel mit Anleitung
	goal_panel=PanelContainer.new()
	ui.add_child(goal_panel)
	goal_panel.position=Vector2(34,114)
	goal_panel.custom_minimum_size=Vector2(360,0)
	goal_panel.size=Vector2(360,0)
	goal_panel.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var gsb=style_box("#efe6cfe8",14)
	gsb.border_color=Color("#b9a46a"); gsb.border_width_left=6
	goal_panel.add_theme_stylebox_override("panel",gsb)
	var gv=VBoxContainer.new()
	gv.add_theme_constant_override("separation",4)
	goal_panel.add_child(gv)
	var gh=label("NÄCHSTES ZIEL",13)
	gh.add_theme_color_override("font_color",Color("#8a7a4a"))
	gv.add_child(gh)
	goal_title=label("",18)
	goal_title.add_theme_color_override("font_color",Color("#3d4a2c"))
	goal_title.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	goal_title.custom_minimum_size.x=330
	gv.add_child(goal_title)
	goal_how=label("",15)
	goal_how.add_theme_color_override("font_color",Color("#5d5340"))
	goal_how.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	goal_how.custom_minimum_size.x=330
	gv.add_child(goal_how)
	goal_panel.visible=false
	var foot=PanelContainer.new()
	ui.add_child(foot)
	foot.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	foot.offset_left=34
	foot.offset_right=-34
	foot.offset_top=-58
	foot.offset_bottom=-14
	foot.add_theme_stylebox_override("panel",style_box("#efe6cfef",12))
	hint=label("",18)
	hint.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
	foot.add_child(hint)

# „+3 Holz“ steigt über dem Feld auf – Rückmeldung direkt auf der Karte statt nur unten im Text
const WILD_FACTS := {
	"hirsch":"Hirsche tragen ihr Geweih nur bis zum Winter – dann wächst ein neues, größeres.",
	"auerochse":"Der Auerochse ist der wilde Urahn unserer Hausrinder – riesig und sehr scheu.",
	"mammut":"Mammuts hatten dichtes Fell und lange Stoßzähne zum Schneeschieben.",
	"wolf":"Wölfe leben im Rudel. Ein Lagerfeuer oder ein treuer Hund hält sie fern.",
	"fuchs":"Füchse hören eine Maus unter dem Schnee und springen kopfüber hinein.",
	"wildschwein":"Wildschweine wühlen mit der Schnauze nach Wurzeln und Eicheln.",
	"dachs":"Dachse graben riesige Baue mit vielen Gängen und halten sie sehr sauber.",
	"igel":"Igel fressen Käfer und Schnecken und schlafen den ganzen Winter.",
	"eule":"Eulen fliegen fast lautlos – ihre Federn dämpfen jedes Geräusch.",
	"fledermaus":"Fledermäuse finden ihren Weg im Dunkeln mit Ultraschall-Rufen.",
}
# Sichtbare Rückmeldung direkt über dem Wildtier (nicht nur unten in der Hinweisleiste)
func wild_note(t: String) -> void:
	if DisplayServer.get_name()=="headless" or not world.walk_tracks.has("wildlife"): return
	var l=label(t,30)
	l.add_theme_color_override("font_color",Color("#fff8e6"))
	l.add_theme_color_override("font_outline_color",Color("#3d4a2c"))
	l.add_theme_constant_override("outline_size",8)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	float_layer.add_child(l)
	var p=world.get_global_transform_with_canvas()*world.project(world.walk_tracks["wildlife"].pos)
	l.position=p-Vector2(l.get_minimum_size().x*.5,120)
	var tw=l.create_tween()
	tw.tween_property(l,"position:y",l.position.y-40,1.6)
	tw.parallel().tween_property(l,"modulate:a",0.0,1.6).set_delay(.6)
	tw.tween_callback(l.queue_free)
func wild_watch() -> void:
	var kind=str(city.w.wildlife.get("kind",""))
	var r=city.watch_wildlife(cursor)
	act(r)
	if not r.ok: return
	world.highlight_resident="wildlife"
	wild_note(str(city.WILD_NAMES.get(kind,"Wildtier"))+" beobachtet")
	status.text=r.message+"\n"+str(WILD_FACTS.get(kind,""))
	get_tree().create_timer(5.0).timeout.connect(func(): if world.highlight_resident=="wildlife": world.highlight_resident="")
func wild_scare() -> void:
	var r=city.scare_wildlife(cursor)
	act(r)
	if not r.ok: return
	wild_note("Husch!")
	status.text=r.message
	# sofort ein Stück weglaufen lassen, nicht erst beim nächsten Spieltakt
	city.wildlife_tick()
	sync_world()

func float_text(msg: String,t: Vector2i) -> void:
	var m=RegEx.create_from_string("^([+−-]\\d+ \\S+)").search(msg)
	if m==null or DisplayServer.get_name()=="headless": return
	var l=label(m.get_string(1),30)
	l.add_theme_color_override("font_color",Color("#fff8e6"))
	l.add_theme_color_override("font_outline_color",Color("#3d4a2c"))
	l.add_theme_constant_override("outline_size",8)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	float_layer.add_child(l)
	var p=world.get_global_transform_with_canvas()*world.project(Vector2(t))
	l.position=p-Vector2(l.get_minimum_size().x*.5,70)
	var tw=l.create_tween().set_parallel(true)
	tw.tween_property(l,"position:y",l.position.y-70,1.4).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	tw.tween_property(l,"modulate:a",0.0,1.4).set_delay(.5)
	tw.chain().tween_callback(l.queue_free)

# Schutz gegen „Durchtippen“: Ein Finger, der gerade ein Menü geöffnet hat, darf in den ersten
# Augenblicken nicht schon einen Knopf des neuen Menüs auslösen.
var menu_built_at := -10000
var last_touch_ms := -10000
func touch_guard() -> bool:
	var now=Time.get_ticks_msec()
	return now-last_touch_ms<1500 and now-menu_built_at<380
func clear_buttons() -> void:
	menu_built_at=Time.get_ticks_msec()
	armed_button=null
	# Alte Fokus-Nachbarn verweisen sonst auf gelöschte Knöpfe (Steuerkreuz hängt an „Zurück“ fest).
	if back_button!=null:
		back_button.focus_neighbor_top=NodePath()
		back_button.focus_neighbor_bottom=NodePath()
	for b in actions.get_children():
		actions.remove_child(b)
		b.queue_free()

func add_button(t: String,cb: Callable) -> Button:
	var b=Button.new()
	b.text=t
	b.alignment=HORIZONTAL_ALIGNMENT_LEFT
	b.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
	# auf Touch-Geräten höhere Knöpfe mit mehr Abstand – weniger Danebentippen
	b.custom_minimum_size=Vector2(0,66 if touch_bar!=null else 54)
	button_style(b)
	actions.add_child(b)
	b.pressed.connect(func():
		if touch_guard(): return
		cb.call())
	return b

func focus_first() -> void:
	# Die Leiste ist beim Laufen ausgeblendet; unsichtbare Knöpfe können keinen Fokus bekommen.
	if not world_mode: panel.visible=true
	update_back()
	for n in actions.get_children():
		if n is Button:
			n.grab_focus()
			return
	if back_button.visible: back_button.grab_focus()

func show_title() -> void:
	cave.hide()
	interior.hide()
	world.show()
	on_title=true
	if touch_bar: touch_bar.visible=false
	world_mode=false
	if goal_panel: goal_panel.visible=false
	menu="title"
	clear_buttons()
	field.text="Deine kleine Welt"
	status.text="Abenteuer: sammle, versorge dein Dorf und erreiche neue Epochen.\nEndlos-Bauen: unbegrenzte Rohstoffe, kein Hunger, alle Gebäude – einfach drauflos bauen."
	var has_main=FileAccess.file_exists(city.MAIN_SLOT)
	var has_end=FileAccess.file_exists(city.ENDLESS_SLOT)
	if has_main: add_button("Weiterspielen · Abenteuer",func(): city.load_with_backup(city.MAIN_SLOT);begin())
	if has_end: add_button("Weiterspielen · Endlos-Bauen ∞",func(): city.load_with_backup(city.ENDLESS_SLOT);begin())
	if greeting_season(): add_button("🎄 Weihnachtsgruß von Sarah & Sven",open_greeting)
	if not city.full_version() and city.era_locked(start_era): start_era=0
	add_button("Neues Abenteuer · Rohstoffe sammeln, Epochen erreichen",func():
		start_mode="discover"
		if has_main: confirm_new()
		else: new_game())
	add_button("Endlos-Bauen ∞ · alles unbegrenzt, einfach bauen"+("" if city.full_version() else "  (Vollversion)"),func():
		if not city.full_version(): show_buy("title");return
		start_mode="creative"
		if has_end: confirm_new()
		else: new_game())
	add_button("Start-Epoche: "+city.data.ERAS[start_era],func(): show_eras())
	if city.beta: add_button("Beta · Was ist neu?",beta_news)
	if not city.full_version(): add_button("Vollversion freischalten · "+shop_price(),func():show_buy("title"))
	add_button("Spiel beenden",quit_game)
	era_label.text="MIDNOX  ·  TINY CITY    /    "+("BETA " if city.edition=="midnox" else "Version ")+str(ProjectSettings.get_setting("application/config/version"))
	hud.text="Eine Welt voller kleiner Wunder"
	hud.visible=true
	if res_row: res_row.visible=false
	hint.text="Steuerkreuz / OK oder Touch · Wähle deinen Start"
	focus_first()

# Amazon-Ausgabe: Vollversion per In-App-Kauf (de.midnox.shop.GodotShop, nur im Amazon-APK enthalten)
func start_shop() -> void:
	if city.edition=="midnox" or OS.get_name()!="Android": return
	var cls=JavaClassWrapper.wrap("de.midnox.shop.GodotShop")
	var runtime=Engine.get_singleton("AndroidRuntime") if Engine.has_singleton("AndroidRuntime") else null
	if cls==null or runtime==null: return
	shop=cls
	shop.start(runtime.getActivity())
	city.entitled=bool(shop.isPro())

func poll_shop(dt:float) -> void:
	shop_poll+=dt
	if shop_poll<1.0: return
	shop_poll=0.0
	var pro=bool(shop.isPro())
	if pro==city.entitled: return
	city.entitled=pro
	if not pro: return
	sfx("collect")
	hint.text="Vollversion freigeschaltet – alle Epochen und das Endlos-Bauen sind jetzt offen. Viel Spaß!"
	if menu=="Vollversion": leave_buy()

func shop_price() -> String:
	if shop==null: return "3,99 €"
	var p=str(shop.price())
	return p if not p.is_empty() else "3,99 €"

func show_buy(origin:String) -> void:
	shop_return=origin
	var was_title=on_title
	if was_title:
		menu="Vollversion"
		clear_buttons()
	else:
		submenu("Vollversion")
	field.text="Vollversion freischalten"
	status.text="Stein- und Jungsteinzeit sind gratis. Mit der Vollversion führst du dein Dorf durch alle Epochen – Bronzezeit, Antike, Mittelalter, Industrialisierung, Moderne, Gegenwart und Zukunft – und kannst im Endlos-Bauen mit unbegrenzten Rohstoffen ohne Grenzen gestalten.\n\nEinmal kaufen · keine Werbung · kein Abo · dein Spielstand bleibt erhalten."
	add_button("Für "+shop_price()+" freischalten",start_purchase)
	add_button("Später",leave_buy)
	focus_first()

func start_purchase() -> void:
	if shop!=null: shop.buy()
	else: hint.text="Der Kauf ist nur in der Amazon-Ausgabe auf dem Fire TV möglich."

func leave_buy() -> void:
	if shop!=null: shop.refresh()
	if shop_return=="title" or on_title: show_title()
	elif shop_return=="progress": progress_menu()
	else: open_world()

func synergy_text(t:Dictionary,d:Dictionary) -> String:
	var rules:Array=city.SYNERGY.get(str(t.build),[])
	if rules.is_empty(): return ""
	var have:Array=d.get("synergy",[])
	var parts:Array=[]
	for r in rules: parts.append(("✓ " if have.has(r[1]) else "○ ")+str(r[1]))
	return "\nNachbarschaft (+1 je ✓): "+" · ".join(parts)

const BETA_NEWS := [
	"Endlos-Bauen ∞: eigener Spielstand, unbegrenzte Rohstoffe, Epoche frei wählbar",
	"Tablet: Wischen mit Schwung, Zwei-Finger-Zoom, Fingertasten links, Vibration",
	"Menüs: mit dem Finger scrollen; Baumenü – erstes Tippen zeigt Infos, zweites baut",
	"Nachbarschaftsboni: passende Gebäude nebeneinander bringen +1 Ertrag (Vorschau beim Bauen)",
	"Figuren laufen um Wasser, Häuser und Bäume herum; Tiere bewegen die Beine",
	"Schönere Landschaft: Wälder in Gruppen, Lichtungen, Flusstiefe, Wolkenschatten",
	"Neue Ereignisse: Glänzender Fels, Heilerin, Erntedank, Hochwasser",
	"Wildtiere beobachten (mit Tier-Wissen) und verscheuchen – jetzt sichtbar",
	"Weihnachtsgruß von Sarah & Sven im Startmenü (1. Dezember bis 6. Januar)",
	"Flüssiger: Karte baut sich rund 6× schneller auf",
	"Hunger: eigenes Ziel „Vorräte auffüllen“, Schonzeit in den ersten 12 Tagen",
	"Anleitungen auf dem Tablet in Touch-Sprache; Zielkarte antippen klappt sie auf",
	"Fehlerbericht in Kamera & Einstellungen – Screenshot an Sven schicken",
	"Zielpfeil: ein gelber Pfeil zeigt, wo es beim aktuellen Ziel weitergeht",
	"Automatische Sicherungen (alle 5 Min., letzte 3) – Sicherung laden in den Einstellungen",
]
func beta_news() -> void:
	clear_buttons()
	field.text="Beta "+str(ProjectSettings.get_setting("application/config/version"))+" – Was ist neu?"
	status.text="• "+"\n• ".join(BETA_NEWS)+"\n\nDies ist eine Testversion. Fehler bitte an Sven melden."
	add_button("Zurück",show_title)
	focus_first()

# Persönlicher Gruß von Sarah & Sven im Startmenü: 1. Dezember bis 6. Januar,
# nicht in der öffentlichen Amazon-Ausgabe.
func greeting_season() -> bool:
	if city.edition=="amazon": return false
	# Bild und Stimmen sind privat und liegen nicht im öffentlichen Repo – ohne sie kein Knopf
	if not ResourceLoader.exists("res://art/gruss/bild.webp"): return false
	var d: Dictionary=city.date_override if not city.date_override.is_empty() else Time.get_date_dict_from_system()
	return int(d.month)==12 or (int(d.month)==1 and int(d.day)<=6)
func open_greeting() -> void:
	if greeting!=null: return
	music.stream_paused=true
	if touch_bar: touch_bar.visible=false
	greeting=preload("res://greeting.gd").new()
	add_child(greeting)
	greeting.closed.connect(func():
		greeting=null
		music.stream_paused=not city.w.get("music",true)
		show_title())

func backup_menu() -> void:
	submenu("Sicherungen")
	field.text="Sicherung laden"
	status.text="Alle 5 Minuten wird automatisch eine Sicherung angelegt (die letzten 3 bleiben). Laden ersetzt den aktuellen Stand – der wird vorher selbst gesichert."
	for b in city.backups(city.slot()):
		var t=Time.get_datetime_dict_from_unix_time(int(b.time))
		var bp:String=b.path
		add_button("Tag %d · %s · gespeichert %02d.%02d. %02d:%02d"%[int(b.day),str(city.data.ERAS[int(b.era)]),int(t.day),int(t.month),int(t.hour),int(t.minute)],func():
			# erst die gewählte Sicherung beiseitelegen, dann den aktuellen Stand sichern, dann laden
			var tmp="user://sicherung-laden.json"
			DirAccess.copy_absolute(ProjectSettings.globalize_path(bp),ProjectSettings.globalize_path(tmp))
			city.rotate_backups(city.slot(),true)
			if city.load_game(tmp):
				begin()
				hint.text="Sicherung geladen."
			else: hint.text="Diese Sicherung ließ sich nicht laden.")
	focus_first()

# Fehlerbericht für Tester: einfach einen Screenshot davon an Sven schicken
func error_report() -> void:
	submenu("Fehlerbericht")
	if errlog: errlog.flush()
	var head="Tiny City %s · %s%s\nGerät: %s · %s %s\nTag %d · %s · %s · %d Bewohner"%[
		str(ProjectSettings.get_setting("application/config/version")),city.edition,(" · BETA" if city.beta else ""),
		OS.get_model_name(),OS.get_name(),OS.get_version(),
		int(city.w.get("day",0)),str(city.data.ERAS[int(city.w.get("era",0))]),("Endlos" if city.creative() else "Abenteuer"),city.w.get("residents",{}).size()]
	var lines:Array=[]
	var list:Array=errlog.entries if errlog else []
	for i in range(list.size()-1,maxi(-1,list.size()-7),-1):
		var e=list[i]
		lines.append("• %s%s: %s\n   %s · zuletzt %s"%[e.kind,(" ×%d"%int(e.count) if int(e.count)>1 else ""),str(e.text).left(110),e.where,str(e.last).substr(5,11)])
	field.text="Fehlerbericht"
	status.text=head+"\n\n"+("Keine Fehler aufgezeichnet. 👍" if lines.is_empty() else "\n".join(lines))+"\n\nMach einen Screenshot und schick ihn an Sven."
	add_button("Bericht leeren",func():
		if errlog: errlog.clear()
		error_report())
	focus_first()

func era_switch_menu() -> void:
	submenu("Epoche wechseln")
	status.text="Im Endlos-Bauen wählst du den Baustil frei – vor und zurück. Gebäude bleiben stehen."
	for i in range(city.data.ERAS.size()):
		var mark="✓ " if i==int(city.w.era) else ""
		add_button(mark+city.data.ERAS[i]+("  · Vollversion" if city.era_locked(i) else ""),func():
			act(city.set_era(i))
			sync_world(true);update_labels())
	focus_first()

func confirm_new() -> void:
	menu="confirm_new"
	clear_buttons()
	field.text=("Neues Endlos-Bauen beginnen?" if start_mode=="creative" else "Neues Abenteuer beginnen?")
	status.text=("Deine bisherige Endlos-Welt" if start_mode=="creative" else "Dein bisheriges Abenteuer")+" wird überschrieben. Der andere Spielstand bleibt erhalten."
	add_button("Abbrechen",show_title)
	add_button("Neue Welt beginnen",new_game)
	focus_first()
func show_eras() -> void:
	menu="eras"
	clear_buttons()
	field.text="Startepoche wählen"
	for i in range(city.data.ERAS.size()):
		if city.era_locked(i): add_button(city.data.ERAS[i]+"  · Vollversion",func(): show_buy("title"))
		else: add_button(city.data.ERAS[i],func(): start_era=i;show_title())
	focus_first()
func new_game() -> void:
	city.new_world(start_mode,start_era,int(Time.get_unix_time_from_system()))
	begin()
func begin() -> void:
	on_title=false
	if touch_bar: touch_bar.visible=true
	last_founder_uid=int(city.w.residents.founder.uid)
	world.reset_living()
	chatter_timer=19.0
	cursor=Vector2i(int(city.w.cursor[0]),int(city.w.cursor[1]))
	sync_world(true)
	music.stream_paused=not city.w.music
	away_info=PROG.away_report(city)
	PROG.new_levels(city)
	save()
	open_world()
	if not away_info.is_empty(): away_menu()
	if DisplayServer.get_name()!="headless": call_deferred("daily_check")
func save() -> void:
	if on_title: return
	city.w.cursor=[cursor.x,cursor.y]
	PROG.mark_seen(city)
	var err=city.save_game()
	if err!=OK: hint.text="Speichern nicht möglich. Fehler "+str(err)

func open_world() -> void:
	cave.hide()
	interior.hide()
	world.show()
	world_mode=true
	menu="tile"
	tile_menu()
	for b in actions.get_children(): b.release_focus()
	back_button.release_focus()
	update_back()
	update_labels()
	world_hint()

func open_menu() -> void:
	cave.hide()
	interior.hide()
	world.show()
	# Select a large plot by its stable anchor.
	if city.occupied_plot(cursor):
		cursor=city.plot_anchor(cursor)
		sync_world()
	# Select a walking animal by its stable pen/home location.
	var animal=city.animal_key_at(cursor)
	if animal!="" and city.pos(animal)!=cursor:
		cursor=city.pos(animal)
		sync_world()
		world.person_target=world.standing_point(cursor)
	world_mode=false
	menu="tile"
	tile_menu()
	focus_first()
	hint.text="Steuerkreuz: Aktion wählen  ·  OK: bestätigen  ·  Zurück: Welt"

func act(r: Dictionary) -> void:
	if r.ok:
		sfx(r.sound)
		buzz(14)
		world.feedback(r.sound,cursor)
		float_text(r.message,cursor)
		gain_fame(int(FAME_BY_SOUND.get(r.sound,1)))
		sync_world()
		save()
	update_labels()
	hint.text=r.message

func tile_menu() -> void:
	world.highlight_resident=""
	clear_buttons()
	var k=city.key(cursor)
	var t=city.tile(cursor)
	var b=city.building(cursor)
	selected_animal=city.animal_key_at(cursor)
	var has_animal=selected_animal!=""
	var has_fence=city.fence_at(cursor)
	selected_wild=city.wild_near(cursor)
	selected_site=not city.construction_at(cursor).is_empty()
	var qa=quick_label()
	if qa!="": add_button("★ "+qa,func(): quick_action())
	if city.occupied_plot(cursor) and city.plot_anchor(cursor)!=cursor:
		add_button("Großes Gebäude / Baustelle öffnen",open_menu)
		add_button("Baustellenübersicht",construction_menu)
		update_labels();update_back();return
	if selected_site:
		add_button("Beim Bau helfen · 5 s schneller",func():act(city.help_construction(cursor)))
		add_button("Bauauftrag abbrechen",func():var r=city.cancel_construction(cursor);act(r);if_ok_tile(r))
		add_button("Baustellenübersicht",construction_menu)
		add_button("Dorfbewohner",resident_list_menu)
		update_labels();update_back();return
	var near_residents=world.resident_ids_near(cursor)
	if city.fishing_water(cursor)!=null or not city.w.fishing.is_empty():
		add_button("Angeln",fishing_menu)
	if city.fishing_water(cursor)!=null:
		add_button("Wasser schöpfen",func():act(city.scoop_water(cursor)))
	if selected_wild:
		add_button("Wildtier beobachten",func(): wild_watch())
		if city.GAME_MEAT.has(city.w.wildlife.kind):
			add_button("Jagen · "+city.weapon_name(),func():var r=city.hunt_wildlife(cursor);act(r);if_ok_tile(r))
			add_button("Jagdwaffen herstellen",weapon_menu)
		add_button("Wildtier verscheuchen",func(): wild_scare())
	if has_animal:
		add_button("Tier trainieren",func():act(city.train(cursor)))
		add_button("Zucht / Partner wählen",func():act(city.cross(cursor,true)))
		if not has_fence: add_button("Gehege bauen · "+city.cost_text(city.FENCE_COST),func():var r=city.build_fence(cursor);act(r);if_ok_tile(r))
	elif city.w.plants.has(k):
		add_button("Ernten",func():act(city.harvest(cursor)))
		add_button("Pflanzen kreuzen",func():act(city.cross(cursor,false)))
	elif b!="":
		if PROG.is_wonder(city,b): wonder_buttons()
		if b in ["hoehle","bergwerk"]: add_button("Höhle erkunden",enter_cave)
		if b=="bergwerk":
			add_button("Erz fördern",func():act(city.mine_work(cursor)))
			add_button("Förderziel auswählen",mine_preference_menu)
		if city.data.MINING_RECIPES.has(b): add_button("Verarbeitung / Rezept",mining_recipe_menu)
		if b in ["acker","gewaechshaus"]: add_button("Acker pflegen / aussäen",field_menu)
		if b=="regenfass": add_button("Regenwasser abholen",func():act(city.rain_collect(cursor)))
		if city.can_enter(cursor): add_button("Gebäude betreten",enter_interior)
		if city.data.UPGRADES.has(b): add_button("Gebäude ausbauen",upgrade_menu)
		if city.HOUSING.has(b):
			add_button("Als Zuhause wählen",func():act(city.home_here(cursor)))
			add_button("Familie & Beziehung",family_menu)
			add_button("Erwachsenes Kind einziehen",func():act(city.move_grown_child(cursor)))
			add_button("Siedler einladen · 4 Früchte",func():act(city.invite_resident(cursor)))
		if t.has("facility"):
			add_button("Produktion ein / aus",func():act(city.facility_toggle(cursor)))
			add_button("Gebäudelager abholen",func():act(city.collect(cursor)))
		if b=="friedhof": add_button("Gräber ansehen",func():cemetery_menu(city.key(cursor)))
		if b=="markt": add_button("Marktplatz · kaufen & verkaufen",func():market_menu(cursor))
		if b in ["lager","gasthaus","raeucherei","baeckerei"]:
			add_button("Fleisch zubereiten",func():act(city.cook_meat(cursor)))
			add_button("Pflanzliche Mahlzeit kochen",func():act(city.cook_simple(cursor)))
		if b=="lager": add_button("Fisch braten",func():act(city.cook_fish(cursor)))
		if b=="sitzbank": add_button("Auf der Bank ausruhen",func():act(city.rest_bench(cursor)))
		if b=="garten":
			add_button("Gemüse ernten",func():act(city.garden_harvest(cursor)))
			add_button("Beet gießen",func():act(city.garden_water(cursor)))
	elif city.ground(cursor)=="cave":
		add_button("Höhle erkunden",enter_cave)
		if int(city.w.era)>=2: add_button("Bergwerk bauen · "+city.cost_text(city.data.BUILD.bergwerk.cost),func():var r=city.place("bergwerk",cursor);act(r);if_ok_tile(r))
		add_button("Höhle beziehen · "+city.cost_text(city.data.BUILD.hoehle.cost),func():var r=city.place("hoehle",cursor);act(r);if_ok_tile(r))
	elif city.ground(cursor)!="water" and not has_fence:
		var g=city.ground(cursor)
		add_button("Baum fällen" if g=="wood" else "Fels abbauen" if g=="rock" else "Sammeln",gather_here)
	if b=="" and not city.w.plants.has(k) and not has_animal and city.ground(cursor)!="cave":
		if not has_fence:
			add_button("Bauen",build_menu)
			if city.tile_free(cursor): add_button("Dorf dekorieren",decoration_menu)
			add_button("Pflanzen",plant_menu)
		add_button("Tiere",animal_menu)
		if city.creative() and not has_fence: add_button("Gelände ändern",land_menu)
		if not has_fence and city.ground(cursor) in ["grass","wild"]:
			add_button("Gehege bauen · "+city.cost_text(city.FENCE_COST),func():var r=city.build_fence(cursor);act(r);if_ok_tile(r))
	elif city.creative() and b=="" and city.ground(cursor)=="cave": add_button("Gelände ändern",land_menu)
	if has_fence: add_button("Zaun entfernen",func():var r=city.remove_fence(cursor);act(r);if_ok_tile(r))
	if b!="" or city.w.plants.has(k):
		add_button("Entfernen",func():var r=city.remove(cursor);act(r);if_ok_tile(r))
	if city.w.insects.has(k): add_button("Insekt beobachten",func():act(city.insect_observe(cursor)))
	if city.ground(cursor) in ["grass","wild","water"]: add_button("Insekten anlocken",insect_menu)
	for id in near_residents:
		add_button("Bewohner: "+str(city.w.residents[id].name)+(" · hat einen Wunsch" if city.wish_text(id)!="" else ""),func():resident_menu(id))
	# Alles, was nicht zu diesem Feld gehört, steckt gesammelt in einem Untermenü
	add_button("Dorf & Übersicht ›",village_menu)
	add_button("Kamera & Einstellungen",settings_menu)
	update_labels()
	update_back()

func wonder_buttons() -> void:
	var st=PROG.wonder_stage(city,cursor)
	var name=str(city.data.BUILD[city.building(cursor)].name)
	field.text=name
	if PROG.wonder_done(city,cursor):
		status.text="Vollendet! Dauerhaft: "+str(PROG.WONDERS[city.building(cursor)].bonus)+"."
		return
	var part=PROG.wonder_next(city,cursor)
	status.text="Bauabschnitt %d von %d · Nächster Schritt: „%s“\nBenötigt: %s\nVollendet: %s"%[st,PROG.STAGES,str(part[0]),city.cost_text(part[1]),str(PROG.WONDERS[city.building(cursor)].bonus)]
	var ok=city.can_pay(part[1])
	var b=add_button("„%s“ · %s"%[str(part[0]),city.cost_text(part[1]) if ok else "fehlt "+missing_text(part[1])],func():
		var r=PROG.wonder_deliver(city,cursor)
		act(r)
		if r.ok:
			celebrate("Wunder vollendet!" if PROG.wonder_done(city,cursor) else "Bauabschnitt geschafft!")
			gain_fame(10)
		open_menu())
	if not ok:
		for cn in ["font_color","font_hover_color"]: b.add_theme_color_override(cn,Color("#9a9078"))

const VILLAGE_MENUS := ["Wie geht …?","Familie & Beziehung","Dorfbewohner","Aufgaben","Dorfereignisse","Dorfchronik","Gedenkbuch","Bergbau & Höhlen","Landwirtschaft","Nahrung & Jagd","Baustellen","Vorräte & Rohstoffe","Welt & Fortschritt"]

func village_menu() -> void:
	submenu("Dorf & Übersicht")
	field.text="Dorf & Übersicht"
	status.text="%d Bewohner · %s · Tag %d"%[city.w.people,city.data.ERAS[int(city.w.era)],int(city.w.day)]
	add_button("Dorfstufe & Wunder · Stufe %d"%PROG.level(city),village_level_menu)
	add_button("Wie geht …? (Hilfe)",help_menu)
	add_button("Dorfbewohner (%d)"%city.w.people,resident_list_menu)
	add_button("Familie & Beziehung",family_menu)
	add_button("Aufgaben",quest_menu)
	add_button("Vorräte & Rohstoffe",inventory_menu)
	add_button("Welt & Fortschritt",progress_menu)
	add_button("Landwirtschaft",farming_menu)
	add_button("Bergbau & Höhlen",mining_menu)
	add_button("Nahrung & Jagd",food_menu)
	add_button("Baustellenübersicht",construction_menu)
	add_button("Dorfereignisse · "+city.event_name(),event_menu)
	add_button("Dorfchronik",chronicle_menu)
	add_button("Gedenkbuch",cemetery_menu)
	add_button("Speichern & zum Hauptmenü",func():save();show_title())
	add_button("Speichern & Spiel beenden",quit_game)
	update_labels()
	focus_first()

func village_level_menu() -> void:
	submenu("Dorfstufe & Wunder")
	var sc=PROG.score(city)
	var lv=int(sc.level)
	field.text="Dorfstufe %d · %s"%[lv,PROG.level_title(lv)]
	var need=PROG.era_requirement(int(city.w.era))
	var txt="%d Dorfpunkte · nächste Stufe bei %d\n"%[int(sc.total),int(sc.to)]
	txt+="Wohnen %d · Versorgung %d · Handwerk %d · Schönheit %d · Wunder %d\n"%[int(sc.cats.wohnen),int(sc.cats.versorgung),int(sc.cats.handwerk),int(sc.cats.schoenheit),int(sc.cats.wunder)]
	txt+="%d verschiedene Gebäudearten (+%d) · %d Bewohner (+%d)\n"%[int(sc.variety),int(sc.variety)*4,int(sc.residents),int(sc.residents)*2]
	if int(city.w.era)<8: txt+="Für die %s brauchst du Dorfstufe %d."%[city.data.ERAS[int(city.w.era)+1],need]
	status.text=txt
	section("Wunder der Epochen")
	for k in PROG.WONDERS:
		var d=city.data.BUILD[k]
		var where=Vector2i(99999,99999)
		for key in city.w.tiles:
			if str(city.w.tiles[key].get("build",""))==k: where=city.pos(key)
		var state=""
		if where.x!=99999:
			var st=int(city.tile(where).get("stage",1))
			state="vollendet ✓" if st>=PROG.STAGES else "Abschnitt %d/%d"%[st,PROG.STAGES]
		elif PROG.wonder_built(city,k): state="im Bau"
		elif int(city.w.era)<int(d.era): state="ab "+str(city.data.ERAS[int(d.era)])
		else: state="offen"
		var info=str(d.name)+" – "+state+"\nVollendet: "+str(PROG.WONDERS[k].bonus)+"\nBau: freie Wiese (2×2) › Bauen › Wunder"
		var wb=add_button(str(d.name)+" · "+state,func():
			if where.x!=99999:
				cursor=where;sync_world(true);open_menu()
			else: hint.text=info.replace("\n"," · "))
		wb.focus_entered.connect(func():hint.text=info.replace("\n"," · "))
		if where.x==99999 and int(city.w.era)<int(d.era):
			for cn in ["font_color","font_hover_color"]: wb.add_theme_color_override(cn,Color("#9a9078"))
	section("Tipps")
	add_button("Wie bekomme ich Dorfpunkte?",func():hint.text="Jede NEUE Gebäudeart +4 extra · spätere Epochen und Ausbau zählen mehr · doppelte Gebäude immer weniger · Bewohner +2 · Wunder besonders viel · jede Stufe eine Belohnung, jede dritte ein Dorffest.")
	focus_first()

func quit_game() -> void:
	save()
	if has_meta("no_quit"): hint.text="(Spiel würde jetzt beendet)";return   # für automatische Tests
	get_tree().quit()

func submenu(s: String) -> void:
	if s not in ["Höhle","Höhlenwerkzeug"]: cave.hide()
	if s!="Innenraum":
		interior.hide()
		world.show()
	world_mode=false
	panel.visible=true
	menu=s
	if s!="Bewohner": world.highlight_resident=""
	clear_buttons()
	field.text=s
	status.text="Wähle eine Option."
func fishing_menu() -> void:
	if not city.w.fishing.is_empty() and cursor.distance_to(city.pos(city.w.fishing.water))>1.0:
		cursor=city.pos(city.w.fishing.water)
		sync_world()
		world.person_target=world.standing_point(cursor)
	submenu("Angeln")
	status.text=city.fishing_status()
	if not city.w.rod:
		add_button("Angel herstellen · "+city.cost_text(city.ROD_COST),func():
			var r=city.craft_rod()
			act(r)
			if r.ok: fishing_menu())
	else:
		add_button("Angel auswerfen",func():
			var r=city.cast_fishing(cursor)
			if r.ok:
				cursor=city.pos(city.w.fishing.water)
				sync_world()
				world.person_target=world.standing_point(cursor)
			act(r))
		add_button("Fisch einholen",func():
			var water:Vector2i=city.pos(city.w.fishing.water) if not city.w.fishing.is_empty() else cursor
			var r=city.reel_fishing()
			act(r)
			if r.ok: world.feedback("catch",water))
		add_button("Angeln beenden",func():act(city.cancel_fishing()))
	focus_first()

func inventory_menu() -> void:
	submenu("Vorräte & Rohstoffe")
	status.text="Alle gesammelten Dinge im Überblick."
	for r in city.data.RES:
		add_button(r+" · "+("∞" if city.creative() else str(int(city.w.res.get(r,0)))),func():hint.text=r+" in deinem Vorrat.")
	focus_first()

# Bauen: nach Zweck gruppiert, Bezahlbares zuerst, Erklärung in der Infozeile beim Ansteuern
const BUILD_GROUPS := [
	["Wohnen",["huette","haus","langhaus","gasthaus","gemeinschaftshaus","arkologie"]],
	["Essen & Handwerk",["lager","garten","raeucherei","baeckerei","speicher","werkstatt","saegewerk","schule","fabrik","warenhaus","labor","kuppel","brunnen"]],
	["Landwirtschaft",["acker","regenfass","bew_graben","kompost","trockenspeicher","wassermuehle","gewaechshaus"]],
	["Bergbau & Metall",["meiler","kupferofen","bronzegiesserei","eisenschmiede","aufbereitung"]],
	["Wunder der Epochen",["wunder_ahnenfeuer","wunder_steinkreis","wunder_sternwarte","wunder_fuerstenburg","wunder_amphitheater","wunder_kathedrale","wunder_bahnhof","wunder_fernsehturm","wunder_raumhafen"]],
]
const BUILD_INFO := {
	"pfad":"Weg – Bewohner laufen darauf schneller, das Dorf wirkt geordneter.",
	"bruecke":"Brücke über das Wasser – verbindet beide Ufer.",
	"markt":"Tauschmarkt – Rohstoffe gegen andere Rohstoffe tauschen.",
	"burg":"Burgturm – Wahrzeichen und Schutz des Dorfes.",
	"buero":"Büro & Kleiderladen – Kleidung und eine Arbeitsstelle für Bewohner.",
	"friedhof":"Steingrabplatz – Verstorbene bekommen hier ihre letzte Ruhe.",
	"acker":"Acker (2×2) – Feldfrüchte aussäen, gießen und ernten.",
	"regenfass":"Regenfass – sammelt Regenwasser zum Gießen.",
	"bew_graben":"Bewässerungsgraben – hält benachbarte Äcker feucht.",
	"gewaechshaus":"Gewächshaus – Feldfrüchte wachsen auch im Winter.",
}

func missing_text(c: Dictionary) -> String:
	if city.creative(): return ""
	var parts=PackedStringArray()
	for r in c:
		var n=int(c[r])-int(city.w.res.get(r,0))
		if n>0: parts.append("%d %s"%[n,r])
	return ", ".join(parts)

func build_info(k: String) -> String:
	var d=city.data.BUILD[k]
	var t=""
	if city.HOUSING.has(k): t="Zuhause mit %d Schlafplätzen."%int(city.HOUSING[k])
	elif city.data.FACILITIES.has(k):
		var f=city.data.FACILITIES[k]
		var inp=PackedStringArray()
		for r in f.input: inp.append("%d %s"%[int(f.input[r]),r])
		t=str(f.desc).trim_suffix(".")+". "+(" + ".join(inp)+" → " if not inp.is_empty() else "Liefert ")+"%d %s."%[int(f.amount),f.output]
	elif d.get("wonder",false): t="Wunder der Epoche (2×2) – in %d Bauabschnitten errichten. Vollendet: %s. Bringt viele Dorfpunkte."%[PROG.STAGES,str(PROG.WONDERS[k].bonus)]
	else: t=BUILD_INFO.get(k,d.name)
	var rules:Array=city.SYNERGY.get(k,[])
	if not rules.is_empty():
		var have:Array=city.synergy_at(k,cursor,maxi(1,int(d.get("footprint",1))))
		var parts:Array=[]
		for r in rules: parts.append(("✓ " if have.has(r[1]) else "○ ")+str(r[1]))
		t+="\nAn dieser Stelle (+1 je ✓): "+" · ".join(parts)
	if d.has("footprint"): t+="  Bauzeit %d s, %d×%d Felder."%[int(d.duration),int(d.footprint),int(d.footprint)]
	var m=missing_text(d.cost)
	return t+("\nKosten: "+city.cost_text(d.cost) if m=="" else "\nEs fehlen noch: "+m)

func section(t: String) -> void:
	var l=label(t.to_upper(),16)
	l.add_theme_color_override("font_color",Color("#7a6f55"))
	l.add_theme_constant_override("line_spacing",0)
	actions.add_child(l)

# Auf dem Tablet gibt es kein „Darüberfahren“: Erstes Tippen zeigt die Beschreibung,
# zweites Tippen auf denselben Knopf führt aus.
var armed_button: Button = null
func info_button(t: String,info: String,cb: Callable,dim: bool=false) -> Button:
	var hold=[null]   # Lambdas fangen Werte ein – über die Liste kennt der Knopf sich selbst
	var b=add_button(t,func():
		var me: Button=hold[0]
		if touch_bar!=null and Time.get_ticks_msec()-last_touch_ms<1500 and armed_button!=me:
			if armed_button!=null and is_instance_valid(armed_button): armed_button.text=armed_button.get_meta("plain",armed_button.text)
			armed_button=me
			me.set_meta("plain",me.text)
			me.text="▶ "+t+"   – nochmal tippen"
			status.text=info
			return
		armed_button=null
		cb.call())
	hold[0]=b
	if dim:
		for cn in ["font_color","font_hover_color"]: b.add_theme_color_override(cn,Color("#9a9078"))
	b.focus_entered.connect(func():status.text=info)
	b.mouse_entered.connect(func():status.text=info)
	return b

func build_menu() -> void:
	submenu("Bauen")
	var avail=[]
	for k in city.data.BUILD:
		if k in ["hoehle","bergwerk"]: continue
		var d=city.data.BUILD[k]
		if d.get("decor",false): continue
		if d.get("period_build",false) and int(city.w.era)<int(d.era): continue
		if not city.creative() and (city.w.era<d.era or (d.has("need") and not city.w.milestones.get(d.need,false))): continue
		if bool(d.get("water",false))!=(city.ground(cursor)=="water"): continue
		if not city.farm_build_allowed(k): continue
		if d.get("wonder",false) and PROG.wonder_built(city,k): continue
		avail.append(k)
	var groups=BUILD_GROUPS.duplicate(true)
	var used=[]
	for g in groups: used.append_array(g[1])
	groups.append(["Dorf & Wege",avail.filter(func(k):return k not in used)])
	for g in groups:
		var ks=avail.filter(func(k):return k in g[1])
		if ks.is_empty(): continue
		ks.sort_custom(func(a,b):return int(city.can_pay(city.data.BUILD[a].cost))>int(city.can_pay(city.data.BUILD[b].cost)))
		if groups.size()>1: section(g[0])
		for k in ks:
			var d=city.data.BUILD[k]
			var ok=city.can_pay(d.cost)
			info_button(d.name+" · "+(city.cost_text(d.cost) if ok else "fehlt "+missing_text(d.cost)),build_info(k),func(): var r=city.place(k,cursor);act(r);if_ok_tile(r),not ok)
	if avail.is_empty(): status.text="Hier kann gerade nichts gebaut werden."
	focus_first()

func decoration_menu() -> void:
	submenu("Dorf dekorieren")
	status.text="Kleine Details verschönern das Dorf. Bewohner erholen sich in der Nähe ihres Zuhauses."
	for k in city.data.BUILD:
		var d:Dictionary=city.data.BUILD[k]
		if not d.get("decor",false) or not city.light_can_build(k): continue
		var ok=city.can_pay(d.cost)
		info_button(d.name+" · "+(city.cost_text(d.cost) if ok else "fehlt "+missing_text(d.cost)),d.name+" – verschönert das Dorf, Bewohner erholen sich in der Nähe.\nKosten: "+city.cost_text(d.cost),func():var r=city.place(k,cursor);act(r);if_ok_tile(r),not ok)
	focus_first()

func upgrade_menu() -> void:
	submenu("Gebäudeausbau")
	var b=city.building(cursor)
	if b=="": open_menu();return
	var level=city.building_level(cursor)
	var max_level=1+city.data.UPGRADES.get(b,[]).size()
	var next=city.upgrade_next(cursor)
	field.text=city.building_name(cursor)
	status.text="Stufe %d/%d"%[level,max_level]
	if not city.construction_at(cursor).is_empty():
		status.text=city.construction_status(cursor)
		add_button("Zur Baustelle",open_menu)
	elif next.is_empty():
		status.text+=" · vollständig ausgebaut."
	else:
		status.text+="\nNächste Stufe: "+str(next.name)+"\n"+str(next.benefit)+"\nKosten: "+city.cost_text(next.cost)
		if int(next.get("duration",0))>0: status.text+="\nBauzeit: %d s"%int(next.duration)
		if not city.creative() and int(city.w.era)<int(next.era):
			status.text+="\nAb "+str(city.data.ERAS[int(next.era)])
		add_button("Jetzt ausbauen",func():
			var r=city.upgrade_building(cursor)
			act(r)
			if r.ok:
				if not city.construction_at(cursor).is_empty(): open_menu()
				else: upgrade_menu())
	add_button("Gebäude nutzen",open_menu)
	focus_first()

# Was OK auf diesem Feld direkt erledigt (ohne Menü). Leer = OK öffnet das Menü.
func quick_label() -> String:
	if city.occupied_plot(cursor) and city.plot_anchor(cursor)!=cursor: return ""
	if not city.construction_at(cursor).is_empty(): return ""
	if city.gift_at(cursor): return "Geschenk öffnen"
	var k=city.key(cursor)
	if city.animal_key_at(cursor)!="": return ""
	if city.w.plants.has(k): return "Ernten" if int(city.w.plants[k].get("growth",0))>=100 else ""
	var t=city.tile(cursor)
	if t.has("facility") and int(t.facility.stock)>0: return "Lager abholen"
	if city.building(cursor)!="" or city.fence_at(cursor): return ""
	var g=city.ground(cursor)
	if g=="wood": return "Baum fällen"
	if g=="rock": return "Fels abbauen"
	return ""

func quick_action() -> bool:
	var q=quick_label()
	if q=="": return false
	var r: Dictionary
	if q=="Geschenk öffnen": r=city.open_gift(cursor)
	elif q=="Ernten": r=city.harvest(cursor)
	elif q=="Lager abholen": r=city.collect(cursor)
	else: r=city.gather(cursor)
	act(r)
	if r.ok and q in ["Baum fällen","Fels abbauen","Ernten"]: try_lucky_find()
	tile_menu()
	for b in actions.get_children(): b.release_focus()
	back_button.release_focus()
	world_hint(r.message)
	return true

func update_goal() -> void:
	if goal_panel==null: return
	if not goal_panel.has_meta("tap"):
		goal_panel.set_meta("tap",true)
		goal_panel.mouse_filter=Control.MOUSE_FILTER_STOP
		goal_panel.gui_input.connect(func(e):
			if (e is InputEventMouseButton and e.pressed and e.button_index==MOUSE_BUTTON_LEFT) or (e is InputEventScreenTouch and e.pressed):
				goal_how.visible=not goal_how.visible
				goal_panel.size=Vector2(360,0))
	var g=GUIDE.next_goal(city)
	var show_it=not g.is_empty() and not on_title and city.w.get("guide",true) and not cave.visible and not interior.visible
	goal_panel.visible=show_it
	world.goal_tile=goal_target(str(g.get("id",""))) if show_it else null
	if g.is_empty(): return
	if goal_id!="" and goal_id!=str(g.id):
		celebrate("Ziel geschafft!")
	# Die Anleitung erscheint nur kurz bei einem neuen Ziel; danach bleibt nur die Überschrift sichtbar.
	if goal_id!=str(g.id):
		goal_how.visible=true
		var gid=str(g.id)
		get_tree().create_timer(12.0).timeout.connect(func():
			if goal_id==gid:
				goal_how.visible=false
				goal_panel.size=Vector2(360,0))
	goal_id=str(g.id)
	goal_title.text=str(g.title)
	goal_how.text=touch_text(str(g.how))
	goal_panel.size=Vector2(360,0)

# Passendes Feld zum Ziel in der Nähe – dort zeigt ein Pfeil hin
func goal_target(id: String) -> Variant:
	var home=city.w.family.get("home","")
	match id:
		"geschenke":
			return nearest(func(p): return city.gifts().has(city.key(p)))
		"sammeln":
			var need_wood=int(city.w.res.get("Holz",0))<3
			return nearest(func(p): return city.building(p)=="" and city.ground(p)==("wood" if need_wood else "rock"))
		"lager","heim":
			if id=="heim":
				var cv=nearest(func(p): return city.ground(p)=="cave" and city.building(p)=="",5)
				if cv!=null: return cv
			return nearest(func(p): return city.tile_free(p) and city.ground(p)=="grass")
		"partner","bond","baby":
			return city.pos(home) if str(home)!="" else null
		"ernten","essen":
			var ripe=nearest(func(p):
				var pl=city.w.plants.get(city.key(p),{})
				return not pl.is_empty() and int(pl.get("growth",0))>=100)
			if ripe!=null: return ripe
			if id=="ernten": return nearest(func(p): return city.tile_free(p) and city.ground(p)=="grass")
	return null
func nearest(pred: Callable,radius: int=8) -> Variant:
	var best=null; var bd=1e9
	for y in range(cursor.y-radius,cursor.y+radius+1):
		for x in range(cursor.x-radius,cursor.x+radius+1):
			var p=Vector2i(x,y)
			var d=Vector2(p-cursor).length_squared()
			if d<bd and pred.call(p): bd=d; best=p
	return best

# Anleitungen sprechen von Fernbedienung (Steuerkreuz, OK, ≡ Menü). Auf dem Tablet umformulieren.
func touch_mode() -> bool:
	return touch_bar!=null and (DisplayServer.is_touchscreen_available() or Time.get_ticks_msec()-last_touch_ms<60000)
func touch_text(t: String) -> String:
	if not touch_mode(): return t
	t=t.replace("Geh mit dem Steuerkreuz zu einem Baum oder Felsen und drück OK.","Tippe auf einen Baum oder Felsen und dann auf den ★-Knopf oben im Menü.")
	t=t.replace("Hingehen und OK drücken","Antippen")
	t=t.replace("hingehen und OK drücken","antippen")
	t=t.replace("drück auf dem Strauch OK zum Ernten","tippe den Strauch an und dann ★ Ernten")
	t=t.replace("Stell dich auf eine freie Wiese,","Tippe eine freie Wiese an,")
	t=t.replace("stell dich auf eine Höhle","tippe eine Höhle an")
	t=t.replace("Stell dich ","Tippe ")
	t=t.replace("≡ Menü","Feldmenü")
	t=RegEx.create_from_string("\\(([^()]*): OK\\)").sub(t,"($1: antippen)",true)
	t=RegEx.create_from_string("\\bmit OK\\b").sub(t,"per Antippen",true)
	t=RegEx.create_from_string("\\bOK\\b").sub(t,"★",true)
	return t

func celebrate(t: String) -> void:
	if DisplayServer.get_name()=="headless": return
	sfx("clap")
	var l=label(t,44)
	l.add_theme_color_override("font_color",Color("#fff3c4"))
	l.add_theme_color_override("font_outline_color",Color("#5b4a1c"))
	l.add_theme_constant_override("outline_size",10)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	float_layer.add_child(l)
	var vs=get_viewport().get_visible_rect().size
	l.position=Vector2(vs.x*.5-l.get_minimum_size().x*.5,vs.y*.36)
	l.pivot_offset=l.get_minimum_size()*.5
	l.scale=Vector2(.6,.6)
	var tw=l.create_tween()
	tw.tween_property(l,"scale",Vector2.ONE,.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_interval(1.4)
	tw.tween_property(l,"modulate:a",0.0,.6)
	tw.tween_callback(l.queue_free)

func help_menu() -> void:
	submenu("Wie geht …?")
	status.text="Wähle ein Thema – die Erklärung steht hier oben."
	for t in GUIDE.topics(city):
		info_button(str(t[0]),str(t[1]),func():status.text=str(t[1]))
	focus_first()

func check_village_level() -> void:
	for lv in PROG.new_levels(city):
		var gift=PROG.level_reward(city,lv)
		sfx("levelup")
		celebrate("Dorfstufe %d – %s!"%[lv,PROG.level_title(lv)])
		hint.text="Dorfstufe %d erreicht! Belohnung: %s"%[lv,gift]
		save()

func gain_fame(n: int) -> void:
	n=int(round(float(n)*PROG.fame_factor(city)))
	for lv in FUN.add_fame(city,n):
		var gift=FUN.level_reward(city,lv)
		sfx("levelup")
		celebrate("Ruhm-Stufe %d!"%lv)
		hint.text="Ruhm-Stufe %d erreicht! Belohnung: %s"%[lv,gift]
		save()
	update_labels()

func try_lucky_find() -> void:
	var f=FUN.lucky_find(city)
	if f.is_empty(): return
	sfx("bonus")
	float_text("+ Fund!",cursor)
	celebrate(f.text)
	hint.text="Glücksfund! "+str(f.text)+" "+str(f.gain)
	gain_fame(3)

func away_menu() -> void:
	submenu("Willkommen zurück")
	field.text="Willkommen zurück!"
	var txt="Du warst %s weg. Dein Dorf war fleißig:"%str(away_info.span)
	for l in away_info.lines: txt+="\n• "+str(l)
	if str(away_info.gain)!="": txt+="\n\nErtrag: "+str(away_info.gain)
	if away_info.get("capped",false): txt+="\n(Gezählt werden höchstens 8 Stunden – schau öfter vorbei!)"
	status.text=txt
	add_button("Weiter",func():open_world())
	add_button("Dorfstufe & Wunder ansehen",village_level_menu)
	sfx("reward")
	focus_first()

func daily_check() -> void:
	var d=FUN.daily_bonus(city)
	if d.is_empty(): return
	save()
	sfx("reward")
	celebrate("Tagesbonus!" if int(d.streak)<2 else "Tagesbonus – %d Tage in Folge!"%int(d.streak))
	var first=int(city.w.day)<=1 and int(city.w.tick)<20
	hint.text=("Willkommen in deiner kleinen Welt! Startbonus: %s%s" if first else "Schön, dass du wieder da bist! Tagesbonus: %s%s")%[d.gain," · Komm morgen wieder, die Serie bringt mehr!" if int(d.streak)<7 else ""]
	update_labels()

func show_event(e: Dictionary) -> void:
	if e.is_empty(): return
	current_event=e
	submenu("Ereignis")
	field.text=str(e.title)
	status.text=str(e.text)
	sfx(str(e.sound))
	if str(e.sound) in ["wolf","thunder"]: sfx("alarm")
	for c in e.choices:
		var ok=city.can_pay(c[1])
		var t=str(c[0])+("" if ok else "  (fehlt "+missing_text(c[1])+")")
		info_button(t,str(e.text),func():choose_event(c),not ok)
	focus_first()

func choose_event(c: Array) -> void:
	var r=FUN.resolve(city,str(c[2]),c[1])
	if not r.ok and str(r.message).begins_with("Dafür fehlt"):
		hint.text=r.message; sfx("fail"); return
	current_event={}
	sfx(r.sound)
	if r.ok: celebrate("Gut gemacht!" if int(r.fame)>=5 else "Geschafft")
	city.record_event("Ereignis",str(r.message))
	gain_fame(int(r.fame))
	sync_world()
	save()
	open_world()
	world_hint(str(r.message))

func gather_here() -> void:
	var r=city.gather(cursor)
	act(r)
	if r.ok:
		try_lucky_find()
		open_world()
		world_hint(r.message)
	else: hint.text=r.message

func world_hint(msg: String="") -> void:
	if not world_mode or on_title: return
	var q=quick_label()
	var place=field.text.split("\n")[0] if field!=null else ""
	var keys=(place+"   ·   " if place!="" else "")+("OK: "+q+"   ·   ≡ Menü: alle Aktionen" if q!="" else "OK: Aktionen")+"   ·   Zurück: Hauptmenü"
	if touch_bar!=null and (DisplayServer.is_touchscreen_available() or Time.get_ticks_msec()-last_touch_ms<60000):
		keys=(place+"   ·   " if place!="" else "")+"Tippen: Feld wählen   ·   Wischen: Karte schieben   ·   2 Finger: Zoom   ·   ☰ Menü"
	hint.text=(msg+"   ·   " if msg!="" else "")+keys

func if_ok_tile(r: Dictionary) -> void:
	if r.ok: open_menu()
	hint.text=r.message
func plant_menu() -> void:
	submenu("Pflanzen")
	var ok=city.can_pay({"Früchte":1})
	status.text="Saatgut kostet 1 Frucht."+("" if ok else " Du hast keine Früchte mehr – erst sammeln.")
	for k in city.data.PLANTS:
		var d=city.data.PLANTS[k]
		if city.creative() or city.w.era>=d.era:
			info_button(d.name+" · bringt %d %s"%[int(d.base),d.fruit],"%s – wächst heran und bringt bei der Ernte etwa %d %s. Saatgut: 1 Frucht."%[d.name,int(d.base),d.fruit],func():var r=city.plant(k,cursor);act(r);if_ok_tile(r),not ok)
	focus_first()

func animal_menu() -> void:
	submenu("Tiere anfreunden")
	var ok=city.can_pay({"Früchte":2})
	status.text="Anfreunden kostet 2 Früchte. Mit Zaun läuft das Tier nicht weg."
	for k in city.data.ANIMALS:
		var d=city.data.ANIMALS[k]
		if city.creative() or city.w.era>=d.era:
			info_button(d.name+" · "+str(d.job),"%s – Aufgabe: %s, bringt %s. Anfreunden: 2 Früchte."%[d.name,d.job,d.resource],func():var r=city.pet(k,cursor);act(r);if_ok_tile(r),not ok)
	focus_first()
func land_menu() -> void:
	submenu("Landschaft")
	for pair in [["grass","Wiese"],["water","Wasser"],["wood","Wald"],["rock","Felsen"],["cave","Höhle"]]:
		add_button(pair[1],func():var r=city.landscape(cursor,pair[0]);act(r);if_ok_tile(r))
	focus_first()
func family_menu() -> void:
	submenu("Familie & Beziehung")
	status.text=family_text()
	add_button("Partner kennenlernen" if city.w.residents.founder.female else "Partnerin kennenlernen",func():act(city.meet_partner()))
	add_button("Zeit zu zweit verbringen",func():act(city.spend_time()))
	add_button("Liebe & Nachwuchs",romance_action)
	add_button("Zum Zuhause gehen",func():
		if city.w.family.home=="":
			hint.text="Baue eine Hütte oder beziehe eine Höhle."
		else:
			cursor=city.pos(city.w.family.home)
			sync_world(true)
			save()
			open_world())
	add_button("Liebe entdecken / erforschen",func():act(city.discover_love()))
	add_button("Beziehungen im Dorf",func():relationship_list(int(city.w.residents.founder.uid)))
	add_button("Familienmitglieder",family_members_menu)
	focus_first()

func romance_action() -> void:
	var r=city.plan_baby()
	if r.ok:
		cursor=city.pos(city.w.family.home)
		sync_world(true)
		world.start_romance(cursor)
	act(r)

func family_text() -> String:
	var f: Dictionary=city.w.family
	var t=city.family_status()
	if int(f.due)>=0: t+="\nBaby in %d Spieltagen"%maxi(0,int(f.due)-int(city.w.day))
	elif f.partner and int(f.bond)>=3: t+="\nNachwuchs: 5 Früchte, 2 Holz, ein freies Bett."
	elif not f.partner and city.romantic_partner("founder")=="": t+="\nWarmes Zuhause, 2 Betten, 3 Früchte."
	elif not f.partner: t+="\nBeziehungen im Dorf öffnen."
	else: t+="\nGemeinsame Zeit: 1 Frucht pro Tag."
	return t

func family_members_menu() -> void:
	resident_list_menu(true)

func resident_list_menu(family_only:bool=false) -> void:
	submenu("Familienmitglieder" if family_only else "Dorfbewohner")
	var wishes=0
	var ids:Array=[]
	for id in city.w.residents:
		if family_only and str(id).begins_with("settler:"): continue
		if city.wish_text(id)!="": wishes+=1;ids.push_front(id)
		else: ids.append(id)
	status.text="%d lebende Dorfbewohner · %d Verstorbene"%[city.w.people,city.w.graves.size()]+("\n%d offene Wünsche – erfülle sie für bessere Stimmung."%wishes if wishes>0 else "")
	for id in ids:
		var r:Dictionary=city.w.residents[id]
		var wish=city.wish_text(id)
		add_button(("%s: %s"%[r.name,wish]) if wish!="" else "%s · %d T. · %s"%[r.name,city.resident_age(id),city.resident_stage(id)],func():resident_menu(id))
	add_button("Gedenkbuch",cemetery_menu)
	focus_first()

func resident_current() -> bool:
	return city.w.residents.has(selected_resident) and int(city.w.residents[selected_resident].uid)==selected_resident_uid

func resident_menu(id:String) -> void:
	if not city.w.residents.has(id): resident_list_menu();return
	submenu("Bewohner")
	selected_resident=id
	selected_resident_uid=int(city.w.residents[id].uid)
	world.highlight_resident=id
	field.text=str(city.w.residents[id].name)
	status.text=city.resident_status(id)
	add_button("Unterhalten",func():
		if resident_current(): act(city.resident_talk(id));world.chatter_actor=id;world.chatter_clock=0.0)
	add_button("Mahlzeit geben",func():
		if resident_current(): act(city.resident_feed(id)))
	var uid=int(city.w.residents[id].uid)
	add_button("Beziehungen",func():relationship_list(uid))
	add_button("Fähigkeiten",func():skill_menu(uid))
	add_button("Stammbaum",func():lineage_menu(uid))
	var jobs=["frei","ruhe","spielen","tanzen"] if city.resident_stage(id)=="Kind" else ["holz","stein","ernte","bauer","bergbau","sammeln","wasser","fisch","jagd","kochen","bau","pflege","tanzen","ruhe","frei"]
	for job_v in jobs:
		add_button(city.JOBS[job_v],func():
			if resident_current(): act(city.resident_job(id,job_v)))
	add_button("Bewohner auf der Karte zeigen",func():
		if resident_current():
			cursor=Vector2i(world.resident_position(id).round())
			world.recenter(cursor,true)
			world.highlight_resident=id
			update_labels())
	add_button("Alle Dorfbewohner",resident_list_menu)
	add_button("Gedenkbuch",cemetery_menu)
	focus_first()

func relationship_list(uid:int) -> void:
	var id=city.id_for_uid(uid)
	if id=="": resident_list_menu();return
	relation_a=uid
	submenu("Beziehungen")
	field.text="Beziehungen · "+str(city.w.residents[id].name)
	status.text="Freundschaften, gemeinsame Zeit und Familien. Wähle einen Dorfbewohner."
	for other in city.w.residents:
		if other==id: continue
		var r:Dictionary=city.w.residents[other]
		var pair:Dictionary=city.get_pair(id,other)
		var marker=" · verheiratet" if pair.get("married",false) else (" · Liebe %d"%int(pair.love) if int(pair.get("love",0))>0 else "")
		add_button("%s · Freundschaft %d%s"%[r.name,int(pair.get("friend",0)),marker],func():relationship_detail(uid,int(r.uid)))
	if actions.get_child_count()==0: status.text="Noch keine weiteren Dorfbewohner. Lade Siedler in freie Wohnplätze ein."
	add_button("Alle Dorfbewohner",resident_list_menu)
	focus_first()

func relationship_detail(uid:int,other_uid:int) -> void:
	var a=city.id_for_uid(uid)
	var b=city.id_for_uid(other_uid)
	if a=="" or b=="": relationship_list(uid);return
	relation_a=uid;relation_b=other_uid
	submenu("Beziehung")
	field.text=str(city.w.residents[a].name)+" & "+str(city.w.residents[b].name)
	status.text=city.social_status(a,b)
	for item in [["talk","Gemeinsam unterhalten"],["gift","Geschenk machen · 2 Früchte"],["flirt","Flirten"],["heirat","Hochzeit feiern"],["baby","Familie gründen"]]:
		if item[0] in ["flirt","heirat","baby"] and (city.related(a,b) or city.resident_stage(a)=="Kind" or city.resident_stage(b)=="Kind"): continue
		add_button(item[1],func():
			var aa=city.id_for_uid(uid);var bb=city.id_for_uid(other_uid)
			var r=city.social_action(aa,bb,item[0])
			if r.ok and item[0]=="baby" and aa in ["founder","partner"] and bb in ["founder","partner"] and city.w.family.home!="":
				world.start_romance(city.pos(city.w.family.home))
			act(r)
			relationship_detail(uid,other_uid))
	focus_first()

func skill_menu(uid:int) -> void:
	var id=city.id_for_uid(uid)
	if id=="": resident_list_menu();return
	relation_a=uid
	submenu("Fähigkeiten")
	var r:Dictionary=city.w.residents[id]
	field.text=str(r.name)+" · Fähigkeiten"
	status.text="Charakter: "+str(r.trait)+"\nÜbung bringt Erfahrung und spart Energie."
	for job in ["holz","stein","ernte","bauer","bergbau","sammeln","wasser","fisch","jagd","kochen","bau","pflege"]:
		add_button(city.JOBS[job]+" · "+str(int(r.skills.get(job,0)))+"/30",func():act(city.resident_job(id,job));skill_menu(uid))
	focus_first()

func lineage_menu(uid:int) -> void:
	relation_a=uid
	submenu("Stammbaum")
	var profile:Dictionary=city.w.lineage.get(str(uid),{})
	if profile.is_empty(): status.text="Keine Daten vorhanden.";return
	field.text="Familie · "+str(profile.name)
	status.text="Geboren: Tag %d"%int(profile.born)
	if int(profile.died)>=0: status.text+=" · verstorben: Tag %d"%int(profile.died)
	status.text+="\nEltern:"
	for parent in profile.parents:
		var ancestor:Dictionary=city.w.lineage.get(str(int(parent)),{})
		if not ancestor.is_empty(): status.text+="\n"+str(ancestor.name)
	if profile.parents.is_empty(): status.text+=" nicht überliefert"
	for entry in city.w.lineage.values():
		if uid in entry.parents: add_button("Kind: "+str(entry.name)+(" · verstorben" if int(entry.died)>=0 else ""),func():lineage_menu(int(entry.uid)))
	add_button("Alle Dorfbewohner",resident_list_menu)
	focus_first()

func chronicle_menu(page:int=0) -> void:
	submenu("Dorfchronik")
	chronicle_page=page
	field.text="Dorfchronik"
	var entries:Array=city.w.chronicle
	status.text="%d Erinnerungen · Seite %d"%[entries.size(),page+1]
	var start=maxi(0,entries.size()-1-page*20)
	for i in range(start,maxi(-1,start-20),-1):
		if entries.is_empty(): break
		var event:Dictionary=entries[i]
		add_button("Tag %d · %s · %s"%[int(event.day),event.kind,str(event.text).left(36)],func():
			submenu("Chronikeintrag")
			field.text="Tag %d · %s"%[int(event.day),event.kind]
			status.text=str(event.text)
			add_button("Zur Chronik",func():chronicle_menu(page));focus_first())
	if page>0: add_button("Neuere Ereignisse",func():chronicle_menu(page-1))
	if start>=20: add_button("Ältere Ereignisse",func():chronicle_menu(page+1))
	focus_first()

func event_menu() -> void:
	submenu("Dorfereignisse")
	field.text=city.event_name()
	if city.w.event.is_empty():
		status.text="Händler und Dorffeste kommen regelmäßig zu Besuch."
		add_button("Dorffest veranstalten · 4 Früchte",func():act(city.arrange_festival());event_menu())
	else:
		status.text="Noch %d Tage · %s"%[maxi(0,int(city.w.event.until)-int(city.w.day)),"Bereits teilgenommen" if city.w.event.used else "Du bist eingeladen!"]
		if city.w.event.kind=="haendler" and city.w.event.has("offers"):
			status.text="Noch %d Tage · Münzen: %d · Der Händlerkarren hat seltene Waren dabei."%[maxi(0,int(city.w.event.until)-int(city.w.day)),int(city.w.res.get("Münzen",0))]
			for i in range(city.w.event.offers.size()):
				var o:Dictionary=city.w.event.offers[i]
				add_button(city.offer_text(o)+(" · verkauft" if o.sold else " · %d Münzen"%int(o.price)),func():act(city.buy_offer(i));event_menu())
		if not city.w.event.used:
			add_button("Holz gegen Früchte tauschen" if city.w.event.kind=="haendler" else "Mitfeiern · 2 Früchte",func():act(city.join_event());event_menu())
		add_button("Ereignis auf der Karte zeigen",func():
			cursor=city.pos(city.w.event.place);sync_world(true);open_world())
	focus_first()

func enter_interior() -> void:
	var r=city.enter_building(cursor)
	act(r)
	if not r.ok: return
	submenu("Innenraum")
	field.text=city.building_name(cursor)
	status.text="Innenraum · Wähle eine Tätigkeit oder tippe auf den Boden."
	world.hide()
	interior.enter(city.building(cursor),int(city.w.era))
	if city.HOUSING.has(city.building(cursor)):
		add_button("Zum Bett · schlafen",func():interior.move_to(Vector2(280,510),"sleep");act(city.rest_inside(cursor)))
	add_button("Zum Tisch · Mahlzeit essen",func():interior.move_to(Vector2(650,525));act(city.resident_feed("founder")))
	if city.building(cursor) in ["lager","gasthaus","raeucherei","baeckerei"]:
		add_button("Fleisch zubereiten",func():interior.move_to(Vector2(680,490),"cook");act(city.cook_meat(cursor)))
		add_button("Kochen",func():interior.move_to(Vector2(680,490),"cook");act(city.cook_simple(cursor)))
		add_button("Fisch braten",func():interior.move_to(Vector2(680,490),"cook");act(city.cook_fish(cursor)))
	if city.tile(cursor).has("facility"):
		add_button("Produktion ein / aus",func():interior.move_to(Vector2(680,510));act(city.facility_toggle(cursor)))
		add_button("Gebäudelager abholen",func():interior.move_to(Vector2(680,510));act(city.collect(cursor)))
	if city.building(cursor)=="markt": add_button("Marktplatz · kaufen & verkaufen",func():market_menu(cursor))
	add_button("Durch den Raum gehen",func():interior.move_to(Vector2(180,600) if interior.point.x>450 else Vector2(740,570)))
	add_button("Gebäude verlassen",leave_interior)
	focus_first()

func leave_interior() -> void:
	interior.hide()
	world.show()
	open_menu()

func food_status() -> String:
	var hungry=0
	for r in city.w.residents.values():
		if int(r.get("hunger",0))>0: hungry+=1
	return "Essbare Vorräte: "+("∞" if city.creative() else str(city.food_stock()))+" · Fleisch: "+str(int(city.w.res.Fleisch))+" (roh)\n%d Bewohner · %d hungrig"%[int(city.w.people),hungry]+("\nNächste Versorgung in %d Spieltagen"%maxi(0,int(city.w.food_next)-int(city.w.day)) if city.w.hunger_enabled and not city.creative() else "\nHunger deaktiviert.")

func food_menu() -> void:
	submenu("Nahrung & Jagd")
	status.text=food_status()
	add_button("Jagdwaffen · "+city.weapon_name(),weapon_menu)
	if not city.w.wildlife.is_empty():
		add_button("Wildtier auf Karte zeigen",func():cursor=city.wild_pos();sync_world(true);open_menu())
		if city.GAME_MEAT.has(city.w.wildlife.kind): add_button("Wildtier jagen",func():act(city.hunt_wildlife(cursor)))
	add_button("Landwirtschaft",farming_menu)
	add_button("Wintervorräte",preserve_menu)
	add_button("Bewohner mit Nahrung versorgen",resident_list_menu)
	add_button("Baustellenübersicht",construction_menu)
	add_button("Vorräte",inventory_menu)
	focus_first()

func weapon_menu() -> void:
	submenu("Jagdwaffen")
	status.text="Ausgerüstet: "+city.weapon_name()+"\nWaffen dienen ausschließlich der Wildjagd. Neue Epochen schalten bessere Werkzeuge frei."
	for i in range(city.WEAPONS.size()):
		var d:Dictionary=city.WEAPONS[i]
		if int(d.era)>int(city.w.era): continue
		add_button(str(d.name)+(" · ausrüsten" if i in city.w.weapons else " · "+city.cost_text(d.cost)),func():act(city.craft_weapon(i));weapon_menu())
	focus_first()

func construction_menu() -> void:
	submenu("Baustellen")
	status.text="%d laufende Bauprojekte · Bauarbeiter verkürzen die Bauzeit."%city.w.construction.size()
	for k in city.w.construction:
		var site:Dictionary=city.w.construction[k]
		add_button(str(city.data.BUILD[site.kind].name)+" · "+str(maxi(0,int(site.until)-int(city.w.tick)))+" s",func():cursor=city.pos(k);sync_world(true);open_menu())
	add_button("Dorfbewohner als Bauarbeiter einsetzen",resident_list_menu)
	focus_first()

func cemetery_menu(tile_key:String="") -> void:
	submenu("Gedenkbuch")
	status.text="%d Verstorbene · davon %d noch ohne Grabplatz."%[city.w.graves.size(),city.w.graves.filter(func(g):return g.cemetery=="").size()]
	if city.w.graves.is_empty(): status.text="Noch keine Grabinschriften. Hier bewahrst du die Geschichten deines Dorfes."
	for g in city.w.graves:
		if tile_key!="" and g.cemetery!=tile_key: continue
		add_button("%s · Tag %d · %d T."%[g.name,g.died,g.age],func():grave_details(int(g.uid)))
	if tile_key!="": add_button("Alle Verstorbenen",cemetery_menu)
	focus_first()

func grave_details(uid:int) -> void:
	for g in city.w.graves:
		if int(g.uid)!=uid: continue
		submenu("Grab")
		selected_grave=uid
		field.text="In Erinnerung an "+str(g.name)
		status.text="Geboren: Tag %d%s\nVerstorben: Tag %d\nAlter: %d Spieltage\nLetzte Tätigkeit: %s\n%s\n%s"%[g.born," (vor Dorfgründung)" if int(g.born)<1 else "",g.died,g.age,g.job,g.cause,"Ruhestätte: Friedhof "+str(g.cemetery) if g.cemetery!="" else "Noch ohne Ruhestätte – errichte einen Friedhof."]
		add_button("Gedenkbuch öffnen",cemetery_menu)
		focus_first()
		return

func quest_menu() -> void:
	submenu("Aufgaben")
	status.text="%d/%d Belohnungen abgeholt"%[city.w.quest_claimed.size(),city.data.QUESTS.size()]
	for q in city.data.QUESTS:
		var state="✓" if city.w.quest_claimed.has(q.id) else ("★" if city.quest_value(q)>=int(q.target) else "○")
		add_button("%s %s · %d/%d"%[state,q.title,mini(city.quest_value(q),int(q.target)),q.target],func():quest_detail(q.id))
	focus_first()

func reward_text(reward:Dictionary) -> String:
	var parts=PackedStringArray()
	for r in reward: parts.append("%d %s"%[int(reward[r]),r])
	return " + ".join(parts)

func quest_detail(id:String) -> void:
	for q in city.data.QUESTS:
		if q.id!=id: continue
		submenu("Aufgabe")
		selected_quest=id
		field.text=q.title
		status.text=q.description+"\nFortschritt: %d/%d\nBelohnung: %s"%[mini(city.quest_value(q),int(q.target)),q.target,reward_text(q.reward)]
		if city.w.quest_claimed.has(id): status.text+="\nBelohnung bereits abgeholt."
		else: add_button("Belohnung abholen",func():act(city.quest_claim(id));quest_detail(id))
		add_button("Alle Aufgaben",quest_menu)
		focus_first()
		return

func insect_menu() -> void:
	submenu("Insekten")
	status.text="Blüten und Wiesen locken kleine Helfer an. Libellen lieben Wasser."
	for kind in city.data.INSECTS:
		add_button(city.data.INSECTS[kind].name,func():act(city.attract_insect(kind,cursor)))
	focus_first()

func progress_menu() -> void:
	submenu("Welt & Fortschritt")
	var rem=city.remaining()
	var need=PROG.era_requirement(int(city.w.era))
	var lv=PROG.level(city)
	status.text="Nächste Epoche: "+("bereit" if rem.is_empty() else ", ".join(rem))+("" if city.creative() or int(city.w.era)>=8 else "\nDorfstufe %d/%d %s"%[lv,need,"✓" if lv>=need else "– baue mehr und vielfältiger"])
	for k in ["werkzeug","feuer","metall"]:
		add_button(city.data.TASK[k],func():act(city.learn(k)))
	add_button("Liebe erforschen",func():act(city.discover_love()))
	add_button("Jagdwaffen",weapon_menu)
	add_button("Rohstoffe tauschen",trade_menu)
	add_button("Bergbau & Höhlen",mining_menu)
	add_button("Technologiebaum · 63 Entdeckungen",tech_menu)
	add_button("Forschung (+2 Wissen)",func():act(city.research()))
	add_button("Kleidung besorgen",func():act(city.clothing()))
	add_button("Bewerben",func():act(city.job()))
	add_button("Angel herstellen · "+city.cost_text(city.ROD_COST),func():act(city.craft_rod()))
	if city.creative(): add_button("Epoche wechseln (Baustil)",era_switch_menu)
	add_button("Nächste Epoche"+("  · Vollversion" if city.era_locked(int(city.w.era)+1) and int(city.w.era)<8 else ""),func():
		if city.era_locked(int(city.w.era)+1) and int(city.w.era)<8: show_buy("progress");return
		act(city.advance()))
	add_button("Aufgaben",quest_menu)
	add_button("Errungenschaften",achievement_menu)
	add_button("Dorfchronik",chronicle_menu)
	add_button("Dorfereignisse",event_menu)
	focus_first()
func market_menu(site:Variant) -> void:
	trade_site=site
	submenu("Marktplatz")
	field.text="Marktplatz · "+city.season_name()
	var deals=city.market_deals()
	status.text="Münzen: %d"%int(city.w.res.get("Münzen",0))
	if deals.deal!="": status.text+="\nAngebot des Tages: %s für %d Münzen"%[deals.deal,city.market_buy_price(deals.deal)]
	if deals.wanted!="": status.text+="\nGesucht: %s – Händler zahlen %d Münzen"%[deals.wanted,city.market_sell_price(deals.wanted,site)]
	add_button("Waren verkaufen",func():market_list(true))
	add_button("Waren kaufen",func():market_list(false))
	add_button("Tauschen ohne Münzen",func():trade_menu(site))
	add_button("Preise je nach Jahreszeit erklären",func():
		hint.text="Im Winter sind Essen und Brennholz teuer, im Herbst nach der Ernte sind Getreide, Gemüse und Früchte günstig. Jeden Tag gibt es ein Angebot und eine gesuchte Ware. Ein ausgebauter Markt zahlt beim Verkauf mehr.")
	focus_first()

func market_list(sell:bool,focus_index:int=1) -> void:
	submenu("Markt: verkaufen" if sell else "Markt: kaufen")
	field.text="Verkaufen" if sell else "Kaufen"
	status.text="Münzen: %d · Menge pro Druck: %d\n↑ teuer  ·  ↓ günstig (Jahreszeit)"%[int(city.w.res.get("Münzen",0)),market_qty]
	add_button("Menge ändern: %d → %d"%[market_qty,{1:5,5:10,10:1}[market_qty]],func():market_qty={1:5,5:10,10:1}[market_qty];market_list(sell,0))
	var shown=0
	for r in city.MARKET_BASE:
		if not city.market_known(r): continue
		var have=int(city.w.res.get(r,0))
		if sell and have<=0: continue
		var price=city.market_sell_price(r,trade_site) if sell else city.market_buy_price(r)
		var trend=city.market_trend(r)
		var idx=actions.get_child_count()
		var mark={"teuer":" ↑","günstig":" ↓","Angebot":" · Angebot","gesucht":" · gesucht"}.get(trend,"")
		add_button("%s (%d) · %d %s%s"%[r,have,price,"Münze" if price==1 else "Münzen",mark],func():
			act(city.market_sell(r,market_qty,trade_site) if sell else city.market_buy(r,market_qty))
			market_list(sell,idx))
		shown+=1
	if shown==0: status.text+="\nNichts zu verkaufen – sammle oder produziere zuerst Waren."
	update_back()
	var kids=actions.get_children().filter(func(n):return n is Button)
	if kids.is_empty(): focus_first()
	else: kids[clampi(focus_index,0,kids.size()-1)].grab_focus()

func trade_menu(market:Variant=null) -> void:
	trade_site=market
	submenu("Tausch: abgeben")
	var terms=city.trade_terms(trade_site)
	status.text="%d Einheiten gegen %d andere."%terms
	for r in city.data.RES:
		add_button(r,func():trade_from=r;trade_to_menu())
	focus_first()
func trade_to_menu() -> void:
	submenu("Tausch: erhalten")
	status.text="%d %s abgeben"%[city.trade_terms(trade_site)[0],trade_from]
	for r in city.data.RES:
		if r!=trade_from: add_button(r,func():act(city.trade(trade_from,r,trade_site)))
	focus_first()
func achievement_menu() -> void:
	submenu("Errungenschaften")
	status.text="%d von %d erreicht"%[city.w.ach.size(),city.data.ACH.size()]
	for k in city.data.ACH:
		add_button(("✓  " if city.w.ach.has(k) else "○  ")+city.data.ACH[k],func():hint.text=city.data.ACH[k]+(" · erreicht" if city.w.ach.has(k) else " · noch zu entdecken"))
	focus_first()
func settings_menu() -> void:
	submenu("Einstellungen")
	add_button("Tag-Nacht-Wechsel · "+({"auto":"automatisch","day":"nur Tag","night":"nur Nacht"}.get(city.w.light_mode,"automatisch")),daylight_menu)
	add_button("Jahreszeiten: "+("an" if city.w.seasons_enabled else "aus"),func():
		city.w.seasons_enabled=not city.w.seasons_enabled;world.refresh();save();settings_menu())
	add_button("Wetter: "+("an" if city.w.weather_enabled else "aus"),func():
		city.w.weather_enabled=not city.w.weather_enabled;world.refresh();save();settings_menu())
	add_button("Zielkarte oben links: "+("an" if city.w.get("guide",true) else "aus"),func():
		city.w.guide=not city.w.get("guide",true);save();update_goal();settings_menu())
	if touch_bar!=null: add_button("Vibration bei Aktionen: "+("an" if city.w.get("vibrate",true) else "aus"),func():
		city.w.vibrate=not city.w.get("vibrate",true);save();settings_menu())
	if not city.backups(city.slot()).is_empty(): add_button("Sicherung laden",backup_menu)
	add_button("Fehlerbericht · "+("keine Fehler" if errlog==null or errlog.total()==0 else "%d Meldungen"%errlog.total()),error_report)
	add_button("Blickrichtung drehen",func():world.rotation_steps=(world.rotation_steps+1)%4;world.recenter(cursor,false))
	add_button("Näher heran",func():zoom_by(.14))
	add_button("Weiter heraus",func():zoom_by(-.14))
	add_button("Musik an / aus",func():city.w.music=not city.w.music;music.stream_paused=not city.w.music;save();hint.text="Musik "+("an" if city.w.music else "aus"))
	add_button("Geräusche an / aus",func():city.w.effects=not city.w.effects;save();update_ambience();hint.text="Geräusche "+("an" if city.w.effects else "aus"))
	add_button("Natürliche Vermehrung",func():city.w.nature=not city.w.nature;save();hint.text="Ausbreitung "+("an" if city.w.nature else "aus"))
	add_button("Tiere können entlaufen: "+("an" if city.w.escape_enabled else "aus"),func():
		city.w.escape_enabled=not city.w.escape_enabled
		save()
		settings_menu()
		hint.text="Entlaufen "+("an" if city.w.escape_enabled else "aus"))
	add_button("Bewohnergeräusche: "+("an" if city.w.chatter_enabled else "aus"),func():
		city.w.chatter_enabled=not city.w.chatter_enabled
		save()
		settings_menu()
		hint.text="Bewohnergeräusche "+("an" if city.w.chatter_enabled else "aus"))
	add_button("Wildtierbesuche: "+("an" if city.w.wildlife_enabled else "aus"),func():
		city.w.wildlife_enabled=not city.w.wildlife_enabled
		if not city.w.wildlife_enabled: city.w.wildlife={}
		else: city.w.wildlife_next=int(city.w.tick)+12
		world.refresh()
		save()
		settings_menu()
		hint.text="Wildtierbesuche "+("an" if city.w.wildlife_enabled else "aus"))
	add_button("Hunger / Verhungern: "+("an" if city.w.hunger_enabled and not city.creative() else "aus"),func():
		if city.creative(): hint.text="Im Endlos-Bauen gibt es keinen Hunger.";return
		city.w.hunger_enabled=not city.w.hunger_enabled
		city.w.food_next=int(city.w.day)+3
		if not city.w.hunger_enabled:
			for r in city.w.residents.values(): r.hunger=0
		save();settings_menu())
	add_button("Automatische Liebe: "+("an" if city.w.auto_love else "aus"),func():city.w.auto_love=not city.w.auto_love;save();settings_menu())
	add_button("Natürliche Lebensdauer: "+("an" if city.w.aging_enabled else "aus"),func():
		city.w.aging_enabled=not city.w.aging_enabled
		if city.w.aging_enabled:
			for r in city.w.residents.values(): r.death_day=maxi(int(r.death_day),int(city.w.day)+12)
		save();settings_menu())
	add_button("Lizenzen",license_menu)
	add_button("Hauptmenü",func():save();show_title())
	focus_first()

func daylight_menu() -> void:
	submenu("Tageslicht")
	status.text="Die Beleuchtung wechselt sanft in etwa drei Minuten. Ernten, Alter und Spielregeln bleiben unverändert."
	for entry in [["auto","Automatischer Tag-Nacht-Wechsel"],["day","Immer Tag"],["night","Immer Nacht"]]:
		add_button(("✓ " if city.w.light_mode==entry[0] else "")+entry[1],func():
			city.w.light_mode=entry[0]
			save()
			daylight_menu()
			update_labels())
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
	check_village_level()
	era_label.text="TINY CITY   /   "+city.data.ERAS[int(city.w.era)]+"   ·   Tag "+str(int(city.w.day))+(" · "+city.sky_label() if city.sky_label()!="Tag" else "")+" · "+city.season_name()+" · "+city.weather_name()+"   ·   "+("ENDLOS-BAUEN ∞" if city.creative() else "ABENTEUER")
	update_goal()
	hud.visible=city.creative()
	res_row.visible=not city.creative()
	if city.creative(): hud.text="Alle Rohstoffe unbegrenzt"
	else:
		for r in RES_ORDER:
			var n=int(city.w.res[r])
			res_slots[r].box.visible=n>0 or r in ["Holz","Stein","Früchte"]
			res_slots[r].num.text=str(n)
		var vs=PROG.score(city)
		village_label.text="Dorf %d"%int(vs.level)
		village_bar.max_value=maxi(1,int(vs.to)-int(vs.from))
		village_bar.value=int(vs.total)-int(vs.from)
		var fi=FUN.fame_info(city)
		fame_label.text="Ruhm %d"%int(fi.level)
		fame_bar.max_value=FUN.fame_need(int(fi.level))
		fame_bar.value=int(fi.xp)
	if menu=="Familie & Beziehung": status.text=family_text()
	if menu=="Angeln": status.text=city.fishing_status()
	if menu=="Nahrung & Jagd": status.text=food_status()
	if menu=="Ackerpflege": status.text=city.farm_status(cursor)
	if menu=="Höhle": status.text=cave_status()
	if menu=="Erzverarbeitung" and city.tile(cursor).has("facility"):
		var t=city.tile(cursor);var d=city.facility_spec(t)
		status.text=str(d.name)+"\n"+city.cost_text(d.input)+" → %d %s\nLager: %d · "%[int(d.amount),str(d.output),int(t.facility.stock)]+("beendet letzte Charge" if t.facility.get("stop_after",false) else "in Betrieb" if t.facility.active else "pausiert")
	if menu=="Wintervorräte": status.text="Haltbare Vorräte: %d · Im Winter zuerst essen. Trocknen erforschen."%int(city.w.res["Wintervorräte"])
	if menu=="Baustellen": status.text="%d laufende Bauprojekte · Bauarbeiter verkürzen die Bauzeit."%city.w.construction.size()
	if menu=="Bewohner":
		status.text=city.resident_status(selected_resident) if resident_current() else "Dieser Bewohner ist verstorben. Das Gedenkbuch bewahrt seine Geschichte."
		if not resident_current(): world.highlight_resident=""
	if menu!="tile": return
	if not city.construction_at(cursor).is_empty():
		field.text="Baustelle"
		status.text=city.construction_status(cursor)
		return
	if city.occupied_plot(cursor) and city.plot_anchor(cursor)!=cursor:
		field.text=city.building_name(city.plot_anchor(cursor));status.text="Teil eines großen Bauwerks · OK zum Öffnen."
		return
	var k=city.key(cursor)
	var p=city.w.plants.get(k,{})
	var a=city.animal_at(cursor)
	var t=city.tile(cursor)
	var b=city.building(cursor)
	var g=city.ground(cursor)
	field.text=city.building_name(cursor) if b!="" else {"wood":"Wald","rock":"Felsen","wild":"Wildwiese","grass":"Wiese","water":"Wasser","cave":"Natürliche Höhle"}[g]
	status.text="Feld %d, %d · %d Bewohner"%[cursor.x,cursor.y,int(city.w.people)]
	if b!="" and city.HOUSING.has(b):
		status.text="%d/%d Schlafplätze belegt · %s"%[city.housing_occupancy(cursor),city.housing_capacity(cursor),"Familienzuhause" if city.w.family.home==k else "Wohnraum"]
	elif b=="friedhof":
		status.text="%d/%d Gräber · Ort der Erinnerung"%[city.cemetery_count(cursor),city.cemetery_capacity(cursor)]
	elif b in ["acker","gewaechshaus"]:
		status.text=city.farm_status(cursor)
	elif b=="regenfass":
		status.text="Regenwasser: %d · bewässert benachbarte Äcker."%int(t.get("water",0))
	elif b=="garten":
		status.text="Gemüsebeet · "+("Erntebereit" if city.garden_ready(cursor) else "Wächst noch %d s"%maxi(1,int(t.get("garden_ready",0))-int(city.w.tick)))+ (" · gegossen" if t.get("garden_watered",false) else "")
	elif b=="lager":
		status.text="Hier kannst du frische Fische braten. Vorrat: %d Fische."%int(city.w.res.Fische)
	elif g=="water" and b=="":
		status.text="Angeln oder Wasser schöpfen am erreichbaren Ufer." if city.fishing_water(cursor)!=null else "Suche eine freie Uferstelle."
	elif g=="cave" and b=="":
		status.text="Natürlicher Höhleneingang · drei erkundbare Ebenen mit Rohstoffen. Auch als Zuhause nutzbar."
	elif b=="bergwerk":
		status.text="Bergwerk · Bergarbeiter fördern erreichbare, endliche Erzvorkommen."
	elif city.fence_at(cursor) and a.is_empty():
		field.text="Leeres Gehege"
		status.text="Ein sicherer Platz für ein Tier."
	if not p.is_empty():
		field.text=city.data.PLANTS[p.type].name
		status.text="Wachstum %d%% · Generation %d · Ertrag %d"%[int(p.growth),int(p.generation),int(p.traits.yield)]
	elif not a.is_empty():
		field.text=city.data.ANIMALS[a.type].name
		status.text="Vertrauen %d/3 · Gen. %d\n%s\n%s"%[int(a.trust),int(a.generation),city.animal_status(cursor),city.data.ANIMALS[a.type].job]
	elif t.has("facility"):
		var d=city.facility_spec(t)
		var f=t.facility
		status.text="%s → %d %s\nLager %d/%d · %s"%[city.cost_text(d.input),int(d.amount),d.output,int(f.stock),int(d.capacity),("%ds"%int(f.remaining) if f.remaining>0 else "wartet auf Material") if f.active else "pausiert"]
		status.text+=synergy_text(t,d)
	if b!="" and city.data.UPGRADES.has(b):
		status.text+="\nAusbaustufe %d/%d"%[city.building_level(cursor),1+city.data.UPGRADES[b].size()]
	if b!="" and city.data.BUILD[b].get("decor",false): 
		status.text="Dekoration · schenkt Bewohnern in der Nähe Wohlbefinden."
		if b in ["fackel","oelschale","laterne","stromlampe"]: status.text=city.data.BUILD[b].name+" · leuchtet bei Nacht."
		if b=="sitzbank": status.text="Holzbank · Erholung und gute Stimmung."

func _process(dt: float) -> void:
	if panel!=null: panel.visible=not (world_mode and not on_title) and greeting==null
	if shop!=null: poll_shop(dt)
	if city.w.is_empty() or on_title: return
	fling_step(dt)
	chatter_timer-=dt
	if chatter_timer<=0.0:
		chatter_timer=14.0+randf()*13.0
		if city.w.chatter_enabled and city.w.effects and not world.romantic():
			var choice=randi_range(1,CHATTER_COUNT-1)
			if choice>=previous_chatter and previous_chatter>0: choice+=1
			previous_chatter=choice
			var key="chatter_"+str(choice)
			sounds[key].pitch_scale=randf_range(.90,1.10)
			sfx(key)
			world.chatter()
	xmas_timer-=dt
	if xmas_timer<=0.0:
		xmas_timer=20.0
		var n=city.xmas_update()
		if n>0:
			save()
			celebrate("Ho ho ho!")
			hint.text=touch_text("Der Weihnachtsmann war da und hat %d Geschenk%s im Dorf versteckt – hingehen und OK drücken!"%[n,"e" if n>1 else ""])
			update_labels()
	tick_timer+=dt
	if tick_timer>=1.0:
		tick_timer-=1.0
		if errlog: errlog.flush()
		if int(city.w.tick)%5==0:
			update_music_mood()
			update_ambience()
		if world_mode and current_event.is_empty() and FUN.event_due(city):
			FUN.schedule_next(city)
			show_event(FUN.pick_event(city))
		var news=city.w.family.news
		var news_id=int(city.w.news_id)
		var had_wild=not city.w.wildlife.is_empty()
		var was_bite=city.fishing_ready()
		city.w.cursor=[cursor.x,cursor.y]
		city.tick()
		var uid=int(city.w.residents.founder.uid)
		if last_founder_uid>=0 and uid!=last_founder_uid:
			world.reset_living()
			world.recenter(Vector2i(city.resident_anchor("founder")),false)
			cursor=city.resident_anchor("founder")
		last_founder_uid=uid
		world.refresh()
		if city.w.family.news!=news:
			hint.text=city.w.family.news
			sfx("collect")
		if news_id!=int(city.w.news_id):
			hint.text=city.w.news
			sfx("wild" if not had_wild and not city.w.wildlife.is_empty() else ("splash" if not was_bite and city.fishing_ready() else "click"))
		if menu=="tile" and (selected_animal!=city.animal_key_at(cursor) or selected_wild!=city.wild_near(cursor) or selected_site!= (not city.construction_at(cursor).is_empty())):
			tile_menu()
			if not world_mode: focus_first()
		update_labels()
		if int(city.w.tick)%12==0: save()

# Menü mit dem Finger scrollen: Wischen über die Knöpfe scrollt, statt einen Knopf auszulösen.
var list_touch := -1
var list_start := Vector2.ZERO
var list_scroll0 := 0
var list_scrolling := false
func list_scroll_input(event: InputEvent) -> bool:
	if event is InputEventScreenTouch or event is InputEventScreenDrag: last_touch_ms=Time.get_ticks_msec()
	if scroll==null or not panel.visible: return false
	if event is InputEventScreenTouch:
		if event.pressed and list_touch==-1 and scroll.get_global_rect().has_point(event.position):
			list_touch=event.index; list_start=event.position; list_scroll0=scroll.scroll_vertical; list_scrolling=false
		elif not event.pressed and event.index==list_touch:
			list_touch=-1
			if list_scrolling: return true
		return false
	if event is InputEventScreenDrag and event.index==list_touch:
		var dy=event.position.y-list_start.y
		if not list_scrolling and absf(dy)>18.0: list_scrolling=true
		if list_scrolling:
			scroll.scroll_vertical=list_scroll0-int(dy)
			return true
		return false
	# Die vom System nachgebildeten Maus-Ereignisse: beim Scrollen das Loslassen ins Leere legen,
	# damit kein Knopf ausgelöst wird.
	if list_scrolling and event is InputEventMouseButton and not event.pressed and event.device==InputEvent.DEVICE_ID_EMULATION:
		event.position=Vector2(-9999,-9999); event.global_position=event.position
	if list_touch!=-1 and list_scrolling and event is InputEventMouseMotion and event.device==InputEvent.DEVICE_ID_EMULATION:
		return true
	return false

func _input(event: InputEvent) -> void:
	if list_scroll_input(event):
		get_viewport().set_input_as_handled()
		return
	if event.is_action_pressed("ui_cancel") or (event is InputEventKey and event.pressed and not event.echo and event.keycode in [KEY_BACKSPACE,KEY_ESCAPE,KEY_BACK]) or (event is InputEventJoypadButton and event.pressed and event.button_index in [JOY_BUTTON_B,JOY_BUTTON_BACK]):
		if greeting!=null: greeting.back()
		else: back_native()
		get_viewport().set_input_as_handled()
		return
	if cave.visible and menu=="Höhle" and cave_walk_mode:
		var step=Vector2i.ZERO
		if event.is_action_pressed("ui_up",true): step=Vector2i.UP
		elif event.is_action_pressed("ui_down",true): step=Vector2i.DOWN
		elif event.is_action_pressed("ui_left",true): step=Vector2i.LEFT
		elif event.is_action_pressed("ui_right",true): step=Vector2i.RIGHT
		elif event.is_action_pressed("ui_accept"):
			cave_panel(false)
			get_viewport().set_input_as_handled()
			return
		if step!=Vector2i.ZERO:
			cave_move(cave_pos+step)
			get_viewport().set_input_as_handled()
		return
	if on_title or not world_mode: return
	var dir=Vector2i.ZERO
	if event.is_action_pressed("ui_up",true): dir=Vector2i(0,-1)
	elif event.is_action_pressed("ui_down",true): dir=Vector2i(0,1)
	elif event.is_action_pressed("ui_left",true): dir=Vector2i(-1,0)
	elif event.is_action_pressed("ui_right",true): dir=Vector2i(1,0)
	elif event.is_action_pressed("ui_accept"):
		if not quick_action(): open_menu()
		get_viewport().set_input_as_handled()
		return
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode in [KEY_MENU,KEY_MEDIAPLAY,KEY_TAB]:
		open_menu()
		get_viewport().set_input_as_handled()
		return
	if dir!=Vector2i.ZERO:
		move_world(dir)
		tile_menu()
		for b in actions.get_children(): b.release_focus()
		back_button.release_focus()
		world_hint()
		get_viewport().set_input_as_handled()

# ---------------------------------------------------------------- Tablet-Steuerung (0.25)
# Tippen = Feld wählen/öffnen · Wischen = Karte verschieben · Zwei Finger = Zoomen.
# Getippt wird erst beim Loslassen, damit Wischen nicht versehentlich Menüs öffnet.
const TAP_SLOP := 16.0
var touches := {}
var drag_start := Vector2.ZERO
var drag_cursor := Vector2i.ZERO
var dragging := false
var pinch_dist := 0.0
var pinch_zoom := 1.0
var pinch_used := false
var mouse_down := false
# Schwung: Nach schnellem Wischen gleitet die Karte weiter und bremst sanft ab
var fling_vel := Vector2.ZERO
var fling_d := Vector2.ZERO
var fling_on := false
var last_drag_pos := Vector2.ZERO
var last_drag_ms := 0
func fling_step(dt: float) -> void:
	if not fling_on: return
	fling_d+=fling_vel*dt
	fling_vel*=exp(-4.5*dt)
	var t=world.screen_to_tile_delta(-fling_d)
	cursor=drag_cursor+t
	world.panning=true
	world.pan_view(cursor,fling_d+world.project_delta(Vector2(t)))
	if fling_vel.length()<45.0: fling_stop()
func fling_stop() -> void:
	if not fling_on: return
	fling_on=false
	world.settle_view()
	world.panning=false
	world_hint()
	if panel.visible and menu==tile_menu_name(): tile_menu()
func _unhandled_input(event: InputEvent) -> void:
	if on_title: return
	if (event is InputEventMouseButton or event is InputEventMouseMotion) and event.device==InputEvent.DEVICE_ID_EMULATION: return
	if event is InputEventMouseButton and event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
		if not cave.visible and not interior.visible: zoom_by(.07 if event.button_index==MOUSE_BUTTON_WHEEL_UP else -.07)
		get_viewport().set_input_as_handled(); return
	if event is InputEventMagnifyGesture:
		if not cave.visible and not interior.visible: set_zoom(world.zoom*event.factor)
		get_viewport().set_input_as_handled(); return
	var idx:=-1
	var pressed:=false
	var released:=false
	var moved:=false
	if event is InputEventScreenTouch:
		idx=event.index; pressed=event.pressed; released=not event.pressed
	elif event is InputEventScreenDrag:
		idx=event.index; moved=true
	elif event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		idx=0; pressed=event.pressed; released=not event.pressed; mouse_down=event.pressed
	elif event is InputEventMouseMotion and mouse_down:
		idx=0; moved=true
	else: return
	var map_ok=not cave.visible and not interior.visible
	# Berührungen auf Menü, Leisten und Fingertasten gehören nicht der Karte
	if pressed and over_ui(event.position): return
	if pressed:
		fling_stop()
		fling_vel=Vector2.ZERO
		touches[idx]=event.position
		if touches.size()==1:
			drag_start=event.position; drag_cursor=cursor; dragging=false
			last_drag_pos=event.position; last_drag_ms=Time.get_ticks_msec()
		elif touches.size()==2:
			var pts=touches.values()
			pinch_dist=maxf(1.0,pts[0].distance_to(pts[1])); pinch_zoom=world.zoom; dragging=true; pinch_used=true
		get_viewport().set_input_as_handled(); return
	if moved and touches.has(idx):
		touches[idx]=event.position
		if touches.size()>=2 and map_ok:
			var pts=touches.values()
			set_zoom(pinch_zoom*pts[0].distance_to(pts[1])/pinch_dist)
		elif touches.size()==1 and map_ok:
			var d:Vector2=event.position-drag_start
			if not dragging and d.length()>TAP_SLOP: dragging=true
			var now=Time.get_ticks_msec()
			if now>last_drag_ms:
				var inst=(event.position-last_drag_pos)/(float(now-last_drag_ms)/1000.0)
				fling_vel=fling_vel.lerp(inst,.5)
			last_drag_pos=event.position; last_drag_ms=now
			if dragging:
				world.panning=true
				var t=world.screen_to_tile_delta(-d)
				cursor=drag_cursor+t
				world.pan_view(cursor,d+world.project_delta(Vector2(t)))
		get_viewport().set_input_as_handled(); return
	if released:
		var single=touches.size()==1
		touches.erase(idx)
		if single and not dragging: tap_at(event.position)
		elif dragging and touches.is_empty():
			# Finger zuletzt schnell bewegt und nicht angehalten → Schwung
			if fling_vel.length()>500.0 and Time.get_ticks_msec()-last_drag_ms<90 and not pinch_used:
				fling_d=event.position-drag_start
				fling_vel=fling_vel.limit_length(3500.0)
				fling_on=true
			else:
				world.settle_view()
				world_hint()
				if panel.visible and menu==tile_menu_name(): tile_menu()
		if touches.is_empty():
			dragging=false
			pinch_used=false
			if not fling_on: world.panning=false
		get_viewport().set_input_as_handled()

# Große Fingertasten links: Menü, Zoom, Drehen, Figur zentrieren. Kein Fokus (Fernbedienung bleibt unberührt).
func create_touch_bar() -> void:
	touch_bar=VBoxContainer.new()
	touch_bar.add_theme_constant_override("separation",10)
	var host=header.get_parent()
	host.add_child(touch_bar)
	touch_bar.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	touch_bar.offset_left=34; touch_bar.offset_bottom=-92; touch_bar.offset_top=-92-4*74-30
	touch_bar.grow_vertical=Control.GROW_DIRECTION_BEGIN
	for spec in [["☰","Menü am gewählten Feld",func():
			if on_title: return
			if panel.visible and menu=="tile": back_action()
			else: open_menu()],
		["+","Näher heran",func(): set_zoom(world.zoom+.15)],
		["−","Weiter heraus",func(): set_zoom(world.zoom-.15)],
		["⟳","Blickrichtung drehen",func():
			world.rotation_steps=(world.rotation_steps+1)%4; world.recenter(cursor,false)],
		["◎","Zur Figur",func():
			cursor=Vector2i(roundi(world.person_tile.x),roundi(world.person_tile.y)); world.recenter(cursor,true); world_hint()]]:
		var b=Button.new()
		b.text=spec[0]
		b.tooltip_text=spec[1]
		b.focus_mode=Control.FOCUS_NONE
		b.custom_minimum_size=Vector2(66,62)
		button_style(b)
		b.add_theme_font_size_override("font_size",34)
		b.pressed.connect(spec[2])
		touch_bar.add_child(b)
	touch_bar.visible=false

func over_ui(p: Vector2) -> bool:
	for c in [panel,header,touch_bar,hint_panel(),goal_panel]:
		if c!=null and c.is_visible_in_tree() and c.get_global_rect().has_point(p): return true
	return false
func hint_panel() -> Control:
	return hint.get_parent() as Control if hint!=null and hint.get_parent() is PanelContainer else hint

# Kurzes Vibrieren als Bestätigung – nur auf dem Tablet/Handy und wenn eingeschaltet
func buzz(ms: int) -> void:
	if touch_bar==null or not bool(city.w.get("vibrate",true)): return
	if Time.get_ticks_msec()-last_touch_ms>2000: return
	if OS.get_name()=="Android": Input.vibrate_handheld(ms)

func set_zoom(z: float) -> void:
	world.zoom=clampf(z,.6,1.6)
	var was=world.panning
	world.panning=false
	world.recenter(cursor,false)
	world.panning=was

func tile_menu_name() -> String: return "tile"

func tap_at(pos: Vector2) -> void:
	var event={"position":pos}
	if true:
		if cave.visible:
			if menu=="Höhle":
				var q=cave.cell_at(event.position)
				if q==cave_pos: cave_panel(false)
				else: cave_move(q)
			get_viewport().set_input_as_handled()
			return
		if interior.visible:
			interior.move_to(event.position)
			get_viewport().set_input_as_handled()
			return
		var g=world.gift_from_screen(event.position)
		if g!=null:
			cursor=g
			world.recenter(cursor,true)
			world.person_target=world.standing_point(cursor)
			quick_action()
			world_hint()
			return
		var resident=world.resident_from_screen(event.position)
		if resident!="":
			resident_menu(resident)
			get_viewport().set_input_as_handled()
			return
		var hit=world.actor_tile_from_screen(event.position)
		cursor=hit if hit!=null else world.tile_from_screen(event.position)
		world.recenter(cursor,true)
		world.person_target=world.standing_point(cursor)
		open_menu()

func _notification(what: int) -> void:
	if what==NOTIFICATION_WM_GO_BACK_REQUEST and is_node_ready(): back_native()
	if what==NOTIFICATION_APPLICATION_PAUSED or what==NOTIFICATION_WM_CLOSE_REQUEST:
		save()
		if errlog: errlog.flush()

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
	# Physical Android go-back notification and pinned on-screen backup.
	open_menu()
	last_back_ms=-1000
	_notification(NOTIFICATION_WM_GO_BACK_REQUEST)
	assert(world_mode)
	open_menu()
	family_menu()
	assert(menu=="Familie & Beziehung" and back_button.visible)
	back_button.pressed.emit()
	assert(menu=="Dorf & Übersicht" and not world_mode)
	back_button.pressed.emit()
	assert(menu=="tile" and not world_mode)
	back_button.pressed.emit()
	assert(world_mode)
	# Render actual cave and partner/child entries in a fresh game.
	city.new_world("creative",0,2070)
	cursor=Vector2i(2,1)
	assert(city.place("hoehle",cursor).ok)
	assert(city.meet_partner().ok)
	city.w.family.bond=3
	romance_action()
	assert(world.romantic() and city.w.family.due>=0)
	world._process(2.0)
	assert(world.romance_clock>=1.65)
	world._process(5.0)
	assert(not world.romantic())
	for i in range(36): city.tick()
	sync_world(true)
	assert(world.object_entries.any(func(e):return e.kind=="hoehle"))
	assert(world.object_entries.any(func(e):return e.kind=="human_woman_early"))
	assert(world.object_entries.any(func(e):return e.kind=="child_early"))
	var pen=Vector2i(40,40)
	for x in range(38,43):
		for y in range(38,43): assert(city.landscape(Vector2i(x,y),"grass").ok)
	assert(city.pet("hund",pen).ok)
	cursor=pen
	sync_world(true)
	var id="animal:"+city.key(pen)
	assert(world.walk_tracks.has(id))
	var before: Vector2=world.walk_tracks[id].pos
	for i in range(4): city.tick()
	world.refresh()
	world._process(.40)
	assert(world.walk_tracks[id].pos!=before)
	assert(city.build_fence(pen).ok)
	world.refresh()
	assert(city.fence_at(pen))
	world.chatter()
	assert(world.chatter_clock==0.0 and sounds.has("chatter_16"))
	for kind in world.sprite_meta.walk:
		assert(world.sprite_meta.walk[kind][0].rect!=world.sprite_meta.walk[kind][1].rect)
		if world.LEG_SPLIT.has(kind):
			# Vierbeiner: fließende Beinbewegung statt Wechselbilder
			assert(world.frame_index(kind,0.0,true)==-1)
			continue
		assert(world.frame_index(kind,0.0,true)==0)
		assert(world.frame_index(kind,PI/2,true)==(1 if kind in ["vogel","biene","schmetterling","libelle"] else -1))
		assert(world.frame_index(kind,PI,true)==(0 if kind in ["vogel","biene","schmetterling","libelle"] else 1))
		assert(world.frame_index(kind,PI,false)==-1)
		for pose in world.sprite_meta.walk[kind]: assert(pose.pivot>0 and pose.pivot<1)
	for i in range(1,CHATTER_COUNT+1): assert(sounds["chatter_"+str(i)].stream!=null)
	for k in ["wolf","wildschwein","fuchs"]:
		assert(world.textures[k]!=null and world.sprite_meta.walk[k].size()==2)
		assert(world.sprite_meta.static[k].rect.size()==4)
	for k in ["splash","catch","wild","clap"]: assert(sounds[k].stream!=null)
	print("PASS all illustrated movement frames, ground pivots and voice/outdoor sounds.")
	print("PASS animated inhabitants, walk tracks, romantic scene, animal pen, and chatter.")
	print("PASS Android go-back, visible return, family menu, cave and family sprites.")
	print("PASS Godot illustrated isometric scene, production, collection, gather, save, remote menu, streamed map.")
	city.new_world("creative",0,2070)
	cursor=Vector2i.ZERO
	assert(city.place("garten",cursor).ok)
	sync_world(true)
	assert(world.visible_tiles[cursor].build=="garten" and not world.object_entries.any(func(e):return e.kind=="garten"))
	var water=Vector2i(5,0)
	city.w.tiles[city.key(water)]={"terrain":"water"}
	city.w.tiles[city.key(Vector2i(4,0))]={"terrain":"grass"}
	cursor=water
	assert(city.craft_rod().ok and city.cast_fishing(water).ok)
	sync_world(true)
	fishing_menu()
	assert(menu=="Angeln" and world.standing_point(water)!=Vector2(water))
	for step in range(8): city.tick()
	assert(city.reel_fishing().ok)
	assert(city.spawn_wildlife(cursor))
	world.refresh()
	assert(world.walk_tracks.has("wildlife"))
	assert(world.object_entries.any(func(e):return e.get("id","")=="wildlife"))
	assert(city.scare_wildlife(cursor).ok)
	print("PASS garden terrain layer, fishing interface, wildlife drawing entries.")
	# Tablet hit-testing, remote resident menu, real job selection and grave details.
	city.new_world("creative",0,2070)
	cursor=Vector2i.ZERO
	assert(city.place("huette",cursor).ok and city.meet_partner().ok)
	world.reset_living()
	sync_world(true)
	resident_list_menu()
	assert(menu=="Dorfbewohner")
	resident_menu("partner")
	assert(menu=="Bewohner" and field.text=="Nia" and world.highlight_resident=="partner")
	assert(city.resident_job("partner","ernte").ok)
	world.refresh()
	assert(world.walk_tracks.has("partner"))
	var hit:Vector2=world.project(world.person_tile)-Vector2(0,30)*world.zoom+world.position
	assert(world.resident_from_screen(hit)!="")
	assert(city.landscape(Vector2i(4,0),"grass").ok and city.place("friedhof",Vector2i(4,0)).ok)
	city.w.residents.partner.death_day=int(city.w.day)
	assert(city.resident_day())
	update_labels()
	assert(not resident_current() and world.highlight_resident=="")
	cemetery_menu()
	assert(menu=="Gedenkbuch")
	grave_details(int(city.w.graves[0].uid))
	assert(menu=="Grab" and status.text.contains("Altersschwäche"))
	quest_menu()
	assert(menu=="Aufgaben" and actions.get_child_count()==city.data.QUESTS.size())
	quest_detail("q12")
	assert(menu=="Aufgabe" and status.text.contains("Belohnung"))
	print("PASS resident selection, job selection, deceased profile, grave book and quest UI.")
	# Validate every marching-squares mask including connected diagonal channels.
	for rot in range(4):
		world.rotation_steps=rot
		for mask in range(1,16):
			for threshold in [.28,.36,.43,.49,.59]:
				var poly=world.shore_polygon(Vector2i.ZERO,mask,threshold)
				assert(poly.size()>=3 and Geometry2D.triangulate_polygon(poly).size()>0)
	world.rotation_steps=0
	city.new_world("creative",0,2070)
	cursor=Vector2i.ZERO
	assert(city.place("huette",cursor).ok)
	sync_world(true)
	upgrade_menu()
	assert(menu=="Gebäudeausbau" and status.text.contains("Nächste Stufe"))
	assert(city.upgrade_building(cursor).ok)
	world.refresh()
	assert(world.object_entries.any(func(e):return e.tile==cursor and e.kind=="huette_2"))
	upgrade_menu()
	assert(field.text==city.building_name(cursor) and status.text.contains("Stufe 2/3"))
	cursor=Vector2i(3,0)
	assert(city.landscape(cursor,"grass").ok)
	sync_world(true)
	decoration_menu()
	assert(actions.get_child_count()==6)
	assert(city.place("fackel",cursor).ok)
	world.refresh()
	assert(world.object_entries.any(func(e):return e.tile==cursor and e.kind=="fackel"))
	city.w.light_mode="night"
	world._process(1.0)
	assert(world.night_strength>.95 and world.actors.self_modulate!=Color.WHITE)
	assert(world.light_layer!=null and world.glow_tex!=null)
	daylight_menu()
	assert(menu=="Tageslicht" and actions.get_child_count()==3)
	for name_v in world.LANDSCAPE_NAMES:
		assert(world.textures[name_v]!=null and world.sprite_meta.static.has(name_v))
	print("PASS all 15 shoreline cases in four rotations, upgrade/decoration/lighting menus and original artwork.")
	for name_v in world.LIFE_PROPS:
		assert(world.textures[name_v]!=null and world.sprite_meta.static.has(name_v))
	for age in ["early","late"]:
		for action in ["chop","cook","sleep","dance"]:
			for sex in ["m","f"]:
				for frame in range(2):
					var kind="action_%s_%s_%s_%d"%[age,action,sex,frame]
					assert(world.textures[kind]!=null and world.sprite_meta.static.has(kind))
	cursor=Vector2i.ZERO
	enter_interior()
	assert(interior.visible and not world.visible and menu=="Innenraum")
	back_action()
	assert(not interior.visible and world.visible and menu=="tile")
	relationship_list(int(city.w.residents.founder.uid))
	assert(menu=="Beziehungen")
	chronicle_menu()
	assert(menu=="Dorfchronik" and actions.get_child_count()>0)
	event_menu()
	assert(menu=="Dorfereignisse")
	print("PASS interior entry/exit, new actor frames, relationships, chronicle and events menus.")
	for name_v in world.LARGE_NAMES+world.NIGHT_NAMES:
		assert(world.textures[name_v]!=null and world.sprite_meta.static.has(name_v))
	city.new_world("creative",1,2070)
	cursor=Vector2i(30,30)
	for y in range(2):
		for x in range(2): assert(city.landscape(cursor+Vector2i(x,y),"grass").ok)
	assert(city.place("langhaus",cursor).ok)
	sync_world(true)
	open_menu()
	assert(selected_site and status.text.contains("Noch"))
	construction_menu()
	assert(menu=="Baustellen" and actions.get_child_count()>=2)
	weapon_menu()
	assert(menu=="Jagdwaffen" and actions.get_child_count()==2)
	food_menu()
	assert(menu=="Nahrung & Jagd")
	for t in range(25): city.tick()
	world.refresh()
	assert(world.object_entries.any(func(e):return e.kind=="langhaus"))
	print("PASS multi-tile construction UI, food and weapon menus and new original wildlife and building sprites.")
	get_tree().quit()

func farming_menu() -> void:
	submenu("Landwirtschaft")
	status.text="%d Äcker und Gewächshäuser · %d Ernten\n%s · Felder brauchen Wasser, Saatgut und fruchtbaren Boden."%[city.w.fields.size(),int(city.w.field_harvests),city.season_name()]
	for k in city.w.fields:
		var p=city.pos(k)
		add_button(city.building_name(p)+" · "+k,func():cursor=p;sync_world(true);field_menu())
	add_button("Saatgut tauschen",seed_menu)
	add_button("Wintervorräte",preserve_menu)
	add_button("Technologiebaum",tech_menu)
	add_button("Bauen: freie Wiese auswählen",func():open_world())
	focus_first()

func field_menu() -> void:
	cursor=city.plot_anchor(cursor)
	if city.field_at(cursor).is_empty(): farming_menu();return
	submenu("Ackerpflege")
	field.text=city.building_name(cursor)
	status.text=city.farm_status(cursor)
	var f=city.field_at(cursor)
	if f.crop=="": add_button("Aussäen",sow_menu)
	else: add_button("Ernten",func():var r=city.field_harvest(cursor);act(r);field_menu())
	add_button("Bewässern · 1 Wasser",func():act(city.field_water(cursor)))
	add_button("Düngen · 1 Kompost",func():act(city.field_compost(cursor)))
	add_button("Saatgut tauschen",seed_menu)
	add_button("Gebäude ausbauen",upgrade_menu)
	add_button("Alle Felder",farming_menu)
	focus_first()

func season_text(c:String) -> String:
	var names=["Frühling","Sommer","Herbst","Winter"]
	var allowed=PackedStringArray()
	for i in city.data.CROPS[c].seasons: allowed.append(names[int(i)])
	return ", ".join(allowed)

func sow_menu() -> void:
	submenu("Aussäen")
	status.text=city.season_name()+" · 1 Saatgut je Aussaat; bei der Ernte gibt es 2 zurück."
	for c in city.data.CROPS:
		if not city.crop_available(c): continue
		var d:Dictionary=city.data.CROPS[c]
		add_button(str(d.name)+" · "+city.draw_seed_stock(c)+(" · Saisonruhe" if not city.crop_season(cursor,c) else ""),func():
			var r=city.sow_field(cursor,c)
			act(r)
			if r.ok: field_menu()
			hint.text=r.message)
	add_button("Saatgut tauschen",seed_menu)
	focus_first()

func seed_menu() -> void:
	submenu("Saatgut")
	status.text="Tausche 2 Früchte gegen 3 Portionen Saatgut. Neue Sorten durch Epochen und Ackerbau-Forschung."
	for c in city.data.CROPS:
		var d:Dictionary=city.data.CROPS[c]
		if city.crop_available(c):
			add_button(str(d.name)+" · "+city.draw_seed_stock(c),func():var r=city.seed_trade(c);act(r);seed_menu();hint.text=r.message)
		else:
			add_button("Gesperrt: "+str(d.name),func():hint.text="Ab "+str(city.data.ERAS[int(d.era)])+" · Ackerbau Stufe "+str(int(d.tech))+".")
	if not city.field_at(cursor).is_empty(): add_button("Zum Acker",field_menu)
	add_button("Landwirtschaft",farming_menu)
	focus_first()

func preserve_menu() -> void:
	submenu("Wintervorräte")
	status.text="Haltbare Vorräte: %d · Verderbliche Vorräte werden zuerst verbraucht (außer im Winter). Trocknen erforschen."%int(city.w.res["Wintervorräte"])
	for k in ["Früchte","Gemüse","Getreide","Hülsenfrüchte"]:
		add_button("4 "+k+" trocknen",func():act(city.preserve_food(k)))
	add_button("Landwirtschaft",farming_menu)
	focus_first()

func tech_menu() -> void:
	submenu("Technologiebaum")
	status.text="Erkenntnisse: "+("∞" if city.creative() else str(int(city.w.insight)))+" · %d von 63 erforscht. Sammeln, Ernten, Aufgaben und Beobachten bringen Erkenntnisse."%city.w.tech.size()
	add_button("Natur beobachten (+2 Erkenntnisse)",func():var r=city.observe_research();act(r);tech_menu();hint.text=r.message)
	for branch in city.data.TECH_BRANCHES:
		add_button(str(city.data.TECH_BRANCHES[branch].name)+" · %d/9"%city.tech_level(branch),func():tech_branch_menu(branch))
	add_button("Welt & Fortschritt",progress_menu)
	focus_first()

func tech_branch_menu(branch:String) -> void:
	submenu("Technologiezweig")
	field.text=str(city.data.TECH_BRANCHES[branch].name)
	status.text="Erkenntnisse: "+("∞" if city.creative() else str(int(city.w.insight)))+"\n"+str(city.data.TECH_BRANCHES[branch].nodes[0].desc)
	for i in range(9):
		var d:Dictionary=city.data.TECH_BRANCHES[branch].nodes[i]
		var known=city.w.tech.has(branch+"_"+str(i))
		var locked=int(city.w.era)<int(d.era) or i>city.tech_level(branch)
		add_button(("✓ " if known else "Gesperrt: " if locked else "")+str(d.name)+" · "+str(int(d.cost)),func():tech_detail(branch,i))
	add_button("Alle Forschungszweige",tech_menu)
	focus_first()

func tech_detail(branch:String,i:int) -> void:
	submenu("Technologie")
	var d:Dictionary=city.data.TECH_BRANCHES[branch].nodes[i]
	field.text=str(d.name)
	status.text=str(city.data.ERAS[int(d.era)])+" · Kosten: "+str(int(d.cost))+" Erkenntnisse\n"+str(d.desc)
	if city.w.tech.has(branch+"_"+str(i)): status.text+="\nErforscht."
	else:
		if i>city.tech_level(branch): status.text+="\nVorherige Stufe benötigt."
		add_button("Erforschen",func():var r=city.tech_research(branch,i);act(r);tech_detail(branch,i);hint.text=r.message)
	add_button("Zurück zum Zweig",func():tech_branch_menu(branch))
	focus_first()

func mining_menu() -> void:
	submenu("Bergbau & Höhlen")
	status.text="Abgebaute Einheiten: %d · %d entdeckte Höhlen\nNatürliche Höhlen findest du zwischen Felsen."%[int(city.w.mine_count),city.w.caves.size()]
	if city.cave_valid(cursor): add_button("Ausgewählte Höhle erkunden",enter_cave)
	# Known caves plus one reliably nearby unexplored entrance.
	var choices={}
	for k in city.w.caves:
		if city.cave_valid(city.pos(k)): choices[k]=true
	for radius in range(1,10):
		if choices.size()>=6: break
		for y in range(-radius,radius+1):
			if choices.size()>=6: break
			for x in range(-radius,radius+1):
				if maxi(absi(x),absi(y))!=radius: continue
				var p=cursor+Vector2i(x,y)
				if city.cave_valid(p): choices[city.key(p)]=true
				if choices.size()>=6: break
	for k in choices:
		var p=city.pos(k)
		add_button(("Bergwerk" if city.building(p)=="bergwerk" else "Höhle")+" · "+k,func():cursor=p;sync_world(true);enter_cave())
	add_button("Bergbauwerkzeuge & Fackel",mining_tools_menu)
	add_button("Geologie erforschen",func():tech_branch_menu("bergbau"))
	add_button("Rohstoffe & Vorräte",inventory_menu)
	focus_first()

func mining_tools_menu() -> void:
	submenu("Bergbauwerkzeuge")
	status.text="Ausgerüstet: "+city.mine_tool_name()+"\nFackel: "+("vorhanden" if city.w.cave_lamp else "fehlt")
	add_button("Höhlenfackel · 2 Holz",func():var r=city.craft_cave_lamp();act(r);mining_tools_menu();hint.text=r.message)
	for i in range(city.data.MINING_TOOLS.size()):
		var d:Dictionary=city.data.MINING_TOOLS[i]
		if int(d.era)>int(city.w.era): continue
		add_button(str(d.name)+(" · ausrüsten" if i in city.w.mine_tools else " · "+city.cost_text(d.cost)),func():var r=city.craft_mine_tool(i);act(r);mining_tools_menu();hint.text=r.message)
	add_button("Bergbau & Höhlen",mining_menu)
	focus_first()

func mining_recipe_menu() -> void:
	submenu("Erzverarbeitung")
	var t=city.tile(cursor)
	if not t.has("facility") or not city.data.MINING_RECIPES.has(t.build): open_menu();return
	var d=city.facility_spec(t)
	status.text=str(d.name)+"\n"+city.cost_text(d.input)+" → %d %s\nLager: %d · "%[int(d.amount),str(d.output),int(t.facility.stock)]+("beendet letzte Charge" if t.facility.get("stop_after",false) else "in Betrieb" if t.facility.active else "pausiert")
	var rs:Array=city.data.MINING_RECIPES[t.build]
	for i in range(rs.size()):
		if int(rs[i].era)>int(city.w.era): continue
		add_button(("✓ " if i==int(t.facility.get("recipe",0)) else "")+str(rs[i].name),func():var r=city.select_mining_recipe(cursor,i);act(r);mining_recipe_menu();hint.text=r.message)
	add_button("Produktion ein / aus",func():var r=city.facility_toggle(cursor);act(r);mining_recipe_menu();hint.text=r.message)
	add_button("Lager abholen",func():var r=city.collect(cursor);act(r);mining_recipe_menu();hint.text=r.message)
	add_button("Zum Gebäude",open_menu)
	focus_first()

func enter_cave() -> void:
	var p=city.plot_anchor(cursor)
	var r=city.cave_open(p)
	act(r)
	if not r.ok: return
	cave_origin=p
	cave_depth=1
	cave_pos=city.CAVE_ENTRY
	submenu("Höhle")
	interior.hide()
	world.hide()
	cave.enter(cave_pos)
	cave_panel(true)

func cave_status() -> String:
	var cells=city.cave_map(cave_origin,cave_depth)
	var cell:Dictionary=cells.get(city.key(cave_pos),{})
	var s=city.cave_name(cell)
	if city.data.DEPOSITS.has(str(cell.get("type",""))):
		s+=" · verbleibend %d"%int(cell.get("left",0))
		if not city.deposit_available(cell) and int(cell.get("left",0))>0:
			var d:Dictionary=city.data.DEPOSITS[cell.type]
			s+="\n"+("Erst ab "+str(city.data.ERAS[int(d.era)]) if int(city.w.era)<int(d.era) else "Besseres Werkzeug nötig")
	return s+"\n"+city.mine_tool_name()+" · "+("Fackel" if city.w.cave_lamp else "Dämmerlicht")

func cave_panel(walking:bool) -> void:
	submenu("Höhle")
	world.hide();interior.hide();cave.show()
	cave_walk_mode=walking
	field.text="Höhle · Ebene "+str(cave_depth)+"/3"
	status.text=cave_status()
	var cells=city.cave_map(cave_origin,cave_depth)
	var cell:Dictionary=cells.get(city.key(cave_pos),{})
	var k:String=cell.get("type","empty")
	if city.data.DEPOSITS.has(k):
		add_button("Abbauen / sammeln",func():var r=city.cave_extract(cave_origin,cave_depth,cave_pos);act(r);cave_panel(false);hint.text=r.message)
	if k in ["bat","pool","stalagmite"]:
		add_button("Beobachten / Wasser schöpfen" if k=="pool" else "Beobachten",func():var r=city.cave_observe(cave_origin,cave_depth,cave_pos);act(r);cave_panel(false);hint.text=r.message)
	if k=="stairs":
		add_button("Tiefer hinabsteigen",func():
			var r=city.cave_descend(cave_origin,cave_depth,cave_pos)
			act(r)
			if r.ok: cave_depth+=1;cave_pos=city.CAVE_ENTRY;cave.enter(cave_pos);cave_panel(true)
			hint.text=r.message)
	if k=="entry":
		add_button("Zur höheren Ebene" if cave_depth>1 else "Höhle verlassen",func():
			if cave_depth==1: leave_cave()
			else:
				cave_depth-=1;cave_pos=city.CAVE_STAIRS
				city.cave_reveal(cave_origin,cave_depth,cave_pos)
				cave.enter(cave_pos);cave_panel(true))
	add_button("Werkzeuge & Fackel",cave_tools_menu)
	add_button("Weiter erkunden",func():cave_panel(true))
	add_button("Zurück ins Dorf",leave_cave)
	update_back()
	if walking:
		for b in actions.get_children(): b.release_focus()
		back_button.release_focus()
		hint.text="Steuerkreuz: gehen · OK: Aktionen · Tablet: Nachbarfeld antippen · Zurück: Dorf"
	else:
		focus_first()
		hint.text="Wähle eine Aktion · Zurück: weiter erkunden"
	cave.queue_redraw()

func cave_move(q:Vector2i) -> void:
	if absi(q.x-cave_pos.x)+absi(q.y-cave_pos.y)!=1: return
	if not city.cave_can_walk(cave_origin,cave_depth,q):
		hint.text="Hier ist eine Felswand."
		return
	cave_pos=q
	city.cave_reveal(cave_origin,cave_depth,q)
	cave.walk_to(q)
	cave_panel(true)

func cave_tools_menu() -> void:
	submenu("Höhlenwerkzeug")
	world.hide();cave.show();cave_walk_mode=false
	status.text=city.mine_tool_name()+"\n"+("Fackel vorhanden" if city.w.cave_lamp else "Fackel fehlt")
	add_button("Höhlenfackel · 2 Holz",func():var r=city.craft_cave_lamp();act(r);cave_tools_menu();hint.text=r.message)
	for i in range(city.data.MINING_TOOLS.size()):
		var d:Dictionary=city.data.MINING_TOOLS[i]
		if int(d.era)>int(city.w.era): continue
		add_button(str(d.name)+(" · ausrüsten" if i in city.w.mine_tools else " · "+city.cost_text(d.cost)),func():var r=city.craft_mine_tool(i);act(r);cave_tools_menu();hint.text=r.message)
	add_button("Weiter erkunden",func():cave_panel(true))
	focus_first()

func leave_cave() -> void:
	cave.hide()
	cursor=cave_origin
	sync_world(true)
	save()
	open_menu()

func mine_preference_menu() -> void:
	submenu("Förderziel")
	var t=city.tile(cursor)
	if city.building(cursor)!="bergwerk": open_menu();return
	var pref:String=t.get("mine_preference","any")
	status.text="Förderziel: "+("Alles Erreichbare" if pref=="any" else str(city.data.DEPOSITS[pref].name))+"\nBergarbeiter fördern nur erreichbare Vorkommen."
	add_button("Alle verfügbaren Rohstoffe",func():t.mine_preference="any";save();mine_preference_menu())
	for k in city.data.DEPOSITS:
		var d:Dictionary=city.data.DEPOSITS[k]
		if k in ["fungus","relic"] or int(d.era)>int(city.w.era): continue
		add_button(str(d.name),func():t.mine_preference=k;save();mine_preference_menu())
	add_button("Zum Bergwerk",open_menu)
	focus_first()
