extends CanvasLayer
# Weihnachtsgruß von Sarah & Sven – nachgebaut aus der interaktiven Weihnachtskarte (HTML):
# Bild mit 10 funkelnden Sternen zum Entdecken, Stimmen, Schlittenflug, Schneesturm, Brief, Finale.
# Bedienbar mit Finger und Fernbedienung.
signal closed

const DIR := "res://art/gruss/"
const SPOTS := [
	{"id":"moon","x":78,"y":7,"name":"Der Mond","icon":"🌙","text":"Wünsch dir etwas! Der Weihnachtsmond lässt Sterne regnen.","effect":"sparkle","burst":["✦","⭐","✨"],"hint":"Schau in den Nachthimmel zum Mond."},
	{"id":"tree","x":9,"y":18,"name":"Weihnachtsbaum","icon":"🎄","text":"Die Weihnachtslichter gehen an! So viel Glitzer muss sein.","effect":"sparkle","burst":["✨","💡","✦","⭐"],"hint":"Links oben leuchtet die große Tanne."},
	{"id":"house","x":86,"y":28,"name":"Weihnachtsdorf","icon":"🏠","text":"Drinnen knistert der Kamin. Macht es euch gemütlich!","effect":"fire","burst":["✨","🕯️","💛"],"hint":"Rechts oben stehen die verschneiten Häuschen."},
	{"id":"santa","x":13,"y":54,"name":"Weihnachtsmann","icon":"🎅","text":"Ho ho ho! Frohe Weihnachten! Und denkt daran: Weihnachtsplätzchen gehen immer. Das ist Nordpol-Gesetz!","voice":"santa","burst":["🎄","⭐","✨"],"hint":"Der Weihnachtsmann winkt euch links zu."},
	{"id":"sven","x":34,"y":58,"name":"Sven","icon":"❤️","text":"Moin, ihr Lieben! Wir wünschen euch ein ganz tolles Weihnachtsfest. Lasst es euch gutgehen!","voice":"sven","burst":["❤️","✨","💙"],"hint":"Sven trägt den karierten roten Schal."},
	{"id":"sarah","x":64,"y":59,"name":"Sarah","icon":"💕","text":"Frohe Weihnachten, ihr Lieben! Wir wünschen euch ganz viel Liebe, Glück, Gesundheit und viele schöne gemeinsame Momente.","voice":"sarah","burst":["💕","💖","✨"],"hint":"Sarah hat die blonde Mähne und den hellen Schal."},
	{"id":"rudolph","x":86,"y":54,"name":"Rudolph","icon":"🦌","text":"Rudolph meldet sich zum Dienst! Nase an, Schlitten startklar! Los geht's!","voice":"rudolph","effect":"bells","burst":["🔴","✨","⭐"],"hint":"Such die rote Rentiernase."},
	{"id":"deer","x":92,"y":77,"name":"Kleines Rentier","icon":"🦌","text":"Huch! Hat jemand meine Möhren gesehen? Frohe Weihnachten!","voice":"deer","burst":["🥕","💛","✨"],"hint":"Neben Rudolph wartet sein kleiner Freund."},
	{"id":"candy","x":12,"y":88,"name":"Zuckerstange","icon":"🍬","text":"Zuckerstangen-Notvorrat entdeckt! Aber psst, das bleibt unter uns!","voice":"elf","burst":["🍬","🍭","✨"],"hint":"Links unten steckt eine Zuckerstange im Schnee."},
	{"id":"gift","x":43,"y":87,"name":"Euer Geschenk","icon":"🎁","text":"Ein ganz persönlicher Weihnachtsgruß von Sarah und Sven.","voice":"gift","effect":"unwrap","burst":["🎁","❤️","✨"],"hint":"Das große rot-goldene Geschenk wartet ganz vorn."},
]
const LETTER := "Wir wünschen euch und euren Liebsten ein wunderschönes Weihnachtsfest voller Liebe, Gesundheit und Glück. Genießt die gemeinsame Zeit, lasst euch reich beschenken und kommt gut ins neue Jahr!"
const CREAM := Color("#fff0d2")
const GOLD := Color("#ffda8b")

