extends Control

const INK = Color("#101a26")
const PAPER = Color("#f5e6c9")
const MUTED = Color("#d4c4a7")
const GOLD = Color("#f0c879")
const LINE = Color("#876f4b")
const ART = "res://art/"
var model = EscapeModel.new()
var screen: Control
var footer: Label
var toast: Label
var clock_label: Label
var actions: Array[Button] = []
var room_buttons: Array[Button] = []
var screen_kind = "title"
# Amazon-Ausgabe: Vollversion per In-App-Kauf (de.midnox.shop.GodotShop, nur im Amazon-APK enthalten)
var shop = null
var shop_poll := 0.0
var shop_return := ""
var modal_kind = ""
var restart_origin = "title"
var has_save = false
var feedback_text = ""
var feedback_color = GOLD
var chest_sequence: Array = []
var dials: Array = [0,0,0]
var code = ""
var selection_label: Label
var dial_buttons: Array[Button] = []
var elapsed_fraction = 0.0
var save_ticks = 0
var fx: AudioStreamPlayer
var ambience: AudioStreamPlayer
var story_audio:AudioStreamPlayer
var story_audio_cache:Dictionary={}
var story_origin:="title"
var story_audio_chapter:=0
const STORY_AMBIENCE=preload("res://story_ambience.gd")
var navigation: AudioStreamPlayer
var screen_ready := false
var target_marker: Panel
var target_description: Label
var target_tag: Label
var zoom_point:=Vector2(-1,-1)
var zoom_return:=false
var zoom_bg:TextureRect
var use_item_id:=""
var hint_spot:=""
var seen_done:={}
var seen_room:=""
var room_picture:TextureRect
const ZOOM:=2.2
var audio_status: Label
const SOUNDS = {
	"click": preload("res://audio/click.wav"),
	"find": preload("res://audio/find.wav"),
	"unlock": preload("res://audio/unlock.wav"),
	"fail": preload("res://audio/fail.wav"),
	"hint": preload("res://audio/hint.wav"),
	"win": preload("res://audio/win.wav"),
	"test": preload("res://audio/test.wav"),
	"slide": preload("res://audio/slide.wav"),
	"gear": preload("res://audio/gear.wav"),
	"assemble": preload("res://audio/assemble.wav")
}
const ROOM_RECT = Rect2(70,174,1116,628)
const VERSION = "0.14.2"
var chapter_origin := "title"
var mode_room_id:=""
var mode_origin:="chapters"
var profile_origin:="title"
var profile_tab:="stats"
var profile_page:=0
const PROFILE_TABS=["stats","awards","records"]
const PROFILE_NAMES=["Statistik","Erfolge","Bestzeiten"]
var challenge_answer: Variant
var challenge_buttons: Array[Button] = []
var challenge_data: Dictionary = {}
var challenge_notice: Label
var journal_origin := "room"
var journal_index := 0
var journal_saved_answer: Variant
var journal_saved_feedback := ""
var journal_text: Label
var journal_title: Label
var chapter_page := 0
var inventory_title:Label
var inventory_description:Label
var inventory_art:TextureRect
var reveal_art:TextureRect
var inventory_index:=0
var item_buttons:Array[Button]=[]
var gear_views:Array[Control]=[]
var reveal_cover:TextureRect
var reveal_description:Label
var reveal_take:Button
var reveal_open:Button
const ADVENTURE_VIEW=preload("res://adventure_view.gd")
const ADVENTURE_RULES=preload("res://adventure_rules.gd")
var adventure_history:Array=[]
const MOVEMENT_VIEW=preload("res://movement_view.gd")
const MOVEMENT_RULES=preload("res://movement_rules.gd")
const BOARD_VIEW=preload("res://puzzle_board.gd")
const PUZZLE_RULES=preload("res://puzzle_rules.gd")
var puzzle_board:Control
var board_status:Label
var tone_player:AudioStreamPlayer
var tone_streams:Array[AudioStreamWAV]=[]
var signal_epoch:=0
var audition_only:=false
var audition_button:Button
const GEAR_VIEW=preload("res://mechanism_view.gd")
const DIRECTION_NAMES=["Norden","Osten","Süden","Westen"]
const CHAPTERS_PER_PAGE := 7

func _ready() -> void:
	# midnox.de-Intro beim Start (nicht in automatischen Tests ohne Bildschirm)
	if DisplayServer.get_name()!="headless": add_child(preload("res://midnox_intro.gd").new())
	tone_player=AudioStreamPlayer.new()
	add_child(tone_player)
	tone_player.volume_db=-5
	for freq in [330.0,440.0,587.33,783.99]:tone_streams.append(make_tone(freq))
	fx=AudioStreamPlayer.new()
	add_child(fx)
	fx.volume_db=-1.0
	navigation=AudioStreamPlayer.new()
	add_child(navigation)
	navigation.stream=preload("res://audio/nav.wav")
	navigation.volume_db=-10.0
	ambience=AudioStreamPlayer.new()
	add_child(ambience)
	var a=preload("res://audio/music.ogg") as AudioStreamOggVorbis
	a.loop=true
	ambience.stream=a
	ambience.volume_db=-5.0
	story_audio=AudioStreamPlayer.new()
	add_child(story_audio)
	story_audio.volume_db=-13
	has_save=model.load_game()
	start_shop()
	update_audio()
	show_title()

func update_audio() -> void:
	if model.music_enabled:
		if not ambience.playing:ambience.play()
	else:ambience.stop()
	if not model.effects_enabled:
		fx.stop()
		navigation.stop()
	update_story_audio()

func update_story_audio() -> void:
	if not is_instance_valid(story_audio):return
	var chapter=int(model.room.get("story",0))
	if not model.effects_enabled or chapter==0 or not screen_kind in ["room","modal","journal","inventory"]:
		story_audio.stop()
		story_audio_chapter=0
		return
	if story_audio_chapter==chapter and story_audio.playing:return
	if not story_audio_cache.has(chapter):story_audio_cache[chapter]=STORY_AMBIENCE.make(chapter)
	story_audio.stream=story_audio_cache[chapter]
	story_audio_chapter=chapter
	story_audio.play()

func sound(which:String="click",force:bool=false) -> void:
	if not model.effects_enabled and not force:return
	fx.stream=SOUNDS.get(which,SOUNDS.click)
	fx.play()

func toggle_audio(which:String) -> void:
	if which=="music":model.music_enabled=not model.music_enabled
	else:model.effects_enabled=not model.effects_enabled
	update_audio()
	store_game()
	show_modal("menu")
	initial_focus(actions[2 if which=="music" else 3])

func test_audio() -> void:
	sound("test",true)
	if is_instance_valid(audio_status):
		audio_status.text="Tontest: Drei helle Töne."

func initial_focus(b:Button) -> void:
	b.grab_focus()
	screen_ready=true

func _process(delta:float) -> void:
	if shop!=null:poll_shop(delta)
	if screen_kind not in ["room","modal","journal","inventory"] or model.w.door or model.failed():return
	if screen_kind=="modal" and modal_kind in ["menu","restart"]:return
	elapsed_fraction+=delta
	if elapsed_fraction>=1:
		var s=int(elapsed_fraction)
		elapsed_fraction-=s
		model.tick(s)
		save_ticks+=s
		if is_instance_valid(clock_label):clock_label.text=room_clock_text()
		if save_ticks>=15:
			save_ticks=0
			store_game()

func _notification(what:int) -> void:
	if what==NOTIFICATION_WM_GO_BACK_REQUEST:
		back()
	if what==NOTIFICATION_APPLICATION_PAUSED or what==NOTIFICATION_WM_CLOSE_REQUEST:
		if screen_kind!="title":store_game()

