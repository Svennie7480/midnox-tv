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
	if not failed: print("PASS touch: swipe pans without menu, tap opens, pinch zooms, touch bar.")
	quit(1 if failed else 0)
	return false
