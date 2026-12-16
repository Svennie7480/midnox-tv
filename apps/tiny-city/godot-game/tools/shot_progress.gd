extends SceneTree
# Bildschirmfotos für Wunder, Dorfstufe und Rückkehr-Bericht (mit xvfb-run und --rendering-driver opengl3 starten)
const PROG=preload("res://progress.gd")
var v
var step:=0
var frames:=0
func _initialize() -> void:
	v=load("res://main.tscn").instantiate()
	root.add_child(v)
func shot(n:String) -> void:
	var img=root.get_viewport().get_texture().get_image()
	img.save_png("/tmp/tc_%s.png"%n)
	print("shot ",n)
func free2(c,start:Vector2i) -> Vector2i:
	var q=start
	while true:
		var ok=true
		for y in range(2):
			for x in range(2):
				if not c.tile_free(q+Vector2i(x,y)): ok=false
		if ok: return q
		q.x+=1
		if q.x>start.x+12: q.x=start.x;q.y+=1
	return q
func _process(_dt:float) -> bool:
	frames+=1
	if frames<40: return false
	var c=v.city
	match step:
		0:
			for n in v.get_tree().root.get_children(): pass
			c.new_world("discover",8,4242)
			for r in c.w.res: c.w.res[r]=400
			c.entitled=true
			var spots=[Vector2i(-3,3),Vector2i(1,4),Vector2i(-4,-2),Vector2i(2,-4),Vector2i(5,1)]
			var ks=["wunder_kathedrale","wunder_fernsehturm","wunder_amphitheater","wunder_steinkreis","wunder_raumhafen"]
			var stages=[5,3,5,2,5]
			for i in range(ks.size()):
				var p=free2(c,spots[i])
				for y in range(2):
					for x in range(2): c.w.tiles[c.key(p+Vector2i(x,y))]={"terrain":"grass"}
				c.finish_place(ks[i],p)
				for y in range(2):
					for x in range(2): c.w.footprints[c.key(p+Vector2i(x,y))]=c.key(p)
				c.tile(p).footprint=2
				c.tile(p).stage=stages[i]
			for k in ["haus","markt","werkstatt","brunnen","schule"]:
				var q=free2(c,Vector2i(-6,0)); c.place(k,q)
			v.begin()
			v.world.zoom=.62
			v.cursor=Vector2i(0,0); v.sync_world(true)
		1: shot("wonders")
		2:
			v.village_level_menu()
		3: shot("level_menu")
		4:
			c.w.last_seen=int(Time.get_unix_time_from_system())-3*3600
			v.away_info=PROG.away_report(c)
			v.away_menu()
		5: shot("away")
		6:
			v.show_title()
		7: shot("title")
		8:
			quit()
	step+=1
	frames=20
	return false