func _input(event:InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode==KEY_ESCAPE or event.keycode==KEY_BACK:
			get_viewport().set_input_as_handled()
			back()
		elif event.keycode==KEY_MENU or event.keycode==KEY_M:
			get_viewport().set_input_as_handled()
			if screen_kind=="room":show_modal("menu")
			elif screen_kind=="modal" and modal_kind=="menu":show_room()
	if event is InputEventJoypadButton and event.pressed:
		if event.button_index==JOY_BUTTON_B:
			get_viewport().set_input_as_handled()
			back()
		elif event.button_index==JOY_BUTTON_START and screen_kind=="room":
			get_viewport().set_input_as_handled()
			show_modal("menu")

func back() -> void:
	sound()
	match screen_kind:
		"modal":
			if modal_kind=="restart":cancel_restart()
			else:show_room()
		"chapters":
			return_from_chapters()
		"story":
			return_from_story()
		"story_restart":
			show_story(story_origin)
		"buy":
			leave_buy()
		"mode":
			cancel_mode()
		"profile":
			return_from_profile()
		"failed":
			store_game()
			show_title()
		"journal":
			return_from_journal()
		"inventory":
			show_room()
		"room","win":
			if screen_kind=="room" and not use_item_id.is_empty():
				use_item_id=""
				feedback_text="Benutzen abgebrochen."
				feedback_color=MUTED
				show_room()
				return
			store_game()
			show_title()
		"title":get_tree().quit()

func store_game() -> void:
	var err=model.save_game()
	if err!=OK:
		feedback_text="Spielstand konnte nicht gespeichert werden."
		feedback_color=Color("#f2a98a")
	else:has_save=true

func box_style(fill:Color,border:Color=LINE,width:int=2,radius:int=16) -> StyleBoxFlat:
	var s=StyleBoxFlat.new()
	s.bg_color=fill
	s.border_color=border
	s.set_border_width_all(width)
	s.set_corner_radius_all(radius)
	s.content_margin_left=14
	s.content_margin_right=14
	s.content_margin_top=6
	s.content_margin_bottom=6
	return s

func place(c:Control,x:float,y:float,w:float,h:float) -> Control:
	screen.add_child(c)
	c.position=Vector2(x,y)
	c.size=Vector2(w,h)
	c.set_meta("layout_rect",Rect2(x,y,w,h))
	return c

func panel(x:float,y:float,w:float,h:float,fill:Color=INK,border:Color=LINE,radius:int=16) -> Panel:
	var p=Panel.new()
	p.add_theme_stylebox_override("panel",box_style(fill,border,2,radius))
	p.mouse_filter=Control.MOUSE_FILTER_IGNORE
	p.z_index=0
	place(p,x,y,w,h)
	return p

func shade(color:Color) -> void:
	var p=ColorRect.new()
	p.color=color
	p.z_index=-5
	p.mouse_filter=Control.MOUSE_FILTER_IGNORE
	place(p,0,0,1920,1080)

func label(t:String,x:float,y:float,w:float,h:float,font:int=32,color:Color=PAPER,center:bool=false) -> Label:
	var l=Label.new()
	l.text=t
	l.add_theme_font_size_override("font_size",font)
	l.add_theme_color_override("font_color",color)
	l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	l.clip_text=true
	l.z_index=3
	l.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
	if center:l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	place(l,x,y,w,h)
	return l

func prop(id:String,x:float,y:float,w:float,h:float) -> TextureRect:
	var p=TextureRect.new()
	var path=ART+id+(".png" if id=="midnox_logo" else ".webp")
	if not ResourceLoader.exists(path):path=ART+"room.webp"
	p.texture=load(path)
	p.z_index=1
	p.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	p.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	p.mouse_filter=Control.MOUSE_FILTER_IGNORE
	place(p,x,y,w,h)
	return p

func button(t:String,x:float,y:float,w:float,h:float,cb:Callable,action:String="",icon_id:String="",font:int=34) -> Button:
	var b=Button.new()
	b.text=t
	b.z_index=4
	b.clip_text=true
	b.add_theme_font_size_override("font_size",font)
	b.add_theme_color_override("font_color",PAPER)
	b.add_theme_color_override("font_focus_color",Color("#fff5da"))
	b.add_theme_color_override("font_hover_color",Color("#fff5da"))
	b.add_theme_stylebox_override("normal",box_style(Color("#182637"),Color("#756344"),2,14))
	b.add_theme_stylebox_override("hover",box_style(Color("#344354"),GOLD,3,14))
	b.add_theme_stylebox_override("pressed",box_style(Color("#72542f"),GOLD,3,14))
	b.add_theme_stylebox_override("focus",box_style(Color(0,0,0,0),GOLD,5,14))
	b.add_theme_stylebox_override("disabled",box_style(Color("#16202a"),Color("#434444"),1,14))
	b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
	if not icon_id.is_empty():
		b.icon=load(ART+icon_id+".webp")
		b.expand_icon=true
		b.add_theme_constant_override("icon_max_width",56)
	place(b,x,y,w,h)
	b.pressed.connect(func():sound();cb.call())
	b.focus_entered.connect(func():
		set_footer(action if not action.is_empty() else t)
		if screen_ready and model.effects_enabled:navigation.play()
	)
	actions.append(b)
	return b

func set_footer(action:String) -> void:
	if is_instance_valid(footer):
		if screen_kind=="room" and not use_item_id.is_empty() and action not in ["Inventar","Hinweis","Notizen","Menü"]:
			footer.text="OK: hier benutzen   ·   Zurück: abbrechen"
		elif screen_kind=="room":
			footer.text="OK: "+action+"   ·   Zurück   ·   Menü: Optionen"
		else:
			footer.text="Steuerkreuz: wählen   ·   OK: "+action+"   ·   Zurück"

func link(a:Button,dir:String,b:Button) -> void:
	a.set("focus_neighbor_"+dir,a.get_path_to(b))

func row_focus(row:Array) -> void:
	if row.is_empty():return
	for i in range(row.size()):
		link(row[i],"left",row[posmod(i-1,row.size())])
		link(row[i],"right",row[(i+1)%row.size()])

func rows_focus(rows:Array) -> void:
	for i in range(rows.size()):
		var row=rows[i]
		row_focus(row)
		for j in range(row.size()):
			if i>0:link(row[j],"top",rows[i-1][mini(j,rows[i-1].size()-1)])
			if i<rows.size()-1:link(row[j],"bottom",rows[i+1][mini(j,rows[i+1].size()-1)])

func start_screen(kind:String) -> void:
	stop_signal()
	puzzle_board=null
	board_status=null
	var previous=screen_kind
	if is_instance_valid(screen):
		remove_child(screen)
		screen.queue_free()
	var zoomed=kind in ["modal","inventory"] and zoom_point.x>=0 and modal_kind not in ["menu","restart","hint","hint_blocked"]
	if not zoomed and is_instance_valid(zoom_bg):
		zoom_bg.queue_free()
		zoom_bg=null
	screen_kind=kind
	update_story_audio()
	screen_ready=false
	audio_status=null
	target_marker=null
	target_tag=null
	target_description=null
	screen=Control.new()
	add_child(screen)
	screen.size=Vector2(1920,1080)
	actions.clear()
	room_buttons.clear()
	footer=null
	toast=null
	clock_label=null
	if kind=="room":
		shade(Color("#0c141e"))
	elif zoomed:
		# Kamerafahrt: das Raumbild zoomt auf den gewählten Gegenstand, das Fenster wächst aus dem Ring heraus.
		if not is_instance_valid(zoom_bg):
			zoom_bg=TextureRect.new()
			var path=ART+model.current_art()+".webp"
			if not ResourceLoader.exists(path):path=ART+"room.webp"
			zoom_bg.texture=load(path)
			zoom_bg.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
			zoom_bg.stretch_mode=TextureRect.STRETCH_SCALE
			zoom_bg.mouse_filter=Control.MOUSE_FILTER_IGNORE
			zoom_bg.size=Vector2(1920,1080)
			zoom_bg.pivot_offset=zoom_point
			zoom_bg.z_index=-20
			add_child(zoom_bg)
			move_child(zoom_bg,0)
		if previous=="room":
			zoom_bg.scale=Vector2.ONE
			var t=zoom_bg.create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
			t.tween_property(zoom_bg,"scale",Vector2(ZOOM,ZOOM),0.45)
			screen.pivot_offset=zoom_point
			screen.scale=Vector2(0.25,0.25)
			screen.modulate.a=0.0
			var u=screen.create_tween().set_parallel(true).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
			u.tween_property(screen,"scale",Vector2.ONE,0.38)
			u.tween_property(screen,"modulate:a",1.0,0.3)
		else:zoom_bg.scale=Vector2(ZOOM,ZOOM)
	else:
		var bg=prop(str(model.room.get("art","room")),0,0,1920,1080)
		bg.z_index=-10
		bg.set_meta("decorative_background",true)
		bg.stretch_mode=TextureRect.STRETCH_SCALE

func bottom_bar() -> void:
	panel(48,986,1824,74,Color("#0f1824"),Color("#66543e"),12)
	footer=label("Steuerkreuz: wählen   ·   OK: bestätigen   ·   Zurück",72,996,1776,54,32,MUTED)

func start_shop() -> void:
	if model.edition=="midnox" or OS.get_name()!="Android":return
	var cls=JavaClassWrapper.wrap("de.midnox.shop.GodotShop")
	var runtime=Engine.get_singleton("AndroidRuntime") if Engine.has_singleton("AndroidRuntime") else null
	if cls==null or runtime==null:return
	shop=cls
	shop.start(runtime.getActivity())
	model.entitled=bool(shop.isPro())

func poll_shop(delta:float) -> void:
	shop_poll+=delta
	if shop_poll<1.0:return
	shop_poll=0.0
	var pro=bool(shop.isPro())
	if pro==model.entitled:return
	model.entitled=pro
	if not pro:return
	feedback_text="Vollversion freigeschaltet – viel Spaß mit allen Kapiteln!"
	feedback_color=GOLD
	sound("win")
	match screen_kind:
		"buy":leave_buy()
		"chapters":show_chapters(chapter_origin,chapter_page)
		"story":show_story(story_origin)

func shop_price() -> String:
	if shop==null:return "2,99 €"
	var p=str(shop.price())
	return p if not p.is_empty() else "2,99 €"

func show_buy(origin:String) -> void:
	shop_return=origin
	start_screen("buy")
	shade(Color(0.02,0.03,0.06,.88))
	panel(208,150,1504,780,INK,GOLD,24)
	label("Vollversion freischalten",260,196,1400,104,60,GOLD,true)
	label("Die sieben Einstiegsräume sind gratis. Mit der Vollversion spielst du alle "+str(model.catalog.rooms.size())+" Kapitel: Experten-, Meister- und Mechanikräume, die mehrteiligen Abenteuer, die zwei Bonuskapitel und die Kampagne „Das verlorene Vermächtnis“.",260,318,1400,230,40,PAPER,true)
	label("Einmal kaufen · keine Werbung · kein Abo · Spielstände bleiben erhalten",260,560,1400,60,33,MUTED,true)
	var buy=button("Für "+shop_price()+" freischalten",260,680,880,116,start_purchase,"Vollversion kaufen","",44)
	var back_button=button("Zurück",1160,680,500,116,leave_buy,"Zurück","",43)
	bottom_bar()
	row_focus([buy,back_button])
	initial_focus(buy)

func start_purchase() -> void:
	if shop!=null:shop.buy()

func leave_buy() -> void:
	if shop!=null:shop.refresh()
	if shop_return=="story":show_story(story_origin)
	else:show_chapters(chapter_origin,chapter_page)

func show_title() -> void:
	start_screen("title")
	shade(Color(0.02,0.03,0.06,0.42))
	panel(48,34,1070,938,Color("#101a26"),LINE,24)
	prop("midnox_logo",92,56,790,174)
	label("ESCAPE",92,232,980,108,77,GOLD)
	label(str(model.catalog.rooms.size())+" geheimnisvolle Räume",92,342,980,72,43)
	label("Löse Rätsel, öffne den Ausgang.",92,418,980,80,35)
	var story=button("Kampagne · Das Vermächtnis",92,513,980,87,func():show_story("title"),"Kampagne öffnen","",38)
	var first:Button
	var rows:Array=[[story]]
	if has_save and not model.w.door and model.has_run(str(model.room.id)) and not model.failed():
		first=button("Weiterspielen",92,626,980,82,func():feedback_text="";show_room(),"Spielstand laden","",40)
		rows.append([first])
		rows.append([button("Raumauswahl",92,720,980,74,func():show_chapters("title"),"Raum auswählen")])
	else:
		first=button("Raum auswählen",92,626,980,90,func():show_chapters("title"),"Raum auswählen","",42)
		rows.append([first])
	var test=button("Tontest",92,812,300,72,test_audio,"Tontest abspielen")
	audio_status=label("Musik: "+("An" if model.music_enabled else "Aus")+"   ·   Effekte: "+("An" if model.effects_enabled else "Aus"),414,812,658,72,32)
	rows.append([test])
	label("Beta "+VERSION+"  ·  Fire TV & Tablet",92,898,980,58,30,MUTED)
	panel(1142,34,730,938,Color("#101a26"),LINE,24)
	label("Dein Fortschritt",1182,76,650,82,46,GOLD)
	label(str(model.completion_count())+" / "+str(model.catalog.rooms.size()),1182,186,650,106,74,GOLD)
	label("Räume gelöst",1182,294,650,56,36,MUTED)
	label(str(model.earned_count())+" / "+str(model.achievements().size()),1182,382,650,98,64,GOLD)
	label("Erfolge freigeschaltet",1182,482,650,64,34,MUTED)
	var stats=button("Statistik",1182,626,650,82,func():show_profile("stats","title",0),"Statistik öffnen","",40)
	var awards=button("Erfolge",1182,720,650,74,func():show_profile("awards","title",0),"Erfolge ansehen","",40)
	var records=button("Bestzeiten",1182,812,650,72,func():show_profile("records","title",0),"Bestzeiten ansehen","",38)
	if rows.size()==4:
		rows[1].append(stats)
		rows[2].append(awards)
		rows[3].append(records)
	else:
		rows[1].append(stats)
		var test_row=rows.pop_back()
		rows.append([awards])
		test_row.append(records)
		rows.append(test_row)
	bottom_bar()
	rows_focus(rows)
	initial_focus(first)

func return_from_story() -> void:
	if story_origin=="win" and model.w.door:show_win()
	else:show_title()

func show_story(origin:String="title") -> void:
	story_origin=origin
	start_screen("story")
	shade(Color(0.02,0.03,0.06,.86))
	panel(48,24,1824,142,INK,GOLD)
	label("Das verlorene Vermächtnis",76,30,1180,74,53,GOLD)
	label("Pfad: "+("noch offen" if model.story_route.is_empty() else model.story_route)+"  ·  Relikte: "+str(model.story_cleared.size())+"/8",76,106,1180,50,32,MUTED)
	label("8 Kapitel · Meister",1294,46,550,84,37,GOLD,true)
	var rooms=model.story_rooms()
	var rows:Array=[]
	for y in range(2):
		var row:Array=[]
		for col in range(4):
			var i=y*4+col
			var r:Dictionary=rooms[i]
			var id=str(r.id)
			var x=48+col*460
			var cy=182+y*328
			panel(x,cy,444,312,INK,GOLD if model.is_unlocked(r) else LINE)
			prop(str(r.art),x+14,cy+10,416,170)
			label(str(i+1)+" / "+model.story_status(r),x+14,cy+182,416,50,32,MUTED,true)
			var paid=not model.is_unlocked(r) and model.paywalled(r)
			var b=button(str(r.short_title),x+14,cy+237,416,63,(func():show_buy("story")) if paid else (func():open_story_chapter(id)),"Vollversion ansehen" if paid else "Kapitel öffnen","",35)
			b.disabled=not model.is_unlocked(r) and not paid
			if not b.disabled:row.append(b)
		if not row.is_empty():rows.append(row)
	var reset=button("Neue Kampagne",48,850,892,92,confirm_story_restart,"Kampagne neu beginnen","",39)
	reset.disabled=model.story_seed==0
	var back_button=button("Zurück",960,850,912,92,return_from_story,"Zurück","",39)
	rows.append([reset,back_button] if not reset.disabled else [back_button])
	bottom_bar()
	rows_focus(rows)
	initial_focus(rows[0][0])

func open_story_chapter(id:String) -> void:
	var r=model.room_by_id(id)
	if r.is_empty() or not model.is_unlocked(r):return
	if not model.has_run(id):show_modes(id,"story")
	else:enter_chapter(id)

func confirm_story_restart() -> void:
	start_screen("story_restart")
	shade(Color(0.02,0.03,0.06,.88))
	panel(208,190,1504,710,INK,GOLD,24)
	label("Neue Kampagne beginnen?",260,245,1400,112,60,GOLD,true)
	label("Der aktuelle Kampagnenpfad, die Relikte und die acht Kampagnen-Spielstände werden zurückgesetzt. Deine anderen Räume, bisherigen Erfolge und Bestzeiten bleiben erhalten.",260,378,1400,210,41,PAPER,true)
	var no=button("Abbrechen",260,680,680,108,func():show_story(story_origin),"Abbrechen","",43)
	var yes=button("Neu beginnen",960,680,700,108,func():model.restart_story();store_game();show_story("title"),"Kampagne zurücksetzen","",43)
	bottom_bar()
	row_focus([no,yes])
	initial_focus(no)

func return_from_chapters() -> void:
	match chapter_origin:
		"room":show_room()
		"win":show_win()
		"failed":show_failed()
		_:show_title()

func show_chapters(origin:String="title",page:int=-1) -> void:
	chapter_origin=origin
	var page_count=maxi(1,ceili(model.catalog.rooms.size()/float(CHAPTERS_PER_PAGE)))
	chapter_page=clampi(chapter_page if page<0 else page,0,page_count-1)
	start_screen("chapters")
	shade(Color(0.02,0.03,0.06,0.82))
	panel(48,24,1824,136)
	label("Raumauswahl",76,32,1120,80,56,GOLD)
	label(str(model.completion_count())+" von "+str(model.catalog.rooms.size())+" gelöst",1300,44,544,84,40,GOLD,true)
	label(("Kampagne: Schließe das jeweils vorige Kapitel ab" if chapter_page==page_count-1 else "Fortschritt pro Raum gespeichert")+(" · Seite "+str(chapter_page+1)+"/"+str(page_count) if page_count>1 else "."),76,113,1120,40,30,MUTED)
	var rows:Array=[]
	var row:Array=[]
	var visible_rooms=model.catalog.rooms.slice(chapter_page*CHAPTERS_PER_PAGE,(chapter_page+1)*CHAPTERS_PER_PAGE)
	for i in range(visible_rooms.size()):
		var r:Dictionary=visible_rooms[i]
		var room_id=str(r.id)
		var x=48+(i%3)*614
		var y=174+floori(i/3.0)*242
		panel(x,y,596,222,Color("#101a26"),GOLD if str(model.room.id)==room_id else LINE,18)
		prop(str(r.art),x+16,y+10,220,124)
		label(str(r.difficulty),x+254,y+9,326,55,33,MUTED)
		var available=model.is_unlocked(r)
		var status=model.story_status(r) if r.get("story",0) else (model.status_for(room_id) if available else ("Siegel "+str(model.bonus_count(r))+" / "+str(r.bonus_requires.size()) if r.has("bonus_requires") else "Vollversion"))
		label(status,x+254,y+66,326,57,36,GOLD)
		var paid=not available and model.paywalled(r)
		var b=button(str(r.short_title),x+16,y+142,564,68,(func():show_buy("chapters")) if paid else (func():open_chapter(room_id)),"Vollversion ansehen" if paid else "Raum öffnen","",38)
		b.disabled=not available and not paid
		if not b.disabled:row.append(b)
		if i%3==2 or i==visible_rooms.size()-1:
			if not row.is_empty():rows.append(row)
			row=[]
	var nav:Array=[]
	if page_count>1:
		if chapter_page>0:nav.append(button("Vorherige",1288,660,284,84,func():show_chapters(chapter_origin,chapter_page-1),"Vorherige Seite","",34))
		if chapter_page+1<page_count:nav.append(button("Nächste",1586,660,286,84,func():show_chapters(chapter_origin,chapter_page+1),"Nächste Seite","",34))
	var back_button=button("Zurück",1288,762,584,116,return_from_chapters,"Zurück","",40)
	if rows.size()==3:
		for b in nav:rows[2].append(b)
		rows[2].append(back_button)
	else:
		if not nav.is_empty():rows.append(nav)
		rows.append([back_button])
	bottom_bar()
	rows_focus(rows)
	if not rows.is_empty():initial_focus(rows[0][0])

func open_chapter(room_id:String) -> void:
	var r=model.room_by_id(room_id)
	if r.is_empty() or not model.is_unlocked(r):return
	if not model.has_run(room_id):
		show_modes(room_id,"chapters")
		return
	enter_chapter(room_id)

func enter_chapter(room_id:String) -> void:
	if not model.select_room(room_id):return
	for i in range(model.catalog.rooms.size()):
		if str(model.catalog.rooms[i].id)==room_id:chapter_page=floori(i/float(CHAPTERS_PER_PAGE))
	elapsed_fraction=0
	save_ticks=0
	feedback_text="Finde den ersten Hinweis." if model.progress()==0 else "Setze dein Abenteuer fort."
	feedback_color=GOLD
	store_game()
	sound("find")
	if model.w.door:
		model.latest_awards.clear()
		model.latest_best=false
		show_win()
	elif model.failed():show_failed()
	else:show_room()

func new_game() -> void:
	model.new_game(str(model.room.id),model.mode())
	elapsed_fraction=0
	feedback_text="Finde den ersten Hinweis."
	feedback_color=GOLD
	store_game()
	sound("find")
	show_room()

func show_modes(room_id:String,origin:String) -> void:
	mode_room_id=room_id
	mode_origin=origin
	var r=model.room_by_id(room_id)
	if r.is_empty():return
	start_screen("mode")
	shade(Color(0.02,0.03,0.06,.84))
	panel(48,34,1824,938,INK,LINE,22)
	label("Spielmodus wählen",92,54,1736,82,56,GOLD)
	label(str(r.short_title)+(" · Der aktuelle Versuch wird neu gestartet." if model.has_run(room_id) else " · Wähle die Regeln für deinen Versuch."),92,151,1736,86,34)
	var rows:Array=[]
	var names=["Entspannt","Standard","Hardcore"]
	var descriptions=["Konkrete Zielhilfe auch in schweren Räumen. Beliebig viele Tipps und Versuche. Keine Bestzeitwertung.","Die bisherigen Spielregeln: Zeitmessung, unbegrenzt viele Tipps und Fehlversuche.","Keine Tipps. Fünf falsche Lösungsversuche beenden den Durchgang. Eigene Bestzeiten."]
	for i in range(3):
		var y=260+i*188
		var mode=EscapeModel.ProgressData.MODES[i]
		panel(92,y,1736,170,Color("#182637"),GOLD if mode=="standard" else LINE)
		var b=button(names[i],112,y+24,420,122,func():start_mode(mode),names[i]+" starten","",43)
		label(descriptions[i],560,y+15,1240,140,36,PAPER)
		rows.append([b])
	rows.append([button("Zurück",92,872,1736,82,cancel_mode,"Auswahl abbrechen","",38)])
	bottom_bar()
	rows_focus(rows)
	initial_focus(rows[1][0])

func start_mode(mode:String) -> void:
	if not model.select_room(mode_room_id):return
	if not model.new_game(mode_room_id,mode):return
	elapsed_fraction=0
	save_ticks=0
	feedback_text="Finde den ersten Hinweis." if mode!="hardcore" else "Hardcore: fünf Fehlversuche, keine Tipps."
	feedback_color=GOLD
	store_game()
	sound("find")
	show_room()

func cancel_mode() -> void:
	match mode_origin:
		"chapters":show_chapters(chapter_origin,chapter_page)
		"story":show_story(story_origin)
		"win":show_win()
		"failed":show_failed()
		_:show_modal("menu")

func room_clock_text() -> String:
	if model.mode()=="relaxed":return "—"
	if model.mode()=="hardcore":return str(model.remaining_attempts())+" / 5"
	return model.time_text()

func return_from_profile() -> void:
	match profile_origin:
		"win":show_win()
		"room":show_room()
		_:show_title()

func show_profile(tab:String="stats",origin:String="title",page:int=0) -> void:
	profile_tab=tab
	profile_origin=origin
	profile_page=page
	start_screen("profile")
	shade(Color(0.02,0.03,0.06,.88))
	panel(48,34,1824,940,INK,LINE,22)
	label("Dein Escape-Profil",92,54,1736,82,56,GOLD)
	var tabs:Array=[]
	for i in range(3):
		var key=PROFILE_TABS[i]
		var b=button(PROFILE_NAMES[i],92+i*584,151,568,80,func():show_profile(key,profile_origin,0),PROFILE_NAMES[i]+" öffnen","",38)
		if key==profile_tab:b.add_theme_stylebox_override("normal",box_style(Color("#72542f"),GOLD,3,14))
		tabs.append(b)
	var rows:Array=[tabs]
	var pages=1
	if tab=="stats":
		var t=model.profile.totals
		var values=[str(model.completion_count())+" / "+str(model.catalog.rooms.size()),model.profile.duration_string(int(t.seconds)),str(t.wins),str(t.hints),str(t.mistakes),str(t.failed)]
		var titles=["Räume gelöst","Aktive Spielzeit","Erfolgreiche Versuche","Hinweise genutzt","Falsche Lösungen","Hardcore gescheitert"]
		for i in range(6):
			var x=92+(i%3)*584
			var y=260+floori(i/3.0)*230
			panel(x,y,568,210,Color("#182637"),LINE,18)
			label(titles[i],x+20,y+12,528,62,33,MUTED,true)
			label(values[i],x+20,y+78,528,115,58,GOLD,true)
		label("Ältere Spielstände: Nur noch vorhandene Daten wurden übernommen." if model.profile.history_partial else "Werte werden lokal gespeichert, auch nach einem Neustart eines Raumes.",92,748,1736,70,33,MUTED)
	elif tab=="awards":
		var awards=model.achievements()
		pages=maxi(1,ceili(awards.size()/8.0))
		profile_page=clampi(page,0,pages-1)
		label(str(model.earned_count())+" / "+str(awards.size())+" freigeschaltet",92,244,1736,54,35,GOLD)
		var visible=awards.slice(profile_page*8,(profile_page+1)*8)
		for i in range(visible.size()):
			var a=visible[i]
			var x=92+(i%2)*880
			var y=310+floori(i/2.0)*132
			var c=GOLD if a.earned else MUTED
			panel(x,y,856,120,Color("#223329") if a.earned else Color("#182637"),GOLD if a.earned else LINE,14)
			label(("✓  " if a.earned else "")+str(a.title),x+16,y+5,672,50,35,c)
			label(str(a.done)+"/"+str(a.target),x+700,y+8,140,46,32,c,true)
			label(str(a.description),x+16,y+60,824,52,31,PAPER)
	else:
		pages=maxi(1,ceili(model.catalog.rooms.size()/8.0))
		profile_page=clampi(page,0,pages-1)
		label("Persönliche Rekorde · getrennt nach Spielmodus",92,244,1736,54,35,GOLD)
		label("Raum",110,307,660,50,34,MUTED)
		label("Standard",790,307,320,50,34,MUTED,true)
		label("Hardcore",1120,307,320,50,34,MUTED,true)
		label("Entspannt",1450,307,350,50,34,MUTED,true)
		var visible=model.catalog.rooms.slice(profile_page*8,(profile_page+1)*8)
		for i in range(visible.size()):
			var r=visible[i]
			var y=365+i*58
			var id=str(r.id)
			panel(92,y,1736,54,Color("#182637") if i%2==0 else Color("#202c3b"),Color("#364250"),6)
			label(str(r.short_title),110,y,660,54,31)
			label(model.profile.best_text(id,"standard"),790,y,320,54,33,GOLD,true)
			label(model.profile.best_text(id,"hardcore"),1120,y,320,54,33,GOLD,true)
			var wins=int(model.profile.for_room(id,"relaxed").get("wins",0))
			label(str(wins)+" Siege" if wins>0 else "—",1450,y,350,54,31,MUTED,true)
	var nav:Array=[]
	if pages>1:
		if profile_page>0:nav.append(button("Vorherige",92,872,408,82,func():show_profile(profile_tab,profile_origin,profile_page-1),"Vorherige Seite","",36))
		label("Seite "+str(profile_page+1)+" / "+str(pages),516,872,330,82,32,MUTED,true)
		if profile_page+1<pages:nav.append(button("Nächste",858,872,408,82,func():show_profile(profile_tab,profile_origin,profile_page+1),"Nächste Seite","",36))
	nav.append(button("Zurück",1280 if pages>1 else 92,872,548 if pages>1 else 1736,82,return_from_profile,"Zurück","",38))
	rows.append(nav)
	bottom_bar()
	rows_focus(rows)
	initial_focus(tabs[PROFILE_TABS.find(profile_tab)])

func show_failed() -> void:
	start_screen("failed")
	shade(Color(0.02,0.04,0.06,.82))
	panel(208,70,1504,898,INK,Color("#b86a4b"),24)
	label("Versuch beendet",260,126,1400,150,76,Color("#f0ad91"),true)
	label("Du hast im Hardcore-Modus fünf falsche Lösungen geprüft. Deine Erfolge und bisherigen Bestzeiten bleiben erhalten.",260,310,1400,250,46,PAPER,true)
	label("Zeit: "+model.time_text(),260,580,1400,98,38,MUTED,true)
	var a=button("Neuer Versuch",260,760,688,120,func():show_modes(str(model.room.id),"failed"),"Neuen Versuch wählen","",42)
	var b=button("Weitere Räume",972,760,688,120,func():show_chapters("failed"),"Raum auswählen","",42)
	bottom_bar()
	row_focus([a,b])
	initial_focus(a)

func show_room() -> void:
	if model.failed():
		show_failed()
		return
	start_screen("room")
	# Point & Click: das Raumbild füllt den Fernseher, Gegenstände werden direkt im Bild angewählt.
	var picture=prop(model.current_art(),0,0,1920,1080)
	room_picture=picture
	picture.stretch_mode=TextureRect.STRETCH_SCALE
	picture.z_index=-4
	picture.set_meta("decorative_background",true)
	var amount=float(model.progress())/float(maxi(1,model.room.goals.size()))
	# Der Raum wird mit jedem gelösten Rätsel heller und wärmer.
	var dim=Color(.74+.26*amount,.76+.24*amount,.84+.16*amount)
	picture.modulate=dim
	if model.room.get("story",0):
		var glow=screen.create_tween().set_loops().set_trans(Tween.TRANS_SINE)
		glow.tween_property(picture,"modulate",Color.WHITE,2.4)
		glow.tween_property(picture,"modulate",dim,2.4)
	var returning=zoom_return and zoom_point.x>=0
	if returning:
		picture.pivot_offset=zoom_point
		picture.scale=Vector2(ZOOM,ZOOM)
		picture.create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT).tween_property(picture,"scale",Vector2.ONE,0.45)
	zoom_point=Vector2(-1,-1)
	zoom_return=false
	panel(48,24,1824,118,Color(0.063,0.102,0.149,.86),LINE,16)
	label(("VERMÄCHTNIS "+str(model.room.get("story",0))+"/8" if model.room.get("story",0) else "MIDNOX ESCAPE")+"  /  "+str(model.room.short_title)+"  ·  "+model.mode_name(),76,28,1340,54,34,GOLD)
	var g=model.goal()
	var target="Entkomme – kombiniere die Hinweise."
	if model.mode()=="relaxed" and not g.is_empty():
		var h=model.hotspot(str(g.id))
		target="Untersuche: "+str(h.get("label",g.title))
	elif model.mode()=="standard" and not model.room.get("expert_pack",false):
		target=str(g.get("title","Du bist entkommen!"))
	if model.mode()=="hardcore":target="Keine Tipps · Fehlversuche übrig: "+str(model.remaining_attempts())
	if not use_item_id.is_empty():
		label("Benutzen: "+model.item_name(use_item_id)+" – wähle eine Stelle · Zurück bricht ab",76,82,1340,52,32,Color("#9fd4ff"))
	else:label("Ziel: "+target,76,82,1340,52,32)
	label(str(model.progress())+" / "+str(model.room.goals.size()),1440,28,190,56,36,GOLD,true)
	clock_label=label(room_clock_text(),1650,28,200,56,34,MUTED,true)
	var zoned=model.room.has("zones")
	var zone_buttons:Array=[]
	if zoned:
		for i in range(model.room.zones.size()):
			var z:Dictionary=model.room.zones[i]
			var id=str(z.id)
			var allowed=model.zone_unlocked(id)
			var b=button("Raum "+str(i+1)+(" · zu" if not allowed else ""),1440+i*210,84,200,56,func():change_zone(id),"Wechseln nach: "+str(z.name),"",30)
			b.set_meta("zone_id",id)
			b.disabled=not allowed
			if id==str(model.w.zone):b.add_theme_stylebox_override("normal",box_style(Color("#72542f"),GOLD,3,14))
			if allowed:zone_buttons.append(b)
	var visible=model.visible_hotspots()
	var points=spread_points(visible)
	for i in range(visible.size()):
		var h:Dictionary=visible[i]
		var id=str(h.id)
		var c:Vector2=points[i]
		h=h.duplicate()
		h["_point"]=c
		if model.goal_done(id):room_glow(c,h.get("type","")=="puzzle")
		var b=button("",c.x-HOTSPOT/2.0,c.y-HOTSPOT/2.0,HOTSPOT,HOTSPOT,func():interact(id),str(h.action),"",30)
		style_hotspot(b,model.goal_done(id))
		if not use_item_id.is_empty():
			var r=int(HOTSPOT/2.0)
			b.add_theme_stylebox_override("normal",box_style(Color(.1,.25,.4,.45),Color("#9fd4ff"),4,r))
		if returning:
			b.modulate.a=0.0
			b.create_tween().tween_property(b,"modulate:a",1.0,0.3).set_delay(0.35)
		b.set_meta("hotspot",h)
		b.focus_entered.connect(func():select_target(h))
		b.focus_exited.connect(func():hide_target_tag())
		b.mouse_entered.connect(func():b.grab_focus())
		room_buttons.append(b)
	target_marker=Panel.new()
	target_marker.mouse_filter=Control.MOUSE_FILTER_IGNORE
	target_marker.add_theme_stylebox_override("panel",box_style(Color(0.063,0.102,0.149,.92),GOLD,3,14))
	target_marker.z_index=6
	target_marker.visible=false
	screen.add_child(target_marker)
	target_tag=Label.new()
	target_tag.add_theme_font_size_override("font_size",34)
	target_tag.add_theme_color_override("font_color",PAPER)
	target_tag.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	target_tag.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
	target_tag.mouse_filter=Control.MOUSE_FILTER_IGNORE
	target_marker.add_child(target_tag)
	panel(48,898,1824,162,Color(0.063,0.102,0.149,.9),LINE,16)
	target_description=label(feedback_text,72,904,1140,84,30,feedback_color)
	var items=model.inventory()
	var inventory_btn=button("Inventar"+(" ("+str(items.size())+")" if not items.is_empty() else ""),1236,908,300,66,show_inventory,"Gegenstände untersuchen","",32)
	var hint=button("Regeln" if model.mode()=="hardcore" else "Hinweis",1548,908,300,66,func():show_hint(),"Regeln ansehen" if model.mode()=="hardcore" else "Hinweis ansehen","",32)
	var notebook=button("Notizen",1236,984,300,66,func():show_journal("room"),"Notizbuch öffnen","",32)
	var menu=button("Menü",1548,984,300,66,func():show_modal("menu"),"Optionen öffnen","",32)
	footer=label("Steuerkreuz: wählen   ·   OK: bestätigen   ·   Zurück",72,996,1140,54,30,MUTED)
	link_room_focus(zone_buttons,[inventory_btn,hint,notebook,menu])
	var index=0
	for i in range(visible.size()):
		if str(visible[i].id)==str(model.w.last_hotspot):index=i
	# Neu gelöste Stellen feiern: Funken am Ring, bei der letzten Station bebt der Raum kurz.
	var done_now:={}
	for h in model.room.hotspots:
		if model.goal_done(str(h.id)):done_now[str(h.id)]=true
	if seen_room==str(model.room.id):
		for b in room_buttons:
			var hid=str(b.get_meta("hotspot").id)
			if done_now.has(hid) and not seen_done.has(hid):
				celebrate(b.position+b.size/2.0,model.goal().is_empty())
	seen_room=str(model.room.id)
	seen_done=done_now
	# Hinweis zeigt auf die Stelle: Kamera schwenkt kurz hin, der Ring pulsiert.
	if not hint_spot.is_empty():
		for i in range(room_buttons.size()):
			if str(room_buttons[i].get_meta("hotspot").id)==hint_spot:
				index=i
				point_at(room_buttons[i])
		hint_spot=""
	if not room_buttons.is_empty():initial_focus(room_buttons[index])
	elif not zone_buttons.is_empty():initial_focus(zone_buttons[0])
	else:initial_focus(inventory_btn)

