extends SceneTree
# Tablet-Steuerung: Wischen verschiebt die Karte ohne Menü, Tippen öffnet, zwei Finger zoomen.
var v
var n=0
var failed=false
func check(ok:bool,m:String) -> void:
	if not ok: print("FAIL touch: ",m); failed=true
func touch(i:int,p:Vector2,down:bool) -> void:
	var e=InputEventScreenTouch.new(); e.index=i; e.position=p; e.pressed=down; root.push_input(e,true)
func drag(i:int,p:Vector2) -> void:
	var e=InputEventScreenDrag.new(); e.index=i; e.position=p; root.push_input(e,true)
var real:=false
func at(p:Vector2) -> Vector2: return root.get_final_transform()*p
func rtouch(i:int,p:Vector2,down:bool) -> void:
	var e=InputEventScreenTouch.new(); e.index=i; e.position=at(p); e.pressed=down; Input.parse_input_event(e); Input.flush_buffered_events()
func rdrag(i:int,p:Vector2,rel:Vector2) -> void:
	var e=InputEventScreenDrag.new(); e.index=i; e.position=at(p); e.relative=rel; Input.parse_input_event(e); Input.flush_buffered_events()
func _initialize():
	v=load("res://main.tscn").instantiate()
	root.add_child(v)
func _process(_dt) -> bool:
	n+=1
	if n!=10: return false
	var c=v.city
	c.new_world("creative",3,555)
	v.begin()
	v.panel.visible=false
	var start=v.cursor
	var mid=Vector2(640,400)
	# Was unter dem Finger liegt, muss beim Wischen genau mit dem Finger mitlaufen
	var probe=start+Vector2i(2,1)
	var screen_of=func(t:Vector2i) -> Vector2:
		for r in v.world.rows:
			if r.tile==t: return r.point+v.world.position
		return Vector2(INF,INF)
	var s0:Vector2=screen_of.call(probe)
	touch(0,mid,true)
	var worst=0.0
	for k in range(1,16):
		var d=Vector2(-23*k,-11*k)
		drag(0,mid+d)
		var sk:Vector2=screen_of.call(probe)
		if sk.x!=INF: worst=maxf(worst,(sk-s0-d).length())
	touch(0,mid+Vector2(-23*15,-11*15),false)
	check(worst<2.0, "map follows finger exactly (max error %.1f px)"%worst)
	start=v.cursor
	# Wischen
	touch(0,mid,true)
	for k in range(1,11): drag(0,mid+Vector2(-26*k,-8*k))
	touch(0,mid+Vector2(-260,-80),false)
	check(v.cursor!=start, "swipe moves map")
	check(not v.dragging and v.touches.is_empty(), "swipe ends cleanly")
	# kleine Zitterbewegung zählt als Tippen
	var before=v.cursor
	touch(0,mid,true); drag(0,mid+Vector2(5,3)); touch(0,mid+Vector2(5,3),false)
	check(v.panel.visible, "tap opens menu "+str(v.menu)+" wm="+str(v.world_mode)+" drag="+str(v.dragging)+" t="+str(v.touches))
	# Zwei Finger
	var z=v.world.zoom
	touch(0,Vector2(540,400),true); touch(1,Vector2(740,400),true)
	drag(0,Vector2(440,400)); drag(1,Vector2(840,400))
	touch(1,Vector2(840,400),false); touch(0,Vector2(440,400),false)
	check(v.world.zoom>z+.2, "pinch zooms in %.2f→%.2f"%[z,v.world.zoom])
	check(v.touch_bar==null or v.touch_bar.get_child_count()==5, "touch bar")
	part2(c)
	return false