var root_c: Control
var scene: Control          # Bildfläche (Hotspots, Schnee, Effekte relativ dazu)
var art_rect := Rect2(34,104,768,576)
var spot_buttons := {}
var found := {}
var glows := {}
var flakes: Array = []
var clock := 0.0
var storm_until := -1.0
var hinted := ""
var hint_until := -1.0
var muted := false
var voice := AudioStreamPlayer.new()
var effect := AudioStreamPlayer.new()
var last_sound: Dictionary = {}
var msg_icon: Label
var msg_name: Label
var msg_text: Label
var count_label: Label
var note_label: Label
var progress: HBoxContainer
var finale_btn: Button
var sound_btn: Button
var hint_btn: Button
var letter: PanelContainer
var first_button: Button

func _ready() -> void:
	layer=80
	add_child(voice); add_child(effect)
	root_c=Control.new()
	root_c.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(root_c)
	root_c.draw.connect(_paint_bg)
	# Überschrift
	var orn=lbl("✦  ❄  ✦",14,GOLD); orn.position=Vector2(120,14); root_c.add_child(orn)
	var h=lbl("Frohe Weihnachten!",40,Color("#ffedc5")); h.position=Vector2(120,30)
	h.add_theme_color_override("font_outline_color",Color("#392613")); h.add_theme_constant_override("outline_size",6)
	root_c.add_child(h)
	var from=lbl("wünschen euch Sarah & Sven",22,Color("#ffdf9e")); from.position=Vector2(530,46); root_c.add_child(from)
	# Bild mit Goldrahmen
	var frame=Panel.new()
	var fs=StyleBoxFlat.new(); fs.bg_color=Color("#d9af66"); fs.set_corner_radius_all(18); fs.border_color=Color("#714b33"); fs.set_border_width_all(2)
	frame.add_theme_stylebox_override("panel",fs)
	frame.position=art_rect.position-Vector2(7,7); frame.size=art_rect.size+Vector2(14,14)
	frame.mouse_filter=Control.MOUSE_FILTER_IGNORE
	root_c.add_child(frame)
	var art=TextureRect.new()
	art.texture=load(DIR+"bild.webp")
	art.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	art.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_COVERED
	art.position=art_rect.position; art.size=art_rect.size
	art.mouse_filter=Control.MOUSE_FILTER_IGNORE
	root_c.add_child(art)
	scene=Control.new()
	scene.position=art_rect.position; scene.size=art_rect.size
	scene.clip_contents=true
	scene.mouse_filter=Control.MOUSE_FILTER_IGNORE
	root_c.add_child(scene)
	scene.draw.connect(_paint_scene)
	for g in ["tree","house","rudolph"]: glows[g]=0.0
	for i in range(110): flakes.append(new_flake(true))
	# Hotspots
	for s in SPOTS:
		var b=Button.new()
		b.flat=true
		b.focus_mode=Control.FOCUS_ALL
		b.custom_minimum_size=Vector2(58,58)
		b.size=Vector2(58,58)
		b.position=Vector2(s.x,s.y)/100.0*art_rect.size-Vector2(29,29)
		b.tooltip_text=s.name
		var empty=StyleBoxEmpty.new()
		for st in ["normal","hover","pressed","disabled"]: b.add_theme_stylebox_override(st,empty)
		var fb=StyleBoxFlat.new(); fb.bg_color=Color(0,0,0,0); fb.set_corner_radius_all(29); fb.border_color=Color("#fff4bf"); fb.set_border_width_all(3)
		b.add_theme_stylebox_override("focus",fb)
		var sid: Dictionary=s
		b.pressed.connect(func(): activate(sid))
		scene.add_child(b)
		spot_buttons[s.id]=b
	# rechte Seite: Nachricht + Bedienung
	var side=VBoxContainer.new()
	side.position=Vector2(830,100); side.custom_minimum_size=Vector2(420,0); side.size=Vector2(420,580)
	side.add_theme_constant_override("separation",9)
	root_c.add_child(side)
	var box=PanelContainer.new()
	var bs=StyleBoxFlat.new(); bs.bg_color=Color("#0d2e38"); bs.border_color=Color("#ba955e"); bs.set_border_width_all(1); bs.set_corner_radius_all(14)
	bs.content_margin_left=14; bs.content_margin_right=14; bs.content_margin_top=10; bs.content_margin_bottom=10
	box.add_theme_stylebox_override("panel",bs)
	box.custom_minimum_size=Vector2(420,150)
	side.add_child(box)
	var hb=HBoxContainer.new(); hb.add_theme_constant_override("separation",12); box.add_child(hb)
	msg_icon=lbl("🎄",34,CREAM); msg_icon.vertical_alignment=VERTICAL_ALIGNMENT_TOP; hb.add_child(msg_icon)
	var vb=VBoxContainer.new(); vb.size_flags_horizontal=Control.SIZE_EXPAND_FILL; hb.add_child(vb)
	msg_name=lbl("Willkommen im Weihnachtszauber!",20,GOLD); vb.add_child(msg_name)
	msg_text=lbl("Tippt auf die funkelnden Sterne. Zehn Weihnachtsgeheimnisse warten auf euch!",16,CREAM)
	msg_text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART; msg_text.custom_minimum_size=Vector2(330,0); vb.add_child(msg_text)
	var grid=GridContainer.new(); grid.columns=2; grid.add_theme_constant_override("h_separation",8); grid.add_theme_constant_override("v_separation",8)
	side.add_child(grid)
	first_button=act_btn(grid,"🎁 Unser Weihnachtsgruß",func(): activate(spot("gift")))
	act_btn(grid,"🛷 Schlittenflug",func():
		message("Schlittenflug","🛷","Der Weihnachtsschlitten ist unterwegs! Winke den Rentieren zu.",{"effect":"bells"})
		sleigh(); burst(Vector2(50,12),["⭐","✨"],22))
	act_btn(grid,"❄️ Schneesturm",func():
		message("Schneesturm","❄️","Puh, jetzt schneit's aber ordentlich! Warm einpacken!",{"effect":"wind"})
		storm_until=clock+7.0; burst(Vector2(50,45),["❄","❅","✧"],24))
	sound_btn=act_btn(grid,"🔊 Ton: an",func():
		muted=not muted
		sound_btn.text="🔇 Ton: aus" if muted else "🔊 Ton: an"
		if muted: stop_audio())
	hint_btn=act_btn(grid,"✨ Hinweis",give_hint)
	act_btn(grid,"↻ Nochmal hören",func():
		if muted: muted=false; sound_btn.text="🔊 Ton: an"
		play(last_sound))
	count_label=lbl("0 von 10 Überraschungen entdeckt",18,CREAM); side.add_child(count_label)
	note_label=lbl("Alle Sterne sammeln und das Weihnachtsfinale freischalten.",14,Color("#d8cfb4")); side.add_child(note_label)
	progress=HBoxContainer.new(); progress.add_theme_constant_override("separation",5); side.add_child(progress)
	for i in range(SPOTS.size()):
		var p=ColorRect.new(); p.custom_minimum_size=Vector2(36,8); p.color=Color("#2a4a52"); progress.add_child(p)
	finale_btn=act_btn(side,"🎉 Weihnachtsfinale starten!",finale)
	finale_btn.visible=false
	var wish=lbl("Möge euer Fest voller Liebe, Lachen und schöner gemeinsamer Momente sein.",15,Color("#ffdf9e"))
	wish.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART; wish.custom_minimum_size=Vector2(420,0); side.add_child(wish)
	act_btn(side,"Zurück zum Startmenü",close)
	var foot=lbl("Von Herzen · Sarah & Sven · Weihnachten 2026",13,Color("#bba985")); foot.position=Vector2(34,690); root_c.add_child(foot)
	build_letter()
	first_button.call_deferred("grab_focus")

