extends SceneTree
# Regression 0.22.1: Ereignis beim Laufen öffnete die ausgeblendete Leiste ohne Fokus – Spiel reagierte nicht mehr.
var v
var n=0
func _initialize():
	v=load("res://main.tscn").instantiate()
	root.add_child(v)
func _process(_dt) -> bool:
	n+=1
	if n==10:
		v.city.new_world("discover",1,2070)
		v.on_title=false
		v.cursor=Vector2i(0,0); v.sync_world(true); v.open_world()
	if n==14:
		v.show_event({"id":"unwetter","sound":"thunder","title":"Ein Unwetter zieht auf!","text":"T","choices":[["Dächer sichern · 3 Holz",{"Holz":3},"sturm_sichern"],["Abwarten",{},"sturm_nichts"]]})
		var f=root.gui_get_focus_owner()
		if not v.panel.visible or f==null or not (f is Button): print("FAIL walk focus: event without focus"); quit(1); return false
		v.open_world()
	if n==16:
		if v.panel.visible: print("FAIL walk focus: panel visible while walking"); quit(1); return false
		v.open_menu()
		var f=root.gui_get_focus_owner()
		if not v.panel.visible or f==null: print("FAIL walk focus: menu without focus"); quit(1); return false
		print("PASS walk focus: events and menus opened while walking show the panel with focus.")
		quit()
	return false
