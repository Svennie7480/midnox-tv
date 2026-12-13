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

func _ready() -> void:
	fx=AudioStreamPlayer.new()
	add_child(fx)
	ambience=AudioStreamPlayer.new()
	add_child(ambience)
	var a=load("res://audio/ambience.wav") as AudioStreamWAV
	a.loop_mode=AudioStreamWAV.LOOP_FORWARD
	a.loop_end=int(a.get_length()*a.mix_rate)
	ambience.stream=a
	ambience.volume_db=-10
	has_save=model.load_game()
	update_audio()
	show_title()

func update_audio() -> void:
	if model.audio_enabled:
		if not ambience.playing:ambience.play()
	else:
		ambience.stop()
		fx.stop()

func sound(which:String="click") -> void:
	if not model.audio_enabled:return
	var p="res://audio/"+which+".wav"
	if ResourceLoader.exists(p):
		fx.stream=load(p)
		fx.play()

func _process(delta:float) -> void:
	if screen_kind not in ["room","modal"] or model.w.door:return
	elapsed_fraction+=delta
	if elapsed_fraction>=1:
		var s=int(elapsed_fraction)
		elapsed_fraction-=s
		model.tick(s)
		save_ticks+=s
		if is_instance_valid(clock_label):clock_label.text=model.time_text()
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
		"room","win":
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
	return c

func panel(x:float,y:float,w:float,h:float,fill:Color=INK,border:Color=LINE,radius:int=16) -> Panel:
	var p=Panel.new()
	p.add_theme_stylebox_override("panel",box_style(fill,border,2,radius))
	p.mouse_filter=Control.MOUSE_FILTER_IGNORE
	place(p,x,y,w,h)
	return p

func shade(color:Color) -> void:
	var p=ColorRect.new()
	p.color=color
	p.mouse_filter=Control.MOUSE_FILTER_IGNORE
	place(p,0,0,1920,1080)

func label(t:String,x:float,y:float,w:float,h:float,font:int=32,color:Color=PAPER,center:bool=false) -> Label:
	var l=Label.new()
	l.text=t
	l.add_theme_font_size_override("font_size",font)
	l.add_theme_color_override("font_color",color)
	l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	l.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
	if center:l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	place(l,x,y,w,h)
	return l

func prop(id:String,x:float,y:float,w:float,h:float) -> TextureRect:
	var p=TextureRect.new()
	p.texture=load(ART+id+".webp")
	p.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	p.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	p.mouse_filter=Control.MOUSE_FILTER_IGNORE
	place(p,x,y,w,h)
	return p

func button(t:String,x:float,y:float,w:float,h:float,cb:Callable,action:String="",icon_id:String="",font:int=34) -> Button:
	var b=Button.new()
	b.text=t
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
	b.pressed.connect(cb)
	b.focus_entered.connect(func():set_footer(action if not action.is_empty() else t))
	actions.append(b)
	return b

func set_footer(action:String) -> void:
	if is_instance_valid(footer):
		var beyond="  ·  Menü: Optionen" if screen_kind=="room" else ""
		footer.text="Steuerkreuz: wählen   ·   OK: "+action+"   ·   Zurück"+beyond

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
	if is_instance_valid(screen):
		remove_child(screen)
		screen.queue_free()
	screen_kind=kind
	screen=Control.new()
	add_child(screen)
	screen.size=Vector2(1920,1080)
	actions.clear()
	room_buttons.clear()
	footer=null
	toast=null
	clock_label=null
	var bg=prop("room",0,0,1920,1080)
	bg.stretch_mode=TextureRect.STRETCH_SCALE

func bottom_bar() -> void:
	panel(0,988,1920,92,Color("#0f1824"),Color("#66543e"),0)
	footer=label("Steuerkreuz: wählen   ·   OK: bestätigen   ·   Zurück",46,999,1830,67,30,MUTED)

func show_title() -> void:
	start_screen("title")
	shade(Color(0.02,0.03,0.06,0.35))
	panel(62,62,850,930,Color("#101a26e9"),LINE,24)
	label("M I D N O X   /   E S C A P E",105,100,754,55,34,GOLD)
	label("Die verschlossene\nSternwarte",105,175,745,202,72)
	label(str(model.room.intro),105,396,730,200,38,MUTED)
	label("Ein Raum. Fünf Geheimnisse. Kein Zeitdruck.",105,604,730,68,32,GOLD)
	var first:Button
	if has_save and not model.w.door:
		first=button("Weiterspielen",105,705,726,90,func():sound();feedback_text="";show_room(),"Spielstand laden")
		button("Neues Spiel",105,811,726,90,func():show_modal("restart"),"Neues Spiel vorbereiten")
	else:
		first=button("Spiel beginnen",105,705,726,98,func():new_game(),"Sternwarte betreten")
	label("Beta 0.1.0  ·  Fire TV & Tablet",105,914,730,54,28,MUTED)
	bottom_bar()
	if actions.size()>1:
		link(actions[0],"bottom",actions[1]);link(actions[1],"top",actions[0])
	first.grab_focus()