const HOTSPOT := 56.0

func ring_wave(c:Vector2,color:Color,delay:float,start:float,end:float,time:float) -> void:
	var r=Panel.new()
	r.mouse_filter=Control.MOUSE_FILTER_IGNORE
	r.add_theme_stylebox_override("panel",box_style(Color(0,0,0,0),color,5,int(start)))
	r.size=Vector2(start,start)*2.0
	r.position=c-r.size/2.0
	r.pivot_offset=r.size/2.0
	r.z_index=3
	r.modulate.a=0.0
	screen.add_child(r)
	var t=r.create_tween().set_parallel(true).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	t.tween_property(r,"modulate:a",1.0,0.08).set_delay(delay)
	t.tween_property(r,"scale",Vector2.ONE*(end/start),time).set_delay(delay)
	t.tween_property(r,"modulate:a",0.0,time*0.8).set_delay(delay+time*0.2)
	t.chain().tween_callback(r.queue_free)

func point_at(b:Button) -> void:
	var c=b.position+b.size/2.0
	if is_instance_valid(room_picture):
		room_picture.pivot_offset=c
		var t=room_picture.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
		t.tween_property(room_picture,"scale",Vector2(1.14,1.14),0.6)
		t.tween_interval(0.5)
		t.tween_property(room_picture,"scale",Vector2.ONE,0.7)
	for k in range(3):ring_wave(c,Color("#ffe39a"),0.25+k*0.55,28,130,0.9)
	var p=b.create_tween().set_loops(4).set_trans(Tween.TRANS_SINE)
	p.tween_property(b,"scale",Vector2(1.35,1.35),0.3)
	p.tween_property(b,"scale",Vector2.ONE,0.3)