func lbl(t:String,size:int,col:Color) -> Label:
	var l=Label.new(); l.text=t
	l.add_theme_font_size_override("font_size",size); l.add_theme_color_override("font_color",col)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return l
func act_btn(parent:Control,t:String,cb:Callable) -> Button:
	var b=Button.new(); b.text=t
	b.custom_minimum_size=Vector2(206,52)
	b.add_theme_font_size_override("font_size",17)
	var n=StyleBoxFlat.new(); n.bg_color=Color("#16493e"); n.set_corner_radius_all(12); n.border_color=Color("#cfa86a"); n.set_border_width_all(1)
	var hv=n.duplicate(); hv.bg_color=Color("#1e5c4e")
	var fc=n.duplicate(); fc.bg_color=Color("#a12e38"); fc.border_color=Color("#fff4bf"); fc.set_border_width_all(3)
	b.add_theme_stylebox_override("normal",n); b.add_theme_stylebox_override("hover",hv); b.add_theme_stylebox_override("pressed",fc); b.add_theme_stylebox_override("focus",fc)
	for cn in ["font_color","font_hover_color","font_focus_color","font_pressed_color"]: b.add_theme_color_override(cn,CREAM)
	b.pressed.connect(cb)
	parent.add_child(b)
	return b

func spot(id:String) -> Dictionary:
	for s in SPOTS:
		if s.id==id: return s
	return {}