func new_game() -> void:
	model.new_game()
	elapsed_fraction=0
	feedback_text="Finde den ersten Hinweis."
	feedback_color=GOLD
	store_game()
	sound("find")
	show_room()

func show_room() -> void:
	start_screen("room")
	panel(25,24,1870,117,Color("#101a26ec"),LINE,16)
	label("MIDNOX ESCAPE  /  "+str(model.room.title),55,34,1170,48,36,GOLD)
	var g=model.goal()
	var goal_title=str(g.get("title","Du bist entkommen!"))
	label("Ziel: "+goal_title,55,83,1370,45,33)
	label(str(model.progress())+" / "+str(model.room.goals.size()),1480,35,152,56,37,GOLD,true)
	clock_label=label(model.time_text(),1670,35,180,56,35,MUTED,true)
	for h in model.room.hotspots:
		var x=clampf(float(h.x)*1920-152,36,1584)
		var y=clampf(float(h.y)*1080-44,155,740)
		var id=str(h.id)
		var b=button(str(h.label),x,y,304,88,func():interact(id),str(h.action),str(h.icon),30)
		room_buttons.append(b)
	panel(25,862,1870,112,Color("#101a26ef"),LINE)
	var items=model.inventory()
	var inv="Leer" if items.is_empty() else "  ·  ".join(items)
	label("Inventar: "+inv,50,866,1215,51,29,MUTED)
	toast=label(feedback_text,50,915,1215,52,30,feedback_color)
	var hint=button("Hinweis",1286,882,270,73,func():show_hint(),"Hinweis ansehen")
	var menu=button("Menü",1571,882,295,73,func():show_modal("menu"),"Optionen öffnen")
	bottom_bar()
	row_focus(room_buttons)
	row_focus([hint,menu])
	for i in range(room_buttons.size()):
		link(room_buttons[i],"bottom",hint if i<3 else menu)
		link(room_buttons[i],"top",menu if i>=3 else hint)
	link(hint,"top",room_buttons[0])
	link(menu,"top",room_buttons[-1])
	var index=0
	for i in range(model.room.hotspots.size()):
		if str(model.room.hotspots[i].id)==str(model.w.last_hotspot):index=i
	room_buttons[index].grab_focus()

func interact(id:String) -> void:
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
	shade(Color(0.015,0.025,0.045,.56))
	panel(185,130,1550,816,Color("#101a26f8"),Color("#a68b58"),22)
	label(title,239,162,1440,82,56,GOLD)
	label(subtitle,243,250,1428,88,33,MUTED)
	bottom_bar()