func celebrate(c:Vector2,finale:bool) -> void:
	var sparks=CPUParticles2D.new()
	sparks.position=c
	sparks.z_index=4
	sparks.amount=70 if finale else 42
	sparks.lifetime=0.9
	sparks.one_shot=true
	sparks.explosiveness=0.92
	sparks.spread=180.0
	sparks.direction=Vector2(0,-1)
	sparks.initial_velocity_min=220.0
	sparks.initial_velocity_max=520.0 if finale else 420.0
	sparks.gravity=Vector2(0,620)
	sparks.damping_min=40.0
	sparks.damping_max=90.0
	sparks.scale_amount_min=3.0
	sparks.scale_amount_max=7.0
	var ramp=Gradient.new()
	ramp.set_color(0,Color(1,.95,.7,1))
	ramp.set_color(1,Color(1,.55,.15,0))
	sparks.color_ramp=ramp
	screen.add_child(sparks)
	sparks.emitting=true
	sparks.finished.connect(sparks.queue_free)
	ring_wave(c,Color("#9fd49a"),0.0,28,160,0.7)
	if finale:
		ring_wave(c,GOLD,0.15,28,320,1.1)
		shake(14.0)

func shake(strength:float) -> void:
	if not is_instance_valid(room_picture):return
	var t=room_picture.create_tween()
	for i in range(8):
		var f=strength*(1.0-i/8.0)
		t.tween_property(room_picture,"position",Vector2(randf_range(-f,f),randf_range(-f,f)),0.045)
	t.tween_property(room_picture,"position",Vector2.ZERO,0.06)

func spread_points(visible:Array) -> Array:
	# Dicht beieinander liegende Gegenstände leicht auseinanderschieben, damit jeder Ring einzeln wählbar bleibt.
	var pts:Array=[]
	for h in visible:pts.append(hotspot_point(h))
	var need=HOTSPOT+10.0
	for _round in range(30):
		var moved=false
		for i in range(pts.size()):
			for j in range(i+1,pts.size()):
				var d:Vector2=pts[j]-pts[i]
				var dist=d.length()
				if dist>=need:continue
				var dir=d.normalized() if dist>0.5 else Vector2(1,0)
				var push=(need-dist)/2.0+0.5
				pts[i]=clamp_point(pts[i]-dir*push)
				pts[j]=clamp_point(pts[j]+dir*push)
				moved=true
		if not moved:break
	return pts

func clamp_point(v:Vector2) -> Vector2:
	return Vector2(clampf(v.x,80.0,1840.0),clampf(v.y,142.0+HOTSPOT/2.0+2.0,898.0-HOTSPOT/2.0-2.0))

func hotspot_point(h:Dictionary) -> Vector2:
	if h.has("_point"):return h["_point"]
	# Rohkoordinaten (0..1) auf den sichtbaren Bildbereich zwischen Kopf- und Fußleiste abbilden.
	return Vector2(clampf(float(h.x)*1920.0,80.0,1840.0),clampf(float(h.y)*1080.0,142.0+HOTSPOT/2.0,898.0-HOTSPOT/2.0))

func style_hotspot(b:Button,done:bool) -> void:
	var ring=Color("#9fd49a") if done else GOLD
	var r=int(HOTSPOT/2.0)
	b.add_theme_stylebox_override("normal",box_style(Color(0.05,0.08,0.12,.35),ring,4,r))
	b.add_theme_stylebox_override("hover",box_style(Color(1,.79,.3,.35),Color("#fff5da"),6,r))
	b.add_theme_stylebox_override("pressed",box_style(Color(1,.79,.3,.55),Color("#fff5da"),6,r))
	b.add_theme_stylebox_override("focus",box_style(Color(1,.79,.3,.30),Color("#fff5da"),6,r))
	b.pivot_offset=Vector2(HOTSPOT,HOTSPOT)/2.0
	var t=b.create_tween().set_loops().set_trans(Tween.TRANS_SINE)
	t.tween_property(b,"scale",Vector2(1.12,1.12) if not done else Vector2(1.04,1.04),0.9)
	t.tween_property(b,"scale",Vector2.ONE,0.9)

func link_room_focus(zone_buttons:Array,bar:Array) -> void:
	row_focus(bar)
	for i in range(bar.size()):
		if i<2:link(bar[i],"bottom",bar[i+2])
		else:link(bar[i],"top",bar[i-2])
	row_focus(zone_buttons)
	var spots:Array=room_buttons.duplicate()
	if spots.is_empty():
		for z in zone_buttons:link(z,"bottom",bar[0])
		for i in range(2):link(bar[i],"top",zone_buttons[0] if not zone_buttons.is_empty() else bar[i])
		return
	var centers:Array=[]
	for b in spots:centers.append(b.position+b.size/2.0)
	for i in range(spots.size()):
		var c:Vector2=centers[i]
		for dir in ["left","right","top","bottom"]:
			var best=-1
			var best_score=INF
			for j in range(spots.size()):
				if i==j:continue
				var d:Vector2=centers[j]-c
				var along=d.x if dir=="right" else (-d.x if dir=="left" else (d.y if dir=="bottom" else -d.y))
				var across=absf(d.y) if dir in ["left","right"] else absf(d.x)
				if along<=8:continue
				var score=along+across*2.2
				if score<best_score:
					best_score=score
					best=j
			if best>=0:link(spots[i],dir,spots[best])
			elif dir=="bottom":link(spots[i],dir,bar[0] if c.x<1540 else bar[1])
			elif dir=="top" and not zone_buttons.is_empty():link(spots[i],dir,zone_buttons[0])
			elif dir=="left":link(spots[i],dir,spots[_wrap_spot(centers,i,true)])
			elif dir=="right":link(spots[i],dir,spots[_wrap_spot(centers,i,false)])
	var bottom_most=0
	for j in range(centers.size()):
		if centers[j].y>centers[bottom_most].y:bottom_most=j
	for i in range(2):link(bar[i],"top",spots[bottom_most])
	for z in zone_buttons:link(z,"bottom",spots[0])

func _wrap_spot(centers:Array,i:int,leftmost_wanted:bool) -> int:
	# Am Bildrand weiterspringen: nach links zum rechtesten, nach rechts zum linkesten Gegenstand.
	var best=i
	for j in range(centers.size()):
		if leftmost_wanted and centers[j].x>centers[best].x:best=j
		if not leftmost_wanted and centers[j].x<centers[best].x:best=j
	return best

func use_item_here(id:String) -> void:
	var item=use_item_id
	use_item_id=""
	var h=model.hotspot(id)
	var name=model.item_name(item)
	if h.get("mode","")=="use_item" and not model.goal_done(id) and model.prerequisites_met(h) and model.station_in_zone(h):
		model.w.last_hotspot=id
		var r=model.solve_stage(id,item)
		if r.ok:
			r.message=name+" benutzt – "+str(r.message)
			apply_result(r)
			return
		feedback_text=str(r.message)
		feedback_color=Color("#f0ad91")
		sound(str(r.sound))
		store_game()
		zoom_point=Vector2(-1,-1)
		zoom_return=false
		if model.failed():show_failed()
		else:show_room()
		return
	feedback_text=name+" passt hier nicht. Versuch es an einer anderen Stelle."
	feedback_color=Color("#f0ad91")
	sound("fail")
	zoom_point=Vector2(-1,-1)
	zoom_return=false
	show_room()

func start_item_use(id:String) -> void:
	use_item_id=id
	feedback_text="Wähle die Stelle im Raum, an der du "+model.item_name(id)+" benutzen willst."
	feedback_color=GOLD
	zoom_point=Vector2(-1,-1)
	zoom_return=false
	show_room()

var glow_texture:GradientTexture2D

func room_glow(c:Vector2,strong:bool) -> void:
	# Gelöste Stellen leuchten warm im Bild nach – so sieht man, was im Raum schon geöffnet ist.
	if glow_texture==null:
		var g=Gradient.new()
		g.set_color(0,Color(1,.82,.45,.85))
		g.set_color(1,Color(1,.7,.3,0))
		g.add_point(.45,Color(1,.78,.4,.35))
		glow_texture=GradientTexture2D.new()
		glow_texture.gradient=g
		glow_texture.fill=GradientTexture2D.FILL_RADIAL
		glow_texture.fill_from=Vector2(.5,.5)
		glow_texture.fill_to=Vector2(1,.5)
		glow_texture.width=128
		glow_texture.height=128
	var size=260.0 if strong else 180.0
	var t=TextureRect.new()
	t.texture=glow_texture
	t.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode=TextureRect.STRETCH_SCALE
	t.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var m=CanvasItemMaterial.new()
	m.blend_mode=CanvasItemMaterial.BLEND_MODE_ADD
	t.material=m
	t.z_index=-3
	t.set_meta("decorative_background",true)
	screen.add_child(t)
	t.position=c-Vector2(size,size)/2.0
	t.size=Vector2(size,size)
	t.pivot_offset=Vector2(size,size)/2.0
	t.modulate.a=.55 if strong else .4
	var tw=t.create_tween().set_loops().set_trans(Tween.TRANS_SINE)
	tw.tween_property(t,"modulate:a",t.modulate.a+.25,1.6)
	tw.tween_property(t,"modulate:a",t.modulate.a,1.6)

func hide_target_tag() -> void:
	if is_instance_valid(target_marker):target_marker.visible=false

func change_zone(id:String) -> void:
	if not model.switch_zone(id):return
	feedback_text="Du betrittst: "+str(model.zone_by_id(id).name)
	feedback_color=GOLD
	sound("slide")
	store_game()
	show_room()

func select_target(h:Dictionary) -> void:
	if is_instance_valid(target_marker) and is_instance_valid(target_tag):
		var name=str(h.label)+("  ✓" if model.goal_done(str(h.id)) else "")
		var font=target_tag.get_theme_font("font")
		var w=font.get_string_size(name,HORIZONTAL_ALIGNMENT_LEFT,-1,34).x+48
		var c=hotspot_point(h)
		var y=c.y-HOTSPOT/2.0-70
		if y<150:y=c.y+HOTSPOT/2.0+12
		target_marker.position=Vector2(clampf(c.x-w/2.0,56,1864-w),y)
		target_marker.size=Vector2(w,58)
		target_tag.position=Vector2.ZERO
		target_tag.size=target_marker.size
		target_tag.text=name
		target_marker.visible=true
	if is_instance_valid(target_description) and (screen_ready or feedback_text.is_empty()):
		target_description.text=str(h.description)
		target_description.add_theme_color_override("font_color",MUTED)