func message(n:String,icon:String,t:String,sound:Dictionary={}) -> void:
	msg_name.text=n; msg_icon.text=icon; msg_text.text=t
	last_sound=sound
	play(sound)

func stop_audio() -> void:
	voice.stop(); effect.stop()
func play(s:Dictionary) -> void:
	stop_audio()
	if muted or s.is_empty(): return
	if s.has("effect"):
		effect.stream=load(DIR+str(s.effect)+".mp3"); effect.volume_db=linear_to_db(.34 if s.has("voice") else .72); effect.play()
	if s.has("voice"):
		voice.stream=load(DIR+str(s.voice)+".mp3"); voice.volume_db=linear_to_db(.96); voice.play()

func activate(s:Dictionary) -> void:
	var fresh=not found.has(s.id)
	found[s.id]=true
	message(s.name,s.icon,s.text,s)
	burst(Vector2(s.x,s.y),s.burst,30 if s.id in ["sarah","sven"] else 22)
	match s.id:
		"tree": glows.tree=0.0 if glows.tree>0.0 else 1.0
		"house": glows.house=0.0 if glows.house>0.0 else 1.0
		"rudolph":
			glows.rudolph=1.0; sleigh()
			get_tree().create_timer(4.5).timeout.connect(func(): glows.rudolph=0.0)
		"moon":
			for i in range(4): get_tree().create_timer(.19*i).timeout.connect(func(): burst(Vector2(14+i*23,10),["✨","⭐","✦"],12))
		"gift": open_letter()
	update_progress(fresh)

func update_progress(fresh:bool) -> void:
	count_label.text="%d von %d Überraschungen entdeckt"%[found.size(),SPOTS.size()]
	for i in range(progress.get_child_count()): progress.get_child(i).color=Color("#ffda8b") if i<found.size() else Color("#2a4a52")
	if found.size()==SPOTS.size():
		hint_btn.disabled=true
		note_label.text="Geschafft! Das große Weihnachtsfinale ist bereit."
		finale_btn.visible=true
		if fresh: burst(Vector2(50,50),["✨","⭐","❤️","🎉"],34)

func give_hint() -> void:
	for s in SPOTS:
		if not found.has(s.id):
			message("Ein kleiner Tipp","🔎",s.hint)
			hinted=s.id; hint_until=clock+4.0
			spot_buttons[s.id].grab_focus()
			return

func finale() -> void:
	message("Weihnachtsfinale","🎉","Ihr habt alle zehn Weihnachtsgeheimnisse entdeckt! Jetzt lasst die Sterne tanzen. Frohe Weihnachten!",{"voice":"finale","effect":"sparkle"})
	sleigh()
	glows.tree=1.0; glows.house=1.0; glows.rudolph=1.0
	for i in range(7): get_tree().create_timer(.27*i).timeout.connect(func(): burst(Vector2(8+i*14,22+(i%3)*20),["🎄","❤️","⭐","✨","🎉"],22))
	get_tree().create_timer(5.5).timeout.connect(func(): glows.rudolph=0.0)
	finale_btn.text="🎉 Finale noch einmal erleben"

