extends SceneTree
# Bilder vom Laufen der Tiere (xvfb-run, opengl3): 6 Momentaufnahmen nebeneinander
var v
var n:=0
var shots:=0
func _initialize() -> void:
	v=load("res://main.tscn").instantiate(); root.add_child(v)
func _process(_dt:float) -> bool:
	n+=1
	var c=v.city
	if n==30:
		c.new_world("creative",0,321)
		v.begin(); v.panel.visible=false
		var x=1
		for t in ["schaf","kuh","pferd","hund"]:
			var q=Vector2i(x,1)
			c.w.animals[c.key(q)]={"type":t,"trust":1,"generation":1,"skill":1,"speed":1,"lastBreed":-1}
			c.reset_animal(c.w.animals[c.key(q)],q)
			x+=1
		c.w.wildlife={"kind":"mammut","pos":c.key(Vector2i(-1,2)),"center":"0,0","born":0,"end":999,"retreat":false,"alerted":true}
		v.world.zoom=1.5
		v.sync_world(true)
	if n>30:
		for id in v.world.walk_tracks:
			if id.begins_with("animal") or id=="wildlife":
				var tr=v.world.walk_tracks[id]
				tr.goal=tr.pos+Vector2(-3,0); tr.graze=0.0; tr.path=[]; tr.path_goal=tr.goal
	if n>60 and n%5==0 and shots<6:
		root.get_viewport().get_texture().get_image().save_png("/tmp/gait_%d.png"%shots); shots+=1
	if shots>=6: quit()
	return false