func interact(id:String) -> void:
	var h=model.hotspot(id)
	zoom_point=hotspot_point(h) if not h.is_empty() else Vector2(-1,-1)
	for b in room_buttons:
		if b.has_meta("hotspot") and str(b.get_meta("hotspot").id)==id:zoom_point=b.position+b.size/2.0
	zoom_return=zoom_point.x>=0
	if not use_item_id.is_empty():
		use_item_here(id)
		return
	var r=model.interact(id)
	feedback_text=str(r.message)
	feedback_color=GOLD if r.ok else Color("#f0ad91")
	sound(str(r.sound))
	store_game()
	chest_sequence.clear()
	code=""
	dials=[0,0,0]
	show_modal(str(r.view))

func show_hint() -> void:
	if not model.hints_allowed():
		if model.failed():show_failed()
		else:show_modal("hint_blocked")
		return
	var g=model.goal()
	hint_spot=str(g.get("id","")) if not g.is_empty() else ""
	feedback_text=model.hint_text()
	feedback_color=GOLD
	sound("hint")
	store_game()
	show_modal("hint")

func apply_result(r:Dictionary) -> void:
	feedback_text=str(r.message)
	feedback_color=GOLD if r.ok else Color("#f0ad91")
	sound(str(r.sound))
	store_game()
	show_modal(str(r.view))

func modal_base(title:String,subtitle:String) -> void:
	start_screen("modal")
	shade(Color(0.015,0.025,0.045,.55 if is_instance_valid(zoom_bg) else .82))
	panel(48,34,1824,940,Color(INK,.94) if is_instance_valid(zoom_bg) else INK,GOLD,22)
	label(title,92,54,1736,82,56,GOLD)
	label(subtitle,92,151,1736,86,38)
	bottom_bar()

func close_button(t:String="Zurück zum Raum",cb:Callable=show_room) -> Button:
	return button(t,92,872,1736,82,cb,t,"",38)

func symbol_name(id:String) -> String:
	for s in model.room.symbols:
		if s.id==id:return str(s.name)
	return id

func selected_symbols() -> String:
	var names:Array[String]=[]
	for id in chest_sequence:names.append(symbol_name(str(id)))
	while names.size()<3:names.append("—")
	return "   /   ".join(names)

func select_symbol(id:String) -> void:
	sound()
	if chest_sequence.size()>=3:chest_sequence.clear()
	chest_sequence.append(id)
	selection_label.text=selected_symbols()

func cycle_dial(i:int) -> void:
	var dial=model.room.focus_dials[i]
	dials[i]=(int(dials[i])+1)%dial.options.size()
	dial_buttons[i].text=str(dial.label)+"\n"+str(dial.options[dials[i]])
	sound()

func digit(d:String) -> void:
	if code.length()>=3:code=""
	code+=d
	selection_label.text=code+"  "+"— ".repeat(3-code.length())
	sound()

func cancel_restart() -> void:
	match restart_origin:
		"title":show_title()
		"win":show_win()
		_:show_modal("menu")

func show_modal(kind:String) -> void:
	if kind=="failed" or model.failed():
		show_failed()
		return
	if kind=="restart":restart_origin=screen_kind if screen_kind!="modal" else "menu"
	modal_kind=kind
	var rows:Array=[]
	match kind:
		"stage_detail","stage_locked","challenge":
			show_stage(kind)
			return
		"note":
			modal_base("Der Brief des Astronomen","Eine Notiz wurde deinem Inventar hinzugefügt.")
			prop("letter",92,262,390,590)
			label(str(model.room.letter),530,250,1298,606,39)
			rows=[[close_button()]]
		"chest":
			modal_base("Das Symbolschloss","Drei Himmelszeichen öffnen die Truhe. Wähle die Reihenfolge.")
			prop("chest",92,262,430,470)
			panel(554,252,1274,95,Color("#253549"),LINE)
			selection_label=label(selected_symbols(),570,260,1242,78,44,GOLD,true)
			var picks:Array=[]
			for i in range(model.room.symbols.size()):
				var sym=model.room.symbols[i]
				var id=str(sym.id)
				picks.append(button(str(sym.name),554+float(i%2)*644,365+float(floori(i/2.0))*106,630,90,func():select_symbol(id),str(sym.name)+" wählen","",42))
			var erase=button("Löschen",554,582,630,90,func():chest_sequence.clear();selection_label.text=selected_symbols())
			var check=button("Prüfen",1198,582,630,90,func():apply_result(model.solve_chest(chest_sequence)),"Kombination prüfen")
			label(feedback_text,554,695,1274,145,38,feedback_color)
			rows=[[picks[0],picks[1]],[picks[2],picks[3]],[erase,check],[close_button()]]
		"chest_open":
			modal_base("Die Truhe ist offen","Ein alter Messingschlüssel liegt im Inneren.")
			prop("chest",92,266,480,570)
			prop("key",592,266,394,570)
			label("Messingschlüssel gefunden!",1030,320,798,158,50,GOLD)
			label("Suche nach einem Schloss, in das er passen könnte.",1030,494,798,254,43)
			rows=[[close_button()]]
		"cabinet":
			modal_base("Die Messnotiz","Eine Linse und die Anleitung für das Teleskop.")
			prop("lens",92,266,480,570)
			label(str(model.room.cabinet_note),618,266,1210,570,43)
			rows=[[close_button()]]
		"focus":
			modal_base("Das Teleskop einstellen","OK auf einem Regler ändert dessen Einstellung.")
			prop("telescope",92,266,430,565)
			dial_buttons.clear()
			for i in range(model.room.focus_dials.size()):
				var dial=model.room.focus_dials[i]
				var k=i
				dial_buttons.append(button(str(dial.label)+"\n"+str(dial.options[dials[i]]),554+i*428,272,414,182,func():cycle_dial(k),str(dial.label)+" ändern","",42))
			label(feedback_text,554,480,1274,190,38,feedback_color)
			var submit=button("Messung starten",554,694,1274,128,func():apply_result(model.solve_focus(dials)),"Messung starten","",44)
			rows=[dial_buttons.duplicate(),[submit],[close_button()]]
		"observations":
			modal_base("Die astronomischen Messwerte","Das Zahlenschloss ist jetzt aktiv. Merke dir die Zuordnung.")
			for i in range(model.room.observations.size()):
				var obs=model.room.observations[i]
				var x=92+i*584
				panel(x,278,568,548,Color("#253549"),LINE,18)
				label(symbol_name(str(obs.symbol)),x+16,303,536,120,48,GOLD,true)
				label(str(int(obs.digit)),x+16,451,536,310,144,PAPER,true)
			rows=[[close_button()]]
		"door":
			modal_base("Das Zahlenschloss","Ordne die Messwerte wie im Brief. Gib die drei Ziffern ein.")
			prop("lock",92,262,510,570)
			panel(640,252,1188,94,Color("#253549"),LINE)
			selection_label=label(code+"  "+"— ".repeat(3-code.length()),656,259,1156,80,56,GOLD,true)
			var nums:Array=[]
			for n in range(10):
				var digit_text=str(n)
				var ix=n-1 if n>0 else 9
				nums.append(button(digit_text,640+float(ix%5)*240,365+float(floori(ix/5.0))*105,228,90,func():digit(digit_text),digit_text+" eingeben","",46))
			var clear=button("Löschen",640,581,588,90,func():code="";selection_label.text="—  —  —")
			var check=button("Öffnen",1240,581,588,90,func():apply_result(model.solve_door(code)),"Tür öffnen","",40)
			label(feedback_text,640,696,1188,144,38,feedback_color)
			rows=[[nums[1],nums[2],nums[3],nums[4],nums[5]],[nums[6],nums[7],nums[8],nums[9],nums[0]],[clear,check],[close_button()]]
		"menu":
			modal_base("Optionen","Das Spiel wird automatisch gespeichert.")
			var h=button("Hardcore-Regeln" if model.mode()=="hardcore" else "Hinweis anzeigen",92,270,856,110,show_hint,"Regeln ansehen" if model.mode()=="hardcore" else "Hinweis öffnen","",42)
			var test=button("Tontest abspielen",972,270,856,110,test_audio,"Tontest abspielen","",42)
			var music=button("Musik: "+("An" if model.music_enabled else "Aus"),92,400,856,110,func():toggle_audio("music"),"Musik umschalten","",42)
			var effects=button("Effekte: "+("An" if model.effects_enabled else "Aus"),972,400,856,110,func():toggle_audio("effects"),"Geräusche umschalten","",42)
			var r=button("Neues Spiel",92,530,856,110,func():show_modal("restart"),"Neues Spiel vorbereiten","",42)
			var t=button("Raumauswahl",972,530,856,110,func():store_game();show_chapters("room"),"Raum auswählen","",42)
			var mode_b=button("Spielmodus wechseln",92,660,856,110,func():show_modes(str(model.room.id),"room"),"Modus wechseln (Neustart)","",40)
			var stats_b=button("Statistik & Erfolge",972,660,856,110,func():show_profile("stats","room",0),"Profil öffnen","",40)
			audio_status=label("Modus: "+model.mode_name()+" · Tontest auch ohne Effekte",92,788,1736,60,32,MUTED,true)
			rows=[[h,test],[music,effects],[r,t],[mode_b,stats_b],[close_button()]]
		"restart":
			modal_base("Neues Spiel beginnen?","Der aktuelle Spielstand dieses Raums wird ersetzt.")
			var no=button("Abbrechen",288,380,1344,128,cancel_restart,"Spielstand behalten","",44)
			var yes=button("Neu beginnen",288,550,1344,128,new_game,"Spielstand ersetzen","",44)
			rows=[[no],[yes]]
		"hint_blocked":
			modal_base("Hardcore-Regeln","Keine Hinweise · jeder falsche Lösungsversuch zählt.")
			panel(92,278,1736,548,Color("#253549"),LINE,24)
			label("Du hast noch "+str(model.remaining_attempts())+" von 5 Fehlversuchen übrig. Das Notizbuch mit bereits gefundenen Informationen steht dir zur Verfügung.",138,308,1644,484,48,GOLD,true)
			rows=[[close_button()]]
		"hint":
			modal_base("Ein kleiner Hinweis",str(model.goal().get("title","Geschafft!")))
			panel(92,278,1736,548,Color("#253549"),LINE,24)
			label(feedback_text,138,308,1644,484,55,GOLD,true)
			rows=[[close_button()]]
		"win":
			show_win()
			return
		_:
			modal_base("Noch verschlossen",feedback_text)
			var p="lock"
			if kind=="telescope_locked":p="telescope"
			prop(p,680,262,560,580)
			rows=[[close_button()]]
	rows_focus(rows)
	if not rows.is_empty():initial_focus(rows[0][0])

func show_inventory() -> void:
	start_screen("inventory")
	shade(Color(0.015,0.025,0.045,.84))
	panel(48,34,1824,940,INK,GOLD,22)
	label("Inventar",92,54,1736,82,56,GOLD)
	var physical=bool(model.room.get("interaction_pack",false))
	label("Gesammelte Gegenstände untersuchen und kombinieren." if physical else "Deine gefundenen Gegenstände und Hinweise.",92,151,1736,86,38)
	var entries=model.inventory_details()
	var rows:Array=[]
	panel(720,260,1108,590,Color("#182637"),LINE)
	inventory_title=label("",754,275,1040,82,44,GOLD)
	inventory_art=null
	if physical:
		inventory_art=prop("item_lamp_shell",754,378,420,420)
		inventory_art.hide()
		inventory_description=label("",1210,370,584,465,36)
	else:inventory_description=label("",754,370,1040,465,36)
	inventory_index=clampi(inventory_index,0,maxi(0,entries.size()-1))
	for i in range(entries.size()):
		var e=entries[i]
		var n=i
		var many=entries.size()>6
		var b=button(str(e.title),92,260+i*(72 if many else 96),600,64 if many else 84,func():inventory_index=n;show_inventory_item(e),"Gegenstand ansehen","",32 if many else 35)
		b.focus_entered.connect(func():inventory_index=n;show_inventory_item(e))
		rows.append([b])
	if entries.is_empty():
		inventory_title.text="Noch nichts gefunden"
		inventory_description.text="Untersuche den Raum und sammle Gegenstände ein."
	else:show_inventory_item(entries[inventory_index])
	var usable:=false
	if physical and not entries.is_empty():
		for e in entries:
			if not bool(e.get("used",true)):usable=true
	var recipe=model.combination_station()
	if usable:
		var row:Array=[button("Im Raum benutzen",92,872,560,82,func():use_selected_item(),"Gegenstand im Raum anwenden","",36)]
		if not recipe.is_empty():row.append(button("Kombinieren",668,872,560,82,func():interact(recipe),"Gegenstände kombinieren","",36))
		row.append(button("Zurück",1244 if not recipe.is_empty() else 668,872,584 if not recipe.is_empty() else 1160,82,show_room,"Zum Raum zurück","",36))
		rows.append(row)
	elif not recipe.is_empty():
		rows.append([button("Kombinieren",92,872,856,82,func():interact(recipe),"Gegenstände kombinieren","",38),button("Zurück",972,872,856,82,show_room,"Zum Raum zurück","",38)])
	else:rows.append([button("Zurück",92,872,1736,82,show_room,"Zum Raum zurück","",38)])
	bottom_bar()
	rows_focus(rows)
	initial_focus(rows[inventory_index if not entries.is_empty() else 0][0])

func close_up(tex:Texture2D,h:Dictionary) -> Texture2D:
	# Nahansicht: Ausschnitt des Raumbilds rund um den untersuchten Gegenstand.
	if tex==null or not h.has("x"):return tex
	var size=tex.get_size()
	var region=Vector2(size.x*0.42,size.y*0.42)
	var center=Vector2(float(h.x)*size.x,float(h.y)*size.y)
	var pos=Vector2(clampf(center.x-region.x/2.0,0,size.x-region.x),clampf(center.y-region.y/2.0,0,size.y-region.y))
	var a=AtlasTexture.new()
	a.atlas=tex
	a.region=Rect2(pos,region)
	return a

func use_selected_item() -> void:
	var entries=model.inventory_details()
	if entries.is_empty():return
	var e=entries[clampi(inventory_index,0,entries.size()-1)]
	if bool(e.get("used",true)) or str(e.get("id","")).is_empty():
		feedback_text=str(e.title)+" ist bereits verbraucht."
		feedback_color=MUTED
		show_room()
		return
	start_item_use(str(e.id))

