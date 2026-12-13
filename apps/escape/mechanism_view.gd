extends Control
## Native game mechanism art: four independently turning, toothed brass dials.
var angle:float=0.0:
	set(v):
		angle=v
		queue_redraw()
var motion:Tween

func turn_to(direction:int,animate:bool=true) -> void:
	if motion and motion.is_running():motion.kill()
	var target=float(direction)*PI/2.0
	if animate:
		while target<=angle+0.001:target+=TAU
		motion=create_tween()
		motion.tween_property(self,"angle",target,0.22).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	else:angle=target

func _draw() -> void:
	var c=size/2.0
	var r=minf(size.x,size.y)*0.39
	draw_circle(c+Vector2(0,7),r*1.16,Color("#080e16"))
	draw_circle(c,r*1.14,Color("#443b30"))
	draw_arc(c,r*1.12,0,TAU,96,Color("#a18a59"),3,true)
	var teeth=PackedVector2Array()
	for i in range(48):
		var a=TAU*float(i)/48.0+angle
		var rr=r*(1.06 if i%4 in [1,2] else 0.94)
		teeth.append(c+Vector2.from_angle(a)*rr)
	draw_colored_polygon(teeth,Color("#b48b49"))
	var outline=teeth.duplicate()
	outline.append(teeth[0])
	draw_polyline(outline,Color("#54422c"),3,true)
	draw_circle(c,r*0.83,Color("#705537"))
	draw_arc(c,r*0.79,0,TAU,80,Color("#e5be72"),4,true)
	draw_circle(c,r*0.66,Color("#25313c"))
	for i in range(4):
		var v=Vector2.from_angle(-PI/2.0+i*PI/2.0)
		draw_line(c+v*r*0.72,c+v*r*0.56,Color("#f8df9b"),5,true)
	var tip=Vector2.from_angle(angle-PI/2.0)
	var normal=Vector2(-tip.y,tip.x)
	draw_colored_polygon(PackedVector2Array([c+tip*r*0.71,c+tip*r*0.29+normal*r*0.12,c-tip*r*0.25,c+tip*r*0.29-normal*r*0.12]),Color("#f5df9f"))
	draw_circle(c,r*0.115,Color("#c5a16b"))
	draw_circle(c,r*0.056,Color("#403421"))
