extends SceneTree
# Aufruf: STEPS=3000 SEED=1 MODE=discover|creative [EDITION=amazon] godot --headless --path . --script res://tools/fuzz_remote.gd
# Fernbedienungs-Fuzzer: zufällige Tasten, prüft nach jedem Schritt, ob das Spiel bedienbar bleibt.
var v
var n=0
var step=0
var rng=RandomNumberGenerator.new()
var stuck:={}
var menus:={}
var MAX=int(OS.get_environment("STEPS")) if OS.get_environment("STEPS")!="" else 3000
func _initialize():
	rng.seed=int(OS.get_environment("SEED")) if OS.get_environment("SEED")!="" else 7
	v=load("res://main.tscn").instantiate()
	v.set_meta("no_quit",true)
	root.add_child(v)
func press(action:String) -> void:
	var e=InputEventAction.new(); e.action=action; e.pressed=true
	Input.parse_input_event(e)
	var r=InputEventAction.new(); r.action=action; r.pressed=false
	Input.parse_input_event(r)
func key(code:int) -> void:
	var e=InputEventKey.new(); e.keycode=code; e.pressed=true
	Input.parse_input_event(e)
	var r=InputEventKey.new(); r.keycode=code; r.pressed=false
	Input.parse_input_event(r)
func check() -> void:
	var f=root.gui_get_focus_owner()
	var mode="title" if v.on_title else ("walk" if v.world_mode else "menu:"+str(v.menu))
	menus[mode]=menus.get(mode,0)+1
	if (v.on_title or (not v.world_mode)) and not (v.cave.visible and v.cave_walk_mode):
		var ok=f!=null and f.is_visible_in_tree()
		if not ok:
			var k=mode
			if not stuck.has(k): print("STUCK at step ",step," in ",k," focus=",f," panel=",v.panel.visible," cave=",v.cave.visible," interior=",v.interior.visible," field=",v.field.text," hint=",v.hint.text," buttons=",v.actions.get_child_count())
			stuck[k]=stuck.get(k,0)+1
func _process(_dt) -> bool:
	n+=1
	if n==5:
		if OS.get_environment("EDITION")!="": v.city.edition=OS.get_environment("EDITION")
		var mode=OS.get_environment("MODE")
		if mode=="creative":
			v.city.new_world("creative",int(OS.get_environment("ERA")) if OS.get_environment("ERA")!="" else 6,2070)
		else:
			v.city.new_world("discover",0,2070)
		for r in v.city.w.res.keys(): v.city.w.res[r]=int(v.city.w.res[r])+30
		v.begin()
	if n<10: return false
	if n%2==0:
		check()
		var x=rng.randf()
		if x<.5: press(["ui_up","ui_down","ui_left","ui_right"][rng.randi()%4])
		elif x<.82: press("ui_accept")
		elif x<.92: press("ui_cancel")
		else: key(KEY_MENU)
		step+=1
		if step%97==0:
			for t in range(3): v.city.tick()
			v.sync_world()
	if step>=MAX:
		print("FUZZ DONE steps=",step," day=",v.city.w.day," era=",v.city.w.era," menus=",menus.size()," stuck=",stuck)
		var top=menus.keys(); top.sort_custom(func(a,b):return menus[a]>menus[b])
		print("MENUS ",top.slice(0,40))
		quit()
	return false