func show_inventory_item(entry:Dictionary) -> void:
	inventory_title.text=str(entry.title)
	inventory_description.text=str(entry.text)
	inventory_description.add_theme_font_size_override("font_size",30 if inventory_description.text.length()>270 else (32 if inventory_description.text.length()>255 else 36))
	if is_instance_valid(inventory_art):
		var art=str(entry.get("art",""))
		if not art.is_empty() and ResourceLoader.exists(ART+art+".webp"):
			inventory_art.texture=load(ART+art+".webp")
			inventory_art.show()
		else:inventory_art.hide()

func reveal_hidden() -> void:
	if not is_instance_valid(reveal_cover) or reveal_open.disabled:return
	reveal_open.disabled=true
	sound("slide")
	reveal_description.show()
	if is_instance_valid(reveal_art):reveal_art.show()
	var tween=screen.create_tween().set_parallel(true)
	tween.tween_property(reveal_cover,"position:x",reveal_cover.position.x-570.0,0.65).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	tween.tween_property(reveal_cover,"modulate:a",0.0,0.65)
	tween.chain().tween_callback(func():
		if is_instance_valid(reveal_take) and is_instance_valid(reveal_cover):
			reveal_cover.hide()
			reveal_take.disabled=false
			reveal_take.grab_focus()
			if actions.size()>=2:
				link(reveal_take,"bottom",actions[-2])
				link(actions[-2],"top",reveal_take)
				link(actions[-1],"top",reveal_take)
	)

func collect_hidden() -> void:
	if not is_instance_valid(reveal_take) or reveal_take.disabled:return
	challenge_answer="take"
	submit_stage()

func select_inventory_item(id:String) -> void:
	if challenge_data.mode=="combine":
		if id in challenge_answer:challenge_answer.erase(id)
		elif challenge_answer.size()<2:challenge_answer.append(id)
		else:
			challenge_answer.pop_front()
			challenge_answer.append(id)
	else:challenge_answer=id
	update_item_selection()

func update_item_selection() -> void:
	var selected:Array=[]
	if challenge_data.mode=="combine":selected=challenge_answer
	elif not str(challenge_answer).is_empty():selected=[challenge_answer]
	var names:Array[String]=[]
	for id in selected:names.append(model.item_name(str(id)))
	selection_label.text="Gewählt: "+(" – ".join(names) if not names.is_empty() else "Nichts")
	for b in item_buttons:
		var id=str(b.get_meta("object_id"))
		b.text=model.item_name(id)+("  ✓" if id in selected else "")
		b.add_theme_stylebox_override("normal",box_style(Color("#72542f") if id in selected else Color("#182637"),GOLD if id in selected else LINE,3,14))

func show_journal(origin:String="room") -> void:
	journal_origin=origin
	journal_index=0
	if origin=="challenge":
		journal_saved_answer=challenge_answer.duplicate(true) if challenge_answer is Array else challenge_answer
		journal_saved_feedback=feedback_text
	journal_screen()

func journal_screen() -> void:
	start_screen("journal")
	shade(Color(0.015,0.025,0.045,.82))
	panel(48,34,1824,940,INK,GOLD,22)
	label("Notizbuch",92,54,1736,82,56,GOLD)
	label("Bereits gefundene Hinweise und gelöste Rätsel",92,151,1736,86,38)
	var entries=model.journal_entries()
	var rows:Array=[]
	panel(720,260,1108,590,Color("#182637"),LINE)
	journal_title=label("",754,275,1040,82,44,GOLD)
	journal_text=label("",754,370,1040,465,36)
	if entries.is_empty():
		journal_title.text="Noch keine Notizen"
		journal_text.text="Untersuche Gegenstände und löse Rätsel, um hier Hinweise zu sammeln."
	else:
		for i in range(entries.size()):
			var e:Dictionary=entries[i]
			var k=i
			var many=entries.size()>6
			var b=button(str(e.title),92,260+i*(72 if many else 96),600,64 if many else 84,func():journal_index=k;show_journal_entry(e),"Notiz öffnen","",32 if many else 35)
			rows.append([b])
		journal_index=clampi(journal_index,0,entries.size()-1)
		show_journal_entry(entries[journal_index])
	rows.append([button("Zurück",92,872,1736,82,return_from_journal,"Zum Rätsel zurück" if journal_origin=="challenge" else "Zum Raum zurück","",38)])
	bottom_bar()
	rows_focus(rows)
	initial_focus(rows[journal_index if not entries.is_empty() else 0][0])

func show_journal_entry(e:Dictionary) -> void:
	journal_title.text=str(e.title)
	journal_text.text=str(e.text)
	journal_text.add_theme_font_size_override("font_size",30 if journal_text.text.length()>270 else (32 if journal_text.text.length()>255 else 36))

func return_from_journal() -> void:
	if journal_origin=="challenge":
		feedback_text=journal_saved_feedback
		show_modal("challenge")
		challenge_answer=journal_saved_answer.duplicate(true) if journal_saved_answer is Array else journal_saved_answer
		refresh_stage_controls()
	else:show_room()

func refresh_stage_controls() -> void:
	if challenge_data.mode in ["sequence","audio","code","word"]:
		update_challenge_text()
	elif challenge_data.mode in ["combine","use_item"]:
		update_item_selection()
	elif challenge_data.mode in ADVENTURE_RULES.MODES:
		if is_instance_valid(puzzle_board):puzzle_board.update_values(challenge_answer)
		update_adventure_status()
	elif challenge_data.mode in ["mirrors","circuit","lamps","maze","sokoban","sliding","balance"]:
		if is_instance_valid(puzzle_board):puzzle_board.update_values(challenge_answer)
		update_board_status()
	elif challenge_data.mode in ["dials","switches","grid","matrix","nonogram","lightsout","gears"]:
		for i in range(challenge_buttons.size()):refresh_stage_control(i)

func update_challenge_text() -> void:
	if not is_instance_valid(selection_label):return
	if challenge_data.mode in ["sequence","audio"]:
		var parts:Array[String]=[]
		for v in challenge_answer:parts.append(str(v))
		while parts.size()<challenge_data.solution.size():parts.append("—")
		selection_label.text="   /   ".join(parts)
	elif challenge_data.mode in ["code","word"]:
		selection_label.text=str(challenge_answer)+"  "+"— ".repeat(str(challenge_data.solution).length()-str(challenge_answer).length())

func choose_stage_symbol(v:String) -> void:
	var arr:Array=challenge_answer
	if arr.size()>=challenge_data.solution.size():arr.clear()
	if bool(challenge_data.get("unique",false)) and v in arr:
		if is_instance_valid(challenge_notice):challenge_notice.text="Dieses Zeichen wurde bereits gewählt."
		sound("fail")
		return
	arr.append(v)
	update_challenge_text()

func choose_stage_digit(v:String) -> void:
	if str(challenge_answer).length()>=str(challenge_data.solution).length():challenge_answer=""
	challenge_answer=str(challenge_answer)+v
	update_challenge_text()

func clear_stage() -> void:
	challenge_answer="" if challenge_data.mode in ["code","word"] else []
	update_challenge_text()

func refresh_stage_control(i:int) -> void:
	if challenge_data.mode=="gears":
		challenge_buttons[i].text="ABCD".substr(i,1)+": "+DIRECTION_NAMES[int(challenge_answer[i])]
		gear_views[i].turn_to(int(challenge_answer[i]),false)
	elif challenge_data.mode=="dials":
		var dial:Dictionary=challenge_data.dials[i]
		challenge_buttons[i].text=str(dial.label)+"\n"+str(dial.options[challenge_answer[i]])
	elif challenge_data.mode=="matrix":
		challenge_buttons[i].text="—" if int(challenge_answer[i])==0 else str(challenge_answer[i])
		challenge_buttons[i].add_theme_color_override("font_color",GOLD)
	elif challenge_data.mode in ["nonogram","lightsout"]:
		challenge_buttons[i].text=("■" if challenge_answer[i]==1 else "·")
		challenge_buttons[i].add_theme_color_override("font_color",GOLD if challenge_answer[i]==1 else MUTED)
		challenge_buttons[i].add_theme_stylebox_override("normal",box_style(Color("#72542f") if challenge_answer[i]==1 else Color("#182637"),GOLD if challenge_answer[i]==1 else LINE,3,14))
	else:
		challenge_buttons[i].text=str(challenge_data.options[i])+": "+("AN" if challenge_answer[i]==1 else "AUS")
		challenge_buttons[i].add_theme_color_override("font_color",GOLD if challenge_answer[i]==1 else PAPER)
		if challenge_data.mode=="grid":
			challenge_buttons[i].add_theme_stylebox_override("normal",box_style(Color("#72542f") if challenge_answer[i]==1 else Color("#182637"),GOLD if challenge_answer[i]==1 else LINE,3,14))

func change_stage_control(i:int) -> void:
	if challenge_data.mode=="balance":
		challenge_answer[i]=(int(challenge_answer[i])+1)%challenge_data.weights.size()
		refresh_movement_board()
		sound("gear")
		return
	if challenge_data.mode in ["mirrors","circuit","lamps"]:
		challenge_answer[i]=(int(challenge_answer[i])+1)%(4 if challenge_data.mode=="circuit" else 2)
		puzzle_board.update_values(challenge_answer)
		update_board_status()
		sound("gear" if challenge_data.mode!="lamps" else "click")
		return
	if challenge_data.mode=="gears":
		challenge_answer[i]=(int(challenge_answer[i])+1)%4
		challenge_buttons[i].text="ABCD".substr(i,1)+": "+DIRECTION_NAMES[int(challenge_answer[i])]
		gear_views[i].turn_to(int(challenge_answer[i]))
		sound("gear")
		return
	elif challenge_data.mode=="dials":
		challenge_answer[i]=(int(challenge_answer[i])+1)%challenge_data.dials[i].options.size()
	elif challenge_data.mode=="matrix":
		challenge_answer[i]=(int(challenge_answer[i])+1)%(int(challenge_data.get("size",4))+1)
	elif challenge_data.mode=="lightsout":
		var row=floori(i/4.0)
		var col=i%4
		for pos in [Vector2i(row,col),Vector2i(row-1,col),Vector2i(row+1,col),Vector2i(row,col-1),Vector2i(row,col+1)]:
			if pos.x>=0 and pos.x<4 and pos.y>=0 and pos.y<4:
				var at=pos.x*4+pos.y
				challenge_answer[at]=1-int(challenge_answer[at])
				refresh_stage_control(at)
		return
	else:
		challenge_answer[i]=1-int(challenge_answer[i])
	refresh_stage_control(i)

func submit_stage() -> void:
	var r=model.solve_stage(str(challenge_data.id),challenge_answer)
	if not r.ok and r.view=="challenge":
		feedback_text=str(r.message)
		feedback_color=Color("#f0ad91")
		if is_instance_valid(challenge_notice):
			challenge_notice.text=feedback_text
			challenge_notice.add_theme_color_override("font_color",feedback_color)
		sound(str(r.sound))
		store_game()
		return
	apply_result(r)

func choose_stage_answer(v:String) -> void:
	challenge_answer=v
	submit_stage()

