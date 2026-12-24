extends SceneTree
# Vorher/Nachher-Bilder: normales Dorf mit Bewohnern (xvfb-run, --rendering-driver opengl3)
var v
var step:=0
var frames:=0
var tag:="look"
func _initialize() -> void:
	for a in OS.get_cmdline_user_args(): tag=a
	v=load("res://main.tscn").instantiate()
	root.add_child(v)
func shot(n:String) -> void:
	root.get_viewport().get_texture().get_image().save_png("/tmp/tc_%s_%s.png"%[tag,n]); print("shot ",n)
func _process(_dt:float) -> bool:
	frames+=1
	if frames<40: return false
	var c=v.city
	match step:
		0:
			c.new_world("discover",3,777)
			for r in c.w.res: c.w.res[r]=200
			c.entitled=true
			var q=Vector2i(-2,1)
			var homes:Array=[]
			for k in ["huette","huette","haus","lager","werkstatt","brunnen","haus","garten","markt"]:
				for i in range(60):
					if c.tile_free(q): break
					q.x+=1
					if q.x>5:
						q.x=-5;q.y+=1
				var res=c.place(k,q)
				print(k," ",res)
				if k in ["huette","haus"] and res.get("ok",false): homes.append(q)
				c.construction_tick() if c.has_method("construction_tick") else null
				q.x+=2
			for i in range(40): c.tick()
			for hq in homes:
				for j in range(2): print(c.invite_resident(hq))
			for i in range(60): c.tick()
			v.begin(); v.world.zoom=.85; v.cursor=Vector2i(0,0); v.sync_world(true)
		1: shot("a")
		25: shot("b")
		40: quit()
	step+=1
	frames=38
	return false