func close_button(t:String="Zurück zur Sternwarte",cb:Callable=show_room) -> Button:
	return button(t,243,844,1428,76,cb,t)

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
	if kind=="restart":restart_origin=screen_kind if screen_kind!="modal" else "menu"
	modal_kind=kind
	var rows:Array=[]
	match kind:
		"note":
			modal_base("Der Brief des Astronomen","Eine Notiz wurde deinem Inventar hinzugefügt.")
			prop("letter",245,365,390,405)
			label(str(model.room.letter),665,325,980,495,34)
			rows=[[close_button()]]
		"chest":
			modal_base("Das Symbolschloss","Drei Himmelszeichen öffnen die Truhe. Wähle die Reihenfolge.")
			prop("chest",245,355,360,300)
			selection_label=label(selected_symbols(),630,350,1035,100,42,GOLD,true)
			var picks:Array=[]
			for i in range(model.room.symbols.size()):
				var sym=model.room.symbols[i]
				var id=str(sym.id)
				picks.append(button(str(sym.name),635+float(i%2)*514,465+float(floori(i/2.0))*91,496,78,func():select_symbol(id),str(sym.name)+" wählen"))
			var erase=button("Löschen",635,657,496,76,func():chest_sequence.clear();selection_label.text=selected_symbols();sound())
			var check=button("Prüfen",1149,657,496,76,func():apply_result(model.solve_chest(chest_sequence)),"Kombination prüfen")
			label(feedback_text,245,748,1420,62,30,feedback_color)
			rows=[[picks[0],picks[1]],[picks[2],picks[3]],[erase,check],[close_button()]]
		"chest_open":
			modal_base("Die Truhe ist offen","Ein alter Messingschlüssel liegt im Inneren.")
			prop("chest",290,375,505,397)
			prop("key",875,375,385,397)
			label("Messingschlüssel gefunden",1100,410,530,145,42,GOLD)
			label("Suche nach einem Schloss, in das er passen könnte.",1100,565,510,155,36)
			rows=[[close_button()]]
		"cabinet":
			modal_base("Die Messnotiz","Eine Linse und die Anleitung für das Teleskop.")
			prop("lens",245,370,400,390)
			label(str(model.room.cabinet_note),690,360,945,415,40)
			rows=[[close_button()]]
		"focus":
			modal_base("Das Teleskop einstellen","OK auf einem Regler ändert dessen Einstellung.")
			prop("telescope",225,340,360,420)
			dial_buttons.clear()
			for i in range(model.room.focus_dials.size()):
				var dial=model.room.focus_dials[i]
				var k=i
				dial_buttons.append(button(str(dial.label)+"\n"+str(dial.options[dials[i]]),620+i*348,401,330,150,func():cycle_dial(k),str(dial.label)+" ändern", "",36))
			label(feedback_text,620,576,1024,77,31,feedback_color)
			var submit=button("Messung starten",620,675,1024,100,func():apply_result(model.solve_focus(dials)),"Messung starten")
			rows=[dial_buttons.duplicate(),[submit],[close_button()]]
		"observations":
			modal_base("Die astronomischen Messwerte","Das Zahlenschloss ist jetzt aktiv. Merke dir die Zuordnung.")
			for i in range(model.room.observations.size()):
				var obs=model.room.observations[i]
				var x=260+i*472
				panel(x,371,446,364,Color("#253549"),LINE,18)
				label(symbol_name(str(obs.symbol)),x+12,400,422,82,40,GOLD,true)
				label(str(int(obs.digit)),x+12,495,422,196,112,PAPER,true)
			rows=[[close_button()]]
		"door":
			modal_base("Das Zahlenschloss","Ordne die Messwerte wie im Brief. Gib die drei Ziffern ein.")
			prop("lock",275,385,460,385)
			selection_label=label(code+"  "+"— ".repeat(3-code.length()),825,332,800,85,54,GOLD,true)
			var nums:Array=[]
			for n in range(10):
				var digit_text=str(n)
				var ix=n if n>0 else 9
				if n>0:ix=n-1
				nums.append(button(digit_text,825+float(ix%5)*163,430+float(floori(ix/5.0))*97,150,84,func():digit(digit_text),digit_text+" eingeben","",40))
			var clear=button("Löschen",825,632,392,76,func():code="";selection_label.text="—  —  —";sound())
			var check=button("Öffnen",1230,632,392,76,func():apply_result(model.solve_door(code)),"Tür öffnen")
			label(feedback_text,245,748,1420,70,30,feedback_color)
			rows=[[nums[1],nums[2],nums[3],nums[4],nums[5]],[nums[6],nums[7],nums[8],nums[9],nums[0]],[clear,check],[close_button()]]
		"menu":
			modal_base("Optionen","Das Spiel wird automatisch gespeichert.")
			var h=button("Hinweis anzeigen",325,375,1270,88,func():show_hint())
			var a=button("Ton: "+("An" if model.audio_enabled else "Aus"),325,480,1270,88,func():model.audio_enabled=not model.audio_enabled;update_audio();store_game();show_modal("menu"))
			var r=button("Neues Spiel",325,585,1270,88,func():show_modal("restart"))
			var t=button("Zum Titel",325,690,1270,88,func():store_game();show_title())
			rows=[[h],[a],[r],[t],[close_button()]]
		"restart":
			modal_base("Neues Spiel beginnen?","Der aktuelle Spielstand dieses Raums wird ersetzt.")
			var yes=button("Neu beginnen",325,490,1270,98,func():new_game())
			var no=button("Abbrechen",325,620,1270,98,cancel_restart)
			rows=[[no],[yes]]
		"hint":
			modal_base("Ein kleiner Hinweis",str(model.goal().get("title","Geschafft!")))
			label(feedback_text,285,382,1350,320,49,GOLD,true)
			rows=[[close_button()]]
		"win":
			show_win()
			return
		_:
			modal_base("Noch verschlossen",feedback_text)
			var p="lock"
			if kind=="telescope_locked":p="telescope"
			prop(p,700,370,520,410)
			rows=[[close_button()]]
	rows_focus(rows)
	if not rows.is_empty():rows[0][0].grab_focus()

func show_win() -> void:
	start_screen("win")
	shade(Color(0.02,0.04,0.06,0.55))
	panel(285,120,1350,820,Color("#101a26f7"),GOLD,24)
	label("ENTKOMMEN!",340,171,1240,150,92,GOLD,true)
	label(str(model.room.victory),365,343,1190,202,42,PAPER,true)
	label("Zeit: "+model.time_text()+"   ·   Hinweise: "+str(model.w.hints)+"   ·   Fehlversuche: "+str(model.w.attempts),365,565,1190,105,35,MUTED,true)
	var a=button("Erneut spielen",360,750,585,102,func():show_modal("restart"))
	var b=button("Zum Titel",975,750,585,102,func():show_title())
	bottom_bar()
	row_focus([a,b])
	b.grab_focus()