func show_stage(kind:String) -> void:
	challenge_data=model.hotspot(str(model.w.last_hotspot))
	var h=challenge_data
	if h.is_empty():
		show_room()
		return
	var title=str(h.label)
	var rows:Array=[]
	if kind=="stage_detail" or kind=="stage_locked":
		var locked=kind=="stage_locked"
		var text=str(feedback_text) if locked else str(h.get("text",h.get("success","Gelöst!")))
		var subtitle="Noch nicht zugänglich" if locked else ("Hinweis gefunden" if h.type=="clue" else "Rätsel gelöst")
		modal_base(title,subtitle)
		var detail_art=prop(model.current_art(),92,330,626,352)
		detail_art.texture=close_up(detail_art.texture,h)
		var detail=label(text,760,266,1068,570,36 if str(text).length()>200 else 41)
		if not locked and h.get("effect","")=="uv":
			detail_art.modulate=Color(.42,.32,.92)
			var glow=panel(92,330,626,352,Color(.16,.06,.6,.23),Color("#baa4ff"),16)
			glow.z_index=2
			detail.modulate.a=0.0
			var t=screen.create_tween()
			t.tween_property(detail,"modulate:a",1.0,.7)
		elif not locked and h.get("effect","")=="lift":
			detail_art.modulate=Color(.66,.66,.66)
			screen.create_tween().tween_property(detail_art,"modulate",Color.WHITE,.65)
		rows=[[close_button()]]
	else:
		modal_base(title,str(h.instruction))
		challenge_buttons.clear()
		match str(h.mode):
			"hidden","geartrain","pipes","timing":
				challenge_answer=model.puzzle_draft(h)
				adventure_history.clear()
				puzzle_board=ADVENTURE_VIEW.new()
				puzzle_board.mouse_filter=Control.MOUSE_FILTER_IGNORE
				puzzle_board.z_index=2
				place(puzzle_board,92,252,850,568)
				puzzle_board.setup(h,challenge_answer)
				var guide=""
				match str(h.mode):
					"hidden":guide="Finde die richtige Reihenfolge mit der Notiz. Wähle drei Fächer."
					"geartrain":guide="A = "+str(h.anchor)+" Zähne. Jedes Rad einmal. Sollübersetzung "+str(h.ratio[0])+":"+str(h.ratio[1])+"."
					"pipes":guide="L/R: ganzer Zufluss links/rechts. Teilen: Hälfte je Seite, ungerader Rest rechts."
					"timing":guide="Jede Wahl ist ein Takt. A/B/C schalten um; Warten hält den Zustand."
				label(guide,990,255,838,125,36)
				board_status=label("",990,382,838,72,32,GOLD)
				var n=9 if h.mode=="hidden" else (4 if h.mode=="timing" else 6)
				var cols=3 if h.mode!="timing" else 2
				var bw=271 if cols==3 else 412
				var step=281 if cols==3 else 426
				var bh=56 if h.mode=="hidden" else 72
				var ystep=60 if h.mode=="hidden" else 80
				for i in range(n):
					var v=i
					var b=button("",990+(i%cols)*step,458+floori(i/float(cols))*ystep,bw,bh,func():adventure_action(v),"Mechanismus bedienen","",32)
					b.set_meta("adventure_action",v)
					challenge_buttons.append(b)
				for i in range(0,n,cols):rows.append(challenge_buttons.slice(i,i+cols))
				rows.append([button("Zug zurück",990,640,412,64,undo_adventure,"Letzte Eingabe zurücknehmen","",34),button("Neu",1416,640,412,64,reset_adventure,"Prüfstand zurücksetzen","",34)])
				rows.append([button("Prüfen",990,711,838,65,submit_stage,"Mechanismus prüfen","",38)])
				update_adventure_status()
			"maze","sokoban","sliding","balance":
				challenge_answer=model.puzzle_draft(h)
				puzzle_board=MOVEMENT_VIEW.new()
				puzzle_board.mouse_filter=Control.MOUSE_FILTER_IGNORE
				puzzle_board.z_index=2
				place(puzzle_board,92,252,850,568)
				puzzle_board.setup(h,challenge_answer)
				if h.mode=="balance":
					label("A–F wählen. Jedes Gewicht genau einmal.",990,257,838,96,36)
					label(str(h.rule_text),990,353,838,98,36,GOLD)
					board_status=label("",990,454,838,55,31,PAPER)
					for i in range(6):
						var n=i
						var b=button("",990+(i%3)*281,516+floori(i/3.0)*82,271,72,func():change_stage_control(n),"Gewicht "+ "ABCDEF".substr(i,1)+" ändern","",34)
						challenge_buttons.append(b)
					rows.append(challenge_buttons.slice(0,3))
					rows.append(challenge_buttons.slice(3,6))
					rows.append([button("Prüfen",990,691,838,79,submit_stage,"Waage prüfen","",41)])
				else:
					var guide="● = Figur · A/B = Schlüssel & Tore. Erreiche E mit beiden Schlüsseln."
					if h.mode=="sokoban":guide="● = Figur · Gold = Ziel. Schiebe Kisten, ziehe sie nicht."
					if h.mode=="sliding":guide="Verschiebe das freie Feld. Richtig liegende Steine sind türkis."
					label(guide,990,258,838,132,36)
					board_status=label("",990,393,838,55,32,GOLD)
					var moves=["U","R","L","D"]
					var names=["↑ Hoch","→ Rechts","← Links","↓ Runter"]
					for i in range(4):
						var v=str(moves[i])
						var b=button(names[i],990+(i%2)*426,456+floori(i/2.0)*83,412,74,func():move_board(v),"Schritt "+names[i],"",36)
						b.set_meta("move_dir",v)
						challenge_buttons.append(b)
					rows.append(challenge_buttons.slice(0,2))
					rows.append(challenge_buttons.slice(2,4))
					rows.append([button("Zug zurück",990,622,412,66,undo_board,"Letzten Zug rückgängig machen","",34),button("Raster neu",1416,622,412,66,reset_board,"Nur das Raster zurücksetzen","",34)])
					rows.append([button("Prüfen",990,703,838,67,submit_stage,"Rätsel prüfen","",38)])
				update_board_status()
			"mirrors","circuit","lamps":
				challenge_answer=h.initial.duplicate(true)
				puzzle_board=BOARD_VIEW.new()
				puzzle_board.mouse_filter=Control.MOUSE_FILTER_IGNORE
				puzzle_board.z_index=2
				place(puzzle_board,92,252,850,568)
				puzzle_board.setup(h,challenge_answer)
				var positions:Array[Vector2i]=[]
				if h.mode=="circuit":
					for i in range(h.tiles.size()):positions.append(Vector2i(i%int(h.width),floori(i/float(h.width))))
				else:positions=PUZZLE_RULES.points(h.mirrors if h.mode=="mirrors" else h.lamps)
				var grid_rows:Dictionary={}
				for i in range(positions.size()):
					var r:Rect2=puzzle_board.control_rect(positions[i])
					var n=i
					var b=button("",92+r.position.x,252+r.position.y,r.size.x,r.size.y,func():change_stage_control(n),"Leitung drehen" if h.mode=="circuit" else ("Spiegel drehen" if h.mode=="mirrors" else "Lampe umschalten"),"",30)
					b.add_theme_stylebox_override("normal",box_style(Color.TRANSPARENT,Color.TRANSPARENT,0,8))
					b.add_theme_stylebox_override("hover",box_style(Color(1,1,1,.08),GOLD,3,8))
					b.add_theme_stylebox_override("pressed",box_style(Color(1,1,1,.1),GOLD,3,8))
					challenge_buttons.append(b)
					if not grid_rows.has(positions[i].y):grid_rows[positions[i].y]=[]
					grid_rows[positions[i].y].append(b)
				for y in range(int(h.height)):
					if grid_rows.has(y):rows.append(grid_rows[y])
				var guide="Q = Quelle · E = Empfänger.\nWähle einen Spiegel mit dem Steuerkreuz und drehe ihn mit OK. Der Strahl folgt sofort der neuen Richtung."
				if h.mode=="circuit":guide="Q = Quelle · E = Empfänger.\nDrehe die Leitungsfelder mit OK. Alle Teile müssen Strom führen; offene Enden sind verboten."
				if h.mode=="lamps":guide="Gelber Sensor = Licht nötig.\nRoter Sensor = Schatten nötig.\nSchalte Lampen mit OK um; Wände blockieren das Licht."
				label(guide,990,258,838,225,37)
				board_status=label("",990,485,838,75,36,GOLD)
				update_board_status()
				rows.append([button("Prüfen",990,575,838,105,submit_stage,"Schaltung prüfen","",42)])
			"audio":
				challenge_answer=[]
				audition_only=false
				panel(92,252,1736,94,Color("#253549"),LINE)
				selection_label=label("",106,258,1708,82,41,GOLD,true)
				update_challenge_text()
				puzzle_board=BOARD_VIEW.new()
				puzzle_board.mouse_filter=Control.MOUSE_FILTER_IGNORE
				puzzle_board.z_index=2
				place(puzzle_board,92,355,850,245)
				puzzle_board.setup(h,challenge_answer)
				var play=button("Signal abspielen",990,355,838,96,func():play_signal(h.solution),"Tonfolge abspielen","",40)
				audition_button=button("Probehören: AUS",990,466,838,96,toggle_audition,"Probehören umschalten","",39)
				rows.append([play,audition_button])
				var tone_row:Array=[]
				for i in range(4):
					var v=str(h.options[i])
					tone_row.append(button("Ton "+v,92+i*440,613,416,78,func():pick_tone(v),"Ton "+v+" anhören / wählen","",40))
				rows.append(tone_row)
				rows.append([button("Löschen",92,705,856,76,clear_stage,"Eingabe löschen","",38),button("Prüfen",972,705,856,76,submit_stage,"Tonfolge prüfen","",38)])
			"reveal":
				challenge_answer=""
				panel(92,252,1000,414,Color("#121f2a"),GOLD,20)
				reveal_art=null
				if h.has("object"):
					reveal_art=prop(str(h.object.art),140,273,350,350)
					reveal_art.hide()
					reveal_description=label(str(h.reveal_text),518,300,540,310,40,GOLD,true)
				else:reveal_description=label(str(h.reveal_text),132,300,920,310,46,GOLD,true)
				reveal_description.hide()
				reveal_cover=prop(str(h.cover_art),106,266,972,386)
				reveal_cover.z_index=5
				reveal_cover.set_meta("decorative_background",true)
				reveal_open=button(str(h.cover_label),1130,310,698,116,reveal_hidden,"Abdeckung bewegen","",43)
				reveal_take=button("Aufheben",1130,474,698,116,collect_hidden,"Fund aufnehmen","",43)
				reveal_take.disabled=true
				rows=[[reveal_open]]
			"combine","use_item":
				challenge_answer=[] if h.mode=="combine" else ""
				item_buttons.clear()
				panel(92,252,1736,94,Color("#253549"),LINE)
				selection_label=label("",106,258,1708,82,39,GOLD,true)
				for i in range(model.physical_items().size()):
					var item=model.physical_items()[i]
					var id=str(item.id)
					var b=button(str(item.name),92+(i%2)*880,365+floori(i/2.0)*105,856,90,func():select_inventory_item(id),"Gegenstand auswählen",str(item.get("art","")),42)
					b.set_meta("object_id",id)
					item_buttons.append(b)
				for i in range(0,item_buttons.size(),2):rows.append(item_buttons.slice(i,i+2))
				var verb="Kombinieren" if h.mode=="combine" else "Benutzen"
				rows.append([button(verb,92,581,1736,90,submit_stage,verb,"",40)])
				update_item_selection()
			"gears":
				challenge_answer=[0,0,0,0]
				gear_views.clear()
				for i in range(4):
					var x=92+i*440
					var g=GEAR_VIEW.new()
					g.mouse_filter=Control.MOUSE_FILTER_IGNORE
					place(g,x+70,260,276,248)
					gear_views.append(g)
					var n=i
					challenge_buttons.append(button("ABCD".substr(i,1)+": Norden",x,518,416,82,func():change_stage_control(n),"Zeiger um 90 Grad drehen","",38))
				rows.append(challenge_buttons.duplicate())
				rows.append([button("Prüfen",92,612,1736,76,submit_stage,"Zeigerstellung prüfen","",40)])
			"sequence","code":
				challenge_answer=[] if h.mode=="sequence" else ""
				panel(92,252,1736,94,Color("#253549"),LINE)
				selection_label=label("",106,258,1708,82,36 if h.mode=="sequence" and h.solution.size()>4 else 43,GOLD,true)
				update_challenge_text()
				if h.mode=="sequence":
					var picks:Array=[]
					var cols=4 if h.options.size()>6 else (3 if h.options.size()>4 else 2)
					var step=440 if cols==4 else (584 if cols==3 else 880)
					var width=416 if cols==4 else (568 if cols==3 else 856)
					for i in range(h.options.size()):
						var v=str(h.options[i])
						picks.append(button(v,92+(i%cols)*step,365+floori(i/float(cols))*105,width,90,func():choose_stage_symbol(v),v+" wählen","",42))
					for i in range(0,picks.size(),cols):rows.append(picks.slice(i,i+cols))
				else:
					var digits:Array=[]
					for i in range(10):
						var v=str((i+1)%10)
						digits.append(button(v,92+(i%5)*350,365+floori(i/5.0)*105,336,90,func():choose_stage_digit(v),v+" eingeben","",46))
					rows=[digits.slice(0,5),digits.slice(5,10)]
				var erase=button("Löschen",92,581,856,90,clear_stage,"Eingabe löschen","",40)
				var check=button("Prüfen",972,581,856,90,submit_stage,"Rätsel prüfen","",40)
				rows.append([erase,check])
			"word":
				challenge_answer=""
				panel(92,252,1736,94,Color("#253549"),LINE)
				selection_label=label("",106,258,1708,82,46,GOLD,true)
				update_challenge_text()
				var alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ"
				var keys:Array=[]
				for i in range(26):
					var v=alphabet.substr(i,1)
					keys.append(button(v,92+(i%7)*249,355+floori(i/7.0)*83,232,72,func():choose_stage_digit(v),v+" eingeben","",38))
				for i in range(0,keys.size(),7):rows.append(keys.slice(i,i+7))
				rows.append([button("Löschen",92,691,856,77,clear_stage,"Eingabe löschen","",38),button("Prüfen",972,691,856,77,submit_stage,"Rätsel prüfen","",38)])
			"nonogram","lightsout":
				var nono=h.mode=="nonogram"
				var size=5 if nono else 4
				challenge_answer=h.initial.duplicate(true) if not nono else []
				if nono:
					for i in range(25):challenge_answer.append(0)
				for col in range(size):
					if nono:
						var clue:Array[String]=[]
						for n in h.cols[col]:clue.append(str(int(n)))
						label(" ".join(clue),238+col*136,250,122,58,33,GOLD,true)
				for row in range(size):
					var br:Array=[]
					if nono:
						var clue:Array[String]=[]
						for n in h.rows[row]:clue.append(str(int(n)))
						label(" ".join(clue),92,320+row*102,134,90,34,GOLD,true)
					for col in range(size):
						var i=row*size+col
						var x=238+col*136 if nono else 92+col*206
						var y=320+row*102 if nono else 260+row*126
						var b=button("·",x,y,122 if nono else 190,90 if nono else 112,func():change_stage_control(i),"Feld ändern","",44)
						challenge_buttons.append(b)
						br.append(b)
					rows.append(br)
				refresh_stage_controls()
				label("Zahlen am Rand zeigen die Längen zusammenhängender gefüllter Gruppen. Zwischen Gruppen liegt mindestens ein leeres Feld." if nono else "Ein Tastendruck schaltet dieses Feld und bis zu vier Nachbarfelder um. Ziel: Alle Felder dunkel.",990,268,838,265,38)
				rows.append([button("Prüfen",990,575,838,105,submit_stage,"Muster prüfen","",42)])
			"dials":
				challenge_answer=[]
				var four=h.dials.size()>3
				for i in range(h.dials.size()):
					challenge_answer.append(0)
					var d:Dictionary=h.dials[i]
					var k=i
					challenge_buttons.append(button(str(d.label)+"\n"+str(d.options[0]),92+(i%2)*880 if four else 92+i*584,270+floori(i/2.0)*146 if four else 290,856 if four else 568,128 if four else 240,func():change_stage_control(k),str(d.label)+" ändern","",42))
				if four:rows=[challenge_buttons.slice(0,2),challenge_buttons.slice(2,4)]
				else:rows=[challenge_buttons.duplicate()]
				rows.append([button("Prüfen",92,581,1736,90,submit_stage,"Einstellungen prüfen","",42)])
			"switches","grid":
				challenge_answer=[]
				var grid=h.mode=="grid"
				var cols=3 if grid or h.options.size()>4 else 2
				var width=568 if cols==3 else 856
				var step=584 if cols==3 else 880
				var height=92 if grid else 124
				var ystep=105 if grid else 142
				for i in range(h.options.size()):
					challenge_answer.append(0)
					var k=i
					var v=str(h.options[i])
					challenge_buttons.append(button(v+": AUS",92+(i%cols)*step,255+floori(i/float(cols))*ystep,width,height,func():change_stage_control(k),v+" umschalten","",40))
				for i in range(0,challenge_buttons.size(),cols):rows.append(challenge_buttons.slice(i,i+cols))
				rows.append([button("Prüfen",92,581,1736,90,submit_stage,"Schalter prüfen","",42)])
			"matrix":
				challenge_answer=[]
				var k=0
				var size=int(h.get("size",4))
				var br=int(h.get("block_rows",2))
				var bc=int(h.get("block_cols",2))
				var big=size>4
				var bw=122 if big else 190
				var bh=82 if big else 112
				var sx=136 if big else 206
				var sy=92 if big else 126
				for row in range(size):
					var row_buttons:Array=[]
					for col in range(size):
						var value=int(h.cells[row*size+col])
						var x=92+col*sx+floori(col/float(bc))*14
						var y=260+row*sy+floori(row/float(br))*14
						if value==0:
							var n=k
							k+=1
							challenge_answer.append(0)
							var b=button("—",x,y,bw,bh,func():change_stage_control(n),"Zahl ändern","",42 if big else 52)
							challenge_buttons.append(b)
							row_buttons.append(b)
						else:
							panel(x,y,bw,bh,Color("#344354"),LINE,10)
							label(str(value),x+4,y+4,bw-8,bh-8,42 if big else 52,MUTED,true)
					if not row_buttons.is_empty():rows.append(row_buttons)
				label("OK auf einem freien Feld wechselt die Zahl. Feste Zahlen sind grau. Die Abstände markieren die Blöcke.",990,260,838,280,40)
				rows.append([button("Prüfen",990,575,838,105,submit_stage,"Matrix prüfen","",42)])
			"choice":
				var picks:Array=[]
				for i in range(h.options.size()):
					var v=str(h.options[i])
					picks.append(button(v,92+(i%2)*880,270+floori(i/2.0)*188,856,164,func():choose_stage_answer(v),v+" wählen","",52))
				for i in range(0,picks.size(),2):rows.append(picks.slice(i,i+2))
		var movement=h.mode in (["maze","sokoban","sliding","balance"]+ADVENTURE_RULES.MODES)
		var side=h.mode in ["matrix","lightsout","nonogram","mirrors","circuit","lamps"] or movement
		challenge_notice=label(feedback_text,990 if side else 92,790 if h.mode=="audio" or movement else (783 if h.mode=="word" else 700),838 if side else 1736,72 if movement else (70 if h.mode=="audio" else (76 if h.mode=="word" else 140)),30 if movement else (34 if h.mode=="word" else 36),feedback_color)
		rows.append([button("Notizen",92,872,856,82,func():show_journal("challenge"),"Notizbuch öffnen","",38),button("Zurück",972,872,856,82,show_room,"Zum Raum zurück","",38)])
	rows_focus(rows)
	if not rows.is_empty():initial_focus(rows[0][0])

