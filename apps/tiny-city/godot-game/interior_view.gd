extends Node2D
## Four hand-painted room families; the map avatar can walk to the interior stations.
var host:Node2D
var tex:Texture2D
var room:int=0
var point:=Vector2(460,575)
var goal:=point
var clock:=0.0
var pose:=""
var pose_until:=0.0
func _ready() -> void:
	tex=load("res://art/interiors.webp") as Texture2D
	hide()
func enter(build:String,era:int) -> void:
	room=0 if build in ["hoehle","huette"] else (3 if era>=6 else (1 if build=="haus" else 2))
	point=Vector2(460,575)
	goal=point
	pose=""
	show()
	queue_redraw()
func move_to(p:Vector2,action:String="") -> void:
	goal=Vector2(clampf(p.x,160,760),clampf(p.y,460,605))
	pose=action
	pose_until=clock+5.0
func _process(dt:float) -> void:
	if not visible: return
	clock+=dt
	point=point.move_toward(goal,190.0*dt)
	queue_redraw()
func _draw() -> void:
	if not visible or tex==null or host==null: return
	draw_rect(Rect2(0,0,1280,720),Color("#503d30"))
	draw_texture_rect_region(tex,Rect2(20,128,880,508),Rect2(Vector2(room%2,floori(room/2.0))*Vector2(768,384),Vector2(768,384)))
	var walking=point.distance_to(goal)>2.0
	var kind:String=host.world.resident_kind("founder")
	if not walking and pose!="" and clock<pose_until:
		kind="action_%s_%s_%s_%d"%["early" if int(host.city.w.era)<2 else "late",pose,"f" if host.city.w.residents.founder.female else "m",floori(clock*2.0)%2]
	host.world.sprite(self,kind,point,1.45,Color.WHITE,clock*10.0,walking,1.0 if goal.x>=point.x else -1.0)