func part2(c) -> void:
	# Menü mit dem Finger scrollen (echte Eingabekette mit nachgebildeter Maus)
	v.open_menu()
	for i in range(30): v.add_button("Testeintrag %d"%i,func(): v.set_meta("pressed_btn",true))
	await process_frame; await process_frame
	var r=v.scroll.get_global_rect()
	var p0=r.position+Vector2(r.size.x*.5,r.size.y*.8)
	var m0=v.menu
	rtouch(0,p0,true)
	for k in range(1,9): rdrag(0,p0-Vector2(0,25*k),Vector2(0,-25))
	rtouch(0,p0-Vector2(0,200),false)
	await process_frame
	check(v.scroll.scroll_vertical>100, "finger scroll %d"%v.scroll.scroll_vertical)
	check(not v.has_meta("pressed_btn") and v.menu==m0, "scroll does not press a button")
	# kurzes Tippen auf einen Knopf löst ihn aus
	var b:Button=null
	for ch in v.actions.get_children():
		if ch is Button and r.has_point(ch.get_global_rect().get_center()): b=ch; break
	for cn in b.pressed.get_connections(): b.pressed.disconnect(cn.callable)
	b.pressed.connect(func(): v.set_meta("pressed_btn",true))
	await process_frame
	var bp=b.get_global_rect().get_center()
	await create_timer(.45).timeout
	rtouch(0,bp,true); rtouch(0,bp,false)
	await process_frame
	check(v.has_meta("pressed_btn"), "tap presses button")
	# frisch geöffnetes Menü: sofortiges Tippen wird ignoriert
	v.remove_meta("pressed_btn")
	v.clear_buttons()
	var nb=v.add_button("Sofort",func(): v.set_meta("pressed_btn",true))
	await process_frame; await process_frame
	var np=nb.get_global_rect().get_center()
	rtouch(0,np,true); rtouch(0,np,false)
	check(not v.has_meta("pressed_btn"), "tap right after menu opens is ignored")
	# Panning: Spieltakt/Neuzentrieren darf die geschobene Karte nicht zurückspringen lassen
	v.panel.visible=false
	var m=Vector2(640,420)
	touch(0,m,true)
	for k in range(1,6): drag(0,m+Vector2(-20*k,0))
	var off=v.world.position
	v.sync_world(true)
	check(v.world.position==off, "recenter during pan keeps offset")
	touch(0,m+Vector2(-100,0),false)
	check(not v.world.panning, "pan lock released")
	# Schwung: schnelles Wischen gleitet nach
	v.panel.visible=false
	var f0=v.cursor
	var fm=Vector2(640,420)
	touch(0,fm,true)
	for k in range(1,6):
		drag(0,fm+Vector2(-40*k,0))
		OS.delay_msec(8)
	touch(0,fm+Vector2(-200,0),false)
	check(v.fling_on, "fling starts after fast swipe")
	var fc=v.cursor
	for i in range(150):
		v.fling_step(1.0/60.0)
	check(v.cursor!=fc and not v.fling_on, "fling glides on and stops")
	# Tablet: erstes Tippen auf Bau-Knopf zeigt Info, zweites baut
	if v.touch_bar==null: v.create_touch_bar()
	v.last_touch_ms=Time.get_ticks_msec()
	v.clear_buttons()
	var ran=[0]
	var ib=v.info_button("Testbau","Info zum Testbau",func(): ran[0]+=1)
	v.menu_built_at=-100000
	ib.pressed.emit()
	check(ran[0]==0 and v.status.text=="Info zum Testbau", "first tap shows info")
	ib.pressed.emit()
	check(ran[0]==1, "second tap builds")
	# Geschenk antippen
	v.back_action(); v.panel.visible=false
	var gk=c.key(v.cursor+Vector2i(1,1))
	c.gifts()[gk]={"big":false}
	v.world.recenter(v.cursor,false)
	await process_frame
	var gp=v.world.project(Vector2(v.cursor+Vector2i(1,1)))+Vector2(18,-8)*v.world.zoom+v.world.position
	var wood=int(c.w.res.get("Holz",0))
	touch(0,gp,true); touch(0,gp,false)
	check(not c.gifts().has(gk), "tap opens gift")
	if not failed: print("PASS touch: swipe pans, tap opens, pinch zooms, touch bar, finger scroll in menu without pressing, tap presses button, tap opens gift, menu debounce, pan lock, fling, two-tap build info.")
	quit(1 if failed else 0)
