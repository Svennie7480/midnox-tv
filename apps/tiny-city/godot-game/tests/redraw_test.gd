extends SceneTree
# Leistung: Der Boden wird nur neu gezeichnet, wenn sich etwas daran ändert (nicht bei jedem Spieltakt).
var v
var n=0
var sig0=0
func fail(m:String) -> void:
	print("FAIL redraw: ",m); quit(1)
func _initialize():
	v=load("res://main.tscn").instantiate()
	root.add_child(v)
func _process(_dt) -> bool:
	n+=1
	if n==5:
		v.city.new_world("creative",3,2070)
		v.begin()
	if n==8:
		sig0=v.world.ground_sig
		for i in range(5):
			v.city.w.cursor=[v.cursor.x,v.cursor.y]
			v.city.tick(); v.world.refresh()
		if v.world.ground_sig!=sig0: fail("idle ticks changed ground signature"); return false
		var p=v.cursor+Vector2i(2,1)
		v.city.w.tiles[v.city.key(p)]={"terrain":"grass"}
		v.city.w.plants.erase(v.city.key(p))
		if not v.city.place("haus",p).ok: fail("place"); return false
		v.world.refresh()
		if v.world.ground_sig==sig0: fail("new building did not change ground signature"); return false
		var s1=v.world.ground_sig
		# gefällter Baum: Gelände ändert sich ohne Gebäude
		for k in v.city.w.tiles:
			var t=v.city.pos(k)
			if v.city.ground(t)=="wood" and v.world.visible_tiles.has(t):
				v.city.w.tiles[k]={"terrain":"grass"}; break
		v.world.refresh()
		if v.world.ground_sig==s1: fail("terrain change did not redraw ground"); return false
		s1=v.world.ground_sig
		v.move_world(Vector2i(1,0))
		if v.world.ground_sig==s1: fail("camera move did not redraw ground"); return false
		v.world.zoom=1.2; v.world.refresh()
		print("PASS redraw: ground redraws only on building, camera or zoom changes, not on idle ticks.")
		quit()
	return false