func show_win() -> void:
	start_screen("win")
	var drift=TextureRect.new()
	var path=ART+model.current_art()+".webp"
	if not ResourceLoader.exists(path):path=ART+"room.webp"
	drift.texture=load(path)
	drift.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	drift.stretch_mode=TextureRect.STRETCH_SCALE
	drift.mouse_filter=Control.MOUSE_FILTER_IGNORE
	drift.set_meta("decorative_background",true)
	drift.size=Vector2(1920,1080)
	drift.pivot_offset=Vector2(960,540)
	drift.z_index=-9
	drift.scale=Vector2(1.25,1.25)
	screen.add_child(drift)
	var dt=drift.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	dt.tween_property(drift,"scale",Vector2(1.04,1.04),7.0)
	dt.parallel().tween_property(drift,"position",Vector2(-40,10),7.0)
	for k in range(3):
		var fx=CPUParticles2D.new()
		fx.position=Vector2(360+k*600,-20)
		fx.z_index=2
		fx.amount=40
		fx.lifetime=3.5
		fx.emission_shape=CPUParticles2D.EMISSION_SHAPE_RECTANGLE
		fx.emission_rect_extents=Vector2(300,10)
		fx.direction=Vector2(0,1)
		fx.spread=25.0
		fx.initial_velocity_min=80.0
		fx.initial_velocity_max=180.0
		fx.gravity=Vector2(0,40)
		fx.scale_amount_min=3.0
		fx.scale_amount_max=6.0
		fx.color=Color(1,.84,.45,.8)
		fx.one_shot=true
		fx.explosiveness=0.3
		screen.add_child(fx)
		fx.emitting=true
	shade(Color(0.02,0.04,0.06,0.7))
	panel(208,70,1504,898,INK,GOLD,24)
	label("ENTKOMMEN!",260,126,1400,150,92,GOLD,true)
	label(str(model.room.victory),260,282,1400,198,44,PAPER,true)
	var time_part="Ohne Zeitwertung" if model.mode()=="relaxed" else "Zeit: "+model.time_text()
	label(model.mode_name()+" · "+time_part+" · Tipps: "+str(model.w.hints)+" · Fehler: "+str(model.w.attempts),260,492,1400,72,36,MUTED,true)
	var best="Keine Zeitwertung" if model.mode()=="relaxed" else ("Neue Bestzeit: " if model.latest_best else "Bestzeit: ")+model.profile.best_text(str(model.room.id),model.mode())
	label(best,260,570,1400,74,45,GOLD,true)
	var award_text="Erfolge: "+str(model.earned_count())+" / "+str(model.achievements().size())
	if not model.latest_awards.is_empty():award_text=str(model.latest_awards.size())+" neue Erfolge · "+str(model.latest_awards[0].title)
	label(award_text,260,653,1400,76,35,GOLD,true)
	var a=button("Erneut spielen",260,770,450,110,func():show_modes(str(model.room.id),"win"),"Spielmodus wählen","",38)
	var c=button("Erfolge",735,770,450,110,func():show_profile("awards","win",0),"Erfolge ansehen","",38)
	var next_id=str(model.room.get("story_next",""))
	var b:Button
	if not next_id.is_empty():
		b=button("Nächstes Kapitel",1210,770,450,110,func():open_story_chapter(next_id),"Kampagne fortsetzen","",38)
	elif model.room.get("story",0):
		b=button("Kampagne",1210,770,450,110,func():show_story("win"),"Kampagne ansehen","",38)
	else:b=button("Weitere Räume",1210,770,450,110,func():show_chapters("win"),"Raum auswählen","",38)
	bottom_bar()
	row_focus([a,c,b])
	initial_focus(b)

func update_board_status() -> void:
	if not is_instance_valid(board_status):return
	var h=challenge_data
	match str(h.mode):
		"maze","sokoban","sliding":
			var result=MOVEMENT_RULES.evaluate(h,challenge_answer)
			var status=""
			if h.mode=="maze":status="Schlüssel %d / 2"%[(1 if result.keys&1 else 0)+(1 if result.keys&2 else 0)]
			elif h.mode=="sokoban":status="Kisten %d / %d"%[result.placed,result.boxes.size()]
			else:status="Richtige Steine %d / %d"%[result.correct,h.initial.size()-1]
			board_status.text="%d Züge · %s"%[challenge_answer.size(),status]
			board_status.add_theme_color_override("font_color",Color("#79ded5") if result.ok else GOLD)
		"balance":
			var result=MOVEMENT_RULES.balance(h,challenge_answer)
			board_status.text="Gewichte %d/6 · Gleichungen %d/3"%[result.used,result.correct]
			board_status.add_theme_color_override("font_color",Color("#79ded5") if result.ok else GOLD)
			for i in range(challenge_buttons.size()):
				challenge_buttons[i].text="ABCDEF".substr(i,1)+": "+str(result.values[i])
		"mirrors":
			board_status.text="Empfänger: "+("Licht angekommen!" if PUZZLE_RULES.trace(h,challenge_answer).ok else "Kein Licht")
		"circuit":
			var result=PUZZLE_RULES.circuit(h,challenge_answer)
			board_status.text="Unter Spannung: %d / %d Felder"%[result.active.size(),h.tiles.size()]
		"lamps":
			var count=0
			for v in challenge_answer:count+=int(v)
			board_status.text="Lampen: %d / %d an"%[count,int(h.count)]

func make_tone(freq:float) -> AudioStreamWAV:
	var stream=AudioStreamWAV.new()
	stream.format=AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate=22050
	var count=int(stream.mix_rate*.36)
	var samples=PackedByteArray()
	samples.resize(count*2)
	for i in range(count):
		var t=i/float(stream.mix_rate)
		var envelope=minf(1.0,minf(t/.02,(.36-t)/.045))
		var amplitude=sin(TAU*freq*t)+.17*sin(TAU*freq*2*t)
		samples.encode_s16(i*2,int(amplitude*envelope*15000))
	stream.data=samples
	return stream

func stop_signal() -> void:
	signal_epoch+=1
	if is_instance_valid(tone_player):tone_player.stop()
	if is_instance_valid(ambience):ambience.volume_db=-5
	if is_instance_valid(puzzle_board) and puzzle_board.h.get("mode","")=="audio":
		puzzle_board.shown_tone=-1
		puzzle_board.queue_redraw()

func play_signal(sequence:Array) -> void:
	stop_signal()
	var epoch=signal_epoch
	ambience.volume_db=-22
	for v in sequence:
		if epoch!=signal_epoch or not is_instance_valid(puzzle_board):return
		var index="ABCD".find(str(v))
		if index<0:continue
		puzzle_board.shown_tone=index
		puzzle_board.queue_redraw()
		if model.effects_enabled:
			tone_player.stream=tone_streams[index]
			tone_player.play()
		await get_tree().create_timer(.42).timeout
		if epoch!=signal_epoch or not is_instance_valid(puzzle_board):return
		puzzle_board.shown_tone=-1
		puzzle_board.queue_redraw()
		await get_tree().create_timer(.13).timeout
	if epoch==signal_epoch:stop_signal()

func toggle_audition() -> void:
	audition_only=not audition_only
	audition_button.text="Probehören: "+("AN" if audition_only else "AUS")

func pick_tone(v:String) -> void:
	play_signal([v])
	if not audition_only:choose_stage_symbol(v)

func refresh_movement_board() -> void:
	if not is_instance_valid(puzzle_board):return
	puzzle_board.update_values(challenge_answer)
	update_board_status()
	model.set_puzzle_draft(challenge_data,challenge_answer)
	store_game()
	feedback_text=""
	if is_instance_valid(challenge_notice):challenge_notice.text=""

func move_board(dir:String) -> void:
	var next:Array=challenge_answer.duplicate()
	next.append(dir)
	var result=MOVEMENT_RULES.evaluate(challenge_data,next)
	if not result.legal:
		feedback_text="Zug blockiert. Wähle eine andere Richtung."
		if is_instance_valid(challenge_notice):
			challenge_notice.text=feedback_text
			challenge_notice.add_theme_color_override("font_color",Color("#f0ad91"))
		sound("fail")
		return
	challenge_answer=next
	refresh_movement_board()
	sound("slide")

func undo_board() -> void:
	if challenge_answer.is_empty():return
	challenge_answer.pop_back()
	refresh_movement_board()
	sound("slide")

func reset_board() -> void:
	challenge_answer=[]
	refresh_movement_board()

func update_adventure_status() -> void:
	if not is_instance_valid(board_status):return
	var h=challenge_data
	var s=ADVENTURE_RULES.evaluate(h,challenge_answer)
	if not s.legal:return
	var status=""
	match str(h.mode):
		"hidden":
			status="Geöffnete Fächer: "+str(s.count)+" / "+str(h.count)
			for i in range(challenge_buttons.size()):
				var b=challenge_buttons[i]
				var chosen=challenge_answer.find(i)
				b.text=str(i+1)+" "+str(h.motifs[i])+(" ✓" if chosen>=0 else "")
				b.add_theme_stylebox_override("normal",box_style(Color("#264c4c") if chosen>=0 else Color("#182637"),Color("#73ddd2") if chosen>=0 else LINE,3,14))
		"geartrain":
			var g=ADVENTURE_RULES.gcd(int(s.numerator),int(s.denominator))
			status="Paare %d/3 · Räder %d/6 · A %s · Ist %d:%d"%[s.correct,s.used,"✓" if s.anchor_ok else "✕",int(s.numerator)/g,int(s.denominator)/g]
			for i in range(6):challenge_buttons[i].text="ABCDEF".substr(i,1)+": "+str(s.teeth[i])
		"pipes":
			status="Behälter korrekt: %d / 3 · Abfluss: %d"%[int(s.correct)-(1 if int(s.flow[9])==0 else 0),s.flow[9]]
			for i in range(6):challenge_buttons[i].text="ABCDEF".substr(i,1)+": "+["Links","Rechts","Teilen"][int(challenge_answer[i])]
		"timing":
			status="Takt %d/%d · Ziele %d/%d"%[s.masks.size(),h.ticks,s.correct,h.checks.size()]
			if s.overload:status+=" · Überlast!"
			for i in range(4):challenge_buttons[i].text=["A schalten","B schalten","C schalten","Warten"][i]
	board_status.text=status
	board_status.add_theme_color_override("font_color",Color("#79ded5") if s.ok and h.mode!="hidden" else GOLD)

func refresh_adventure() -> void:
	puzzle_board.update_values(challenge_answer)
	update_adventure_status()
	model.set_puzzle_draft(challenge_data,challenge_answer)
	store_game()
	feedback_text=""
	if is_instance_valid(challenge_notice):challenge_notice.text=""

func adventure_action(i:int) -> void:
	var h=challenge_data
	var next:Array=challenge_answer.duplicate()
	if h.mode=="geartrain":next[i]=(int(next[i])+1)%h.teeth.size()
	elif h.mode=="pipes":next[i]=(int(next[i])+1)%3
	else:next.append(i)
	var result=ADVENTURE_RULES.evaluate(h,next)
	if not result.legal:
		if is_instance_valid(challenge_notice):challenge_notice.text="Keine weitere Eingabe möglich. Nimm einen Zug zurück."
		sound("fail")
		return
	adventure_history.append(challenge_answer.duplicate())
	challenge_answer=next
	refresh_adventure()
	sound("gear" if h.mode=="geartrain" else "click")

func undo_adventure() -> void:
	if challenge_data.mode in ["hidden","timing"]:
		if challenge_answer.is_empty():return
		challenge_answer.pop_back()
	elif not adventure_history.is_empty():challenge_answer=adventure_history.back().duplicate()
	else:return
	if not adventure_history.is_empty():adventure_history.pop_back()
	refresh_adventure()

func reset_adventure() -> void:
	adventure_history.clear()
	challenge_answer=ADVENTURE_RULES.initial(challenge_data)
	refresh_adventure()