# ---------------------------------------------------------------- Effekte
func burst(at_pct:Vector2,symbols:Array,amount:int) -> void:
	var origin=at_pct/100.0*art_rect.size
	for i in range(amount):
		var p=lbl(str(symbols[i%symbols.size()]),int(14+randf()*20),Color.WHITE)
		scene.add_child(p)
		p.position=origin-Vector2(10,14)
		p.pivot_offset=Vector2(10,14)
		p.scale=Vector2(.3,.3)
		var a=randf()*TAU
		var d=18.0+randf()*230.0
		var tw=p.create_tween().set_parallel(true)
		tw.tween_property(p,"position",p.position+Vector2(cos(a),sin(a))*d,1.6).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		tw.tween_property(p,"scale",Vector2.ONE,1.6)
		tw.tween_property(p,"rotation",randf_range(-PI,PI),1.6)
		tw.tween_property(p,"modulate:a",0.0,.45).set_delay(1.2)
		tw.chain().tween_callback(p.queue_free)
func sleigh() -> void:
	var s=lbl("🛷🎅   🦌 🦌 🦌",44,Color.WHITE)
	scene.add_child(s)
	s.position=Vector2(-art_rect.size.x*.6,art_rect.size.y*.06+40)
	s.rotation=-.14
	var tw=s.create_tween().set_parallel(true)
	tw.tween_property(s,"position:x",art_rect.size.x*1.15,4.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(s,"position:y",art_rect.size.y*.06-8,2.2).set_trans(Tween.TRANS_SINE)
	tw.tween_property(s,"rotation",.06,2.2)
	tw.chain().tween_callback(s.queue_free)

func build_letter() -> void:
	letter=PanelContainer.new()
	var st=StyleBoxFlat.new(); st.bg_color=Color("#fff3dc"); st.set_corner_radius_all(18); st.border_color=Color("#a12e38"); st.set_border_width_all(4)
	st.content_margin_left=34; st.content_margin_right=34; st.content_margin_top=22; st.content_margin_bottom=22
	st.shadow_size=40; st.shadow_color=Color(0,0,0,.55)
	letter.add_theme_stylebox_override("panel",st)
	letter.custom_minimum_size=Vector2(620,0)
	letter.position=Vector2(330,150)
	var v=VBoxContainer.new(); v.add_theme_constant_override("separation",12); letter.add_child(v)
	var seal=lbl("🎁",46,Color.WHITE); seal.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER; v.add_child(seal)
	var t=lbl("Frohe Weihnachten!",34,Color("#a12e38")); t.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER; v.add_child(t)
	var body=lbl(LETTER,19,Color("#3d2a1c")); body.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART; body.custom_minimum_size=Vector2(550,0); v.add_child(body)
	var sign=lbl("Von Herzen, Sarah & Sven ❤️",22,Color("#16493e")); sign.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT; v.add_child(sign)
	var row=HBoxContainer.new(); row.alignment=BoxContainer.ALIGNMENT_CENTER; row.add_theme_constant_override("separation",14); v.add_child(row)
	act_btn(row,"🔊 Anhören",func():
		if muted: muted=false; sound_btn.text="🔊 Ton: an"
		play(spot("gift")))
	var thanks=act_btn(row,"Danke! ❤️",func():
		close_letter(); burst(Vector2(50,58),["❤️","✨","⭐"],28))
	letter.set_meta("thanks",thanks)
	letter.visible=false
	var dim=ColorRect.new(); dim.color=Color(0,0,0,.55); dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.visible=false; dim.mouse_filter=Control.MOUSE_FILTER_STOP
	dim.gui_input.connect(func(e): if e is InputEventMouseButton and e.pressed: close_letter())
	root_c.add_child(dim)
	letter.set_meta("dim",dim)
	root_c.add_child(letter)
func open_letter() -> void:
	letter.get_meta("dim").visible=true
	letter.visible=true
	letter.get_meta("thanks").grab_focus()
func close_letter() -> void:
	letter.get_meta("dim").visible=false
	letter.visible=false
	stop_audio()
	first_button.grab_focus()

func close() -> void:
	stop_audio()
	closed.emit()
	queue_free()

# Zurück-Taste (Fernbedienung/Android) – wird vom Spiel hierher weitergereicht
func back() -> void:
	if letter.visible: close_letter()
	else: close()

# ---------------------------------------------------------------- Schnee & Zeichnen
func new_flake(random_y:bool) -> Dictionary:
	return {"x":randf()*art_rect.size.x,"y":randf()*art_rect.size.y if random_y else -10.0,"r":.85+randf()*2.2,"v":20.0+randf()*42.0,"drift":-12.0+randf()*26.0,"a":.5+randf()*.48,"p":randf()*TAU}
func _process(dt: float) -> void:
	clock+=dt
	var storm=clock<storm_until
	var target=300 if storm else 110
	while flakes.size()<target: flakes.append(new_flake(true))
	if flakes.size()>target: flakes.resize(target)
	for f in flakes:
		f.y+=f.v*dt*(4.0 if storm else 1.0)
		f.x+=(f.drift+sin(clock/1.3+f.p)*13.0+(97.0 if storm else 0.0))*dt
		if f.y>art_rect.size.y+5: f.merge(new_flake(false),true)
		if f.x>art_rect.size.x+5: f.x=-5.0
		if f.x<-5: f.x=art_rect.size.x+5
	scene.queue_redraw()
func _paint_bg() -> void:
	var vs=root_c.size
	root_c.draw_rect(Rect2(Vector2.ZERO,vs),Color("#071d2b"))
	var c=Vector2(vs.x*.5,vs.y*.2)
	for i in range(14,0,-1):
		var k=float(i)/14.0
		root_c.draw_circle(c,vs.x*.75*k,Color("#284b4b").lerp(Color("#071d2b"),k)*Color(1,1,1,.22))
func _paint_scene() -> void:
	var sz=art_rect.size
	# Leuchten (Baum, Dorf, Rudolphs Nase)
	var gpos={"tree":Vector2(9,22),"house":Vector2(86,30),"rudolph":Vector2(84,50)}
	var gcol={"tree":Color(1,.85,.4),"house":Color(1,.62,.25),"rudolph":Color(1,.15,.12)}
	for g in glows:
		if glows[g]>0.0:
			var p=gpos[g]/100.0*sz
			var flick=.75+.25*sin(clock*(9.0 if g=="rudolph" else 3.0))
			for i in range(6):
				scene.draw_circle(p,(70.0 if g!="rudolph" else 26.0)*(1.0-i*.15),Color(gcol[g].r,gcol[g].g,gcol[g].b,.07*flick))
	# Hotspot-Sterne
	for s in SPOTS:
		var p=Vector2(s.x,s.y)/100.0*sz
		var done=found.has(s.id)
		var pulse=.5+.5*sin(clock*2.4+float(s.x))
		var r=19.0
		if s.id==hinted and clock<hint_until: r=19.0+9.0*absf(sin(clock*6.0))
		scene.draw_circle(p,r+4.0+pulse*4.0,Color(1,.9,.6,.16+.14*pulse))
		scene.draw_circle(p,r,Color("#286243dd") if done else (Color("#c63d35") if s.id==hinted and clock<hint_until else Color("#16404bbe")))
		scene.draw_arc(p,r,0,TAU,32,Color("#fff0c8"),1.8,true)
		star(p,8.0 if not done else 0.0)
		if done:
			scene.draw_polyline(PackedVector2Array([p+Vector2(-7,0),p+Vector2(-2,6),p+Vector2(8,-6)]),Color("#fff3c9"),3.0,true)
	# Schnee
	var storm=clock<storm_until
	for f in flakes:
		scene.draw_circle(Vector2(f.x,f.y),f.r,Color(1,1,1,f.a*(1.0 if storm else .9)))
	# leichte Vignette
	for i in range(5):
		scene.draw_rect(Rect2(Vector2(i,i)*3.0,sz-Vector2(i,i)*6.0),Color(.03,.08,.15,.10),false,6.0)
func star(p:Vector2,r:float) -> void:
	if r<=0.0: return
	var pts=PackedVector2Array()
	for i in range(8):
		var rr=r if i%2==0 else r*.38
		var a=-PI/2+i*PI/4
		pts.append(p+Vector2(cos(a),sin(a))*rr)
	scene.draw_colored_polygon(pts,Color("#fff1b8"))
