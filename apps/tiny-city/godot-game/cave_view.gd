extends Node2D
## Walkable underground chamber, separate from the village projection.
## The opaque floor plane and every sprite use the same contact positions.
var host:Node2D
var chamber:Texture2D
const ORIGIN:=Vector2(115,177)
const STEP:=Vector2(100,85)
var point:=Vector2.ZERO
var goal:=Vector2.ZERO
var clock:=0.0
var face:=1.0
func _ready() -> void:
	chamber=load("res://art/cave_chamber.webp") as Texture2D
	hide()
func screen_point(q:Vector2i) -> Vector2:
	return ORIGIN+Vector2(q)*STEP
func cell_at(p:Vector2) -> Vector2i:
	return Vector2i(((p-ORIGIN)/STEP).round())
func enter(q:Vector2i) -> void:
	point=screen_point(q);goal=point;show();queue_redraw()
func walk_to(q:Vector2i) -> void:
	var next=screen_point(q)
	if absf(next.x-point.x)>1.0: face=signf(next.x-point.x)
	goal=next
	queue_redraw()
func _process(dt:float) -> void:
	if not visible: return
	clock+=dt
	point=point.move_toward(goal,240.0*dt)
	queue_redraw()
func _draw() -> void:
	if not visible or host==null or host.city.w.is_empty(): return
	var model=host.city
	var cells:Dictionary=model.cave_map(host.cave_origin,host.cave_depth)
	if cells.is_empty(): return
	draw_rect(Rect2(0,0,1280,720),Color("#272b2a"))
	# Original hand-painted rock chamber under the actual interactive cells.
	if chamber!=null: draw_texture_rect(chamber,Rect2(10,104,884,542),false,Color.WHITE.lerp(Color("#9dacae"),float(host.cave_depth-1)*.22))
	draw_rect(Rect2(10,104,884,542),Color(.07,.10,.12,.14+float(host.cave_depth-1)*.13))
	for y in range(model.CAVE_SIZE.y):
		for x in range(model.CAVE_SIZE.x):
			var q=Vector2i(x,y)
			var c:Dictionary=cells[model.key(q)]
			var p=screen_point(q)
			var dist=point.distance_to(p)
			var warmth=clampf(1.0-dist/(285.0 if model.w.cave_lamp else 195.0),0.0,1.0)
			var seen=bool(c.seen)
			var g=Color(.27,.30,.30,.15*(1.0-warmth)) if seen else Color(.12,.16,.17,.80)
			if c.type=="wall": g=Color(.15,.17,.18,.35 if seen else .80)
			var r=Rect2(p-STEP*.5+Vector2(3,3),STEP-Vector2(6,6))
			draw_style_box(_round_box(g,14),r)
			if not seen: continue
			for j in range(8):
				var u=model.rand_at(q,9000+j*2+host.cave_depth*19)
				var v=model.rand_at(q,9001+j*2+host.cave_depth*17)
				var pos_v=r.position+Vector2(10+u*(r.size.x-20),10+v*(r.size.y-20))
				draw_circle(pos_v,.7+u,Color(.20,.18,.16,.12))
			if c.type=="wall":
				host.world.sprite(self,"rock",p+Vector2(-13,18),1.05,Color("#8b8981"))
				host.world.sprite(self,"rock",p+Vector2(18,16),.82,Color("#a29a85"))
			elif c.type=="entry" or c.type=="stairs":
				var color=Color("#c0a175") if c.type=="entry" else Color("#9da9a1")
				for i in range(4):
					draw_line(p+Vector2(-25,-12+i*9),p+Vector2(25,-12+i*9),color,5.0,true)
				# Arrows show stairs without relying on tiny text.
				var d=-1.0 if c.type=="entry" else 1.0
				draw_colored_polygon(PackedVector2Array([p+Vector2(0,d*25),p+Vector2(-10,d*10),p+Vector2(10,d*10)]),Color("#e3d4ac"))
			elif c.type=="bat":
				host.world.sprite(self,"fledermaus" if int(clock*4.0)%2==0 else "fledermaus_2",p+Vector2(sin(clock*2.0)*16,-5+cos(clock*1.8)*5),1.0,Color("#a4a39c"))
			elif c.type=="pool":
				host.world.sprite(self,"cave_pool",p+Vector2(0,19),1.0,Color("#c7d1c3"))
				draw_line(p+Vector2(-10,4),p+Vector2(9,4),Color(.7,.85,.80,.18+.1*sin(clock*2)),1.2,true)
			elif c.type=="stalagmite": host.world.sprite(self,"cave_stalagmite",p+Vector2(0,22),1.0,Color("#b7b2a0"))
			elif model.data.DEPOSITS.has(c.type):
				var info:Dictionary=model.data.DEPOSITS[c.type]
				if int(c.left)>0:
					host.world.sprite(self,str(info.art),p+Vector2(0,21),.72+.04*mini(6,int(c.left)),Color("#d6c6ab") if warmth<.35 else Color.WHITE)
					# Small remaining-seam indicator integrated into the tile.
					var amount=mini(8,int(c.left))
					for n in range(amount): draw_circle(p+Vector2(-21+n*6,31),2.1,Color("#ccb77f"))
				else: host.world.sprite(self,"rock",p+Vector2(0,18),.35,Color("#857e70"))
			elif model.rand_at(q,1921+host.cave_depth)>.78:
				host.world.sprite(self,"cave_stalagmite",p+Vector2(23,17),.48,Color("#9b978a"))
	# Focus follows feet, not the top of the illustration.
	var sel=screen_point(host.cave_pos)
	draw_style_box(_outline_box(),Rect2(sel-STEP*.5+Vector2(1,1),STEP-Vector2(2,2)))
	var kind:String=host.world.resident_kind("founder")
	host.world.sprite(self,kind,point+Vector2(0,23),1.04,Color("#f0dec0"),clock*10.0,point.distance_to(goal)>2.0,face)
	if model.w.cave_lamp:
		var flame=point+Vector2(16,-25)
		for i in range(4,0,-1): draw_circle(flame,float(i)*5,Color(1.0,.65,.25,.035))
		draw_line(flame+Vector2(0,6),flame+Vector2(0,16),Color("#8b6442"),3.0,true)
		draw_circle(flame,3.3+sin(clock*11)*.7,Color("#fac57c"))

func _round_box(color:Color,r:int) -> StyleBoxFlat:
	var b=StyleBoxFlat.new()
	b.bg_color=color
	b.set_corner_radius_all(r)
	return b
func _outline_box() -> StyleBoxFlat:
	var b=_round_box(Color(0,0,0,0),14)
	b.set_border_width_all(2)
	b.border_color=Color("#dfc58e")
	return b
