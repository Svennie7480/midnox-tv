extends Control
const RULES=preload("res://puzzle_rules.gd")
const GOLD=Color("#f0c879")
const DARK=Color("#15222d")
const LIGHT=Color("#75e4dc")
const RED=Color("#ec938e")
var h:Dictionary={}
var values:Array=[]
var tile:float=94.0
var origin=Vector2.ZERO
var shown_tone=-1

func setup(data:Dictionary,answer:Array) -> void:
	h=data
	values=answer
	if h.mode!="audio":
		tile=minf(100.0,480.0/float(h.height))
		origin=Vector2((850-float(h.width)*tile)/2.0,(568-float(h.height)*tile)/2.0)
	queue_redraw()

func update_values(a:Array) -> void:
	values=a
	queue_redraw()

func center(p:Vector2i) -> Vector2:
	return origin+(Vector2(p)+Vector2(.5,.5))*tile

func control_rect(p:Vector2i) -> Rect2:
	return Rect2(center(p)-Vector2.ONE*(tile/2-3),Vector2.ONE*(tile-6))

func caption(s:String,p:Vector2,color:Color=GOLD,fs:int=30) -> void:
	var font=ThemeDB.fallback_font
	draw_string(font,p-Vector2(font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x/2,0),s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs,color)

func _draw() -> void:
	if h.is_empty():return
	draw_style_box(make_box(),Rect2(Vector2.ZERO,size))
	if h.mode=="audio":
		draw_line(Vector2(36,125),Vector2(size.x-36,125),Color("#506170"),2)
		if shown_tone>=0:
			var samples=PackedVector2Array()
			for i in range(251):
				var t=i/250.0
				samples.append(Vector2(36+t*(size.x-72),125+sin(t*TAU*(4+shown_tone*3))*55))
			draw_polyline(samples,LIGHT,5,true)
		else:
			caption("Signal bereit",Vector2(size.x/2,100),GOLD,36)
		return
	var walls=RULES.points(h.get("walls",[]))
	var lit={}
	if h.mode=="lamps":lit=RULES.illumination(h,values).lit
	for y in range(int(h.height)):
		for x in range(int(h.width)):
			var p=Vector2i(x,y)
			var c=center(p)
			var rect=Rect2(c-Vector2.ONE*(tile/2-2),Vector2.ONE*(tile-4))
			draw_rect(rect,Color("#35474d") if p in walls else (Color("#625935") if p in lit else DARK))
			draw_rect(rect,Color("#667173") if p in walls else Color("#3e5360"),false,2)
			if p in walls:
				for i in range(3):draw_line(rect.position+Vector2(7,18+24*i),rect.position+Vector2(rect.size.x-7,18+24*i),Color("#788087"),3)
	match h.mode:
		"mirrors":
			var tr=RULES.trace(h,values)
			var path=PackedVector2Array()
			for p in tr.path:
				var c=center(p)
				c=c.clamp(Vector2(20,20),size-Vector2(20,20))
				path.append(c)
			if path.size()>1:
				draw_polyline(path,Color(.3,.9,.95,.16),20,true)
				draw_polyline(path,LIGHT,5,true)
			for i in range(h.mirrors.size()):
				var c=center(RULES.point(h.mirrors[i]))
				var d=Vector2(31,-31) if int(values[i])==0 else Vector2(31,31)
				draw_line(c-d,c+d,GOLD,10,true)
				draw_line(c-d,c+d,Color("#fff8df"),3,true)
				caption("ABCDEFGHIJKLMNOPQRSTUVWXYZ".substr(i,1),c+Vector2(0,35),Color.WHITE,30)
			terminal(RULES.point(h.source),true,true)
			terminal(RULES.point(h.target),false,tr.ok)
		"circuit":
			var result=RULES.circuit(h,values)
			for i in range(values.size()):
				var c=center(Vector2i(i%int(h.width),floori(i/float(h.width))))
				var color=LIGHT if i in result.active else Color("#8797a3")
				var port=int(result.ports[i])
				for j in range(4):
					if port&(1<<j):
						var end=c+Vector2(RULES.DIRS[j])*(tile/2)
						draw_line(c,end,color,14,true)
						if i in result.active:draw_line(c,end,Color("#d9ffff"),3,true)
				draw_circle(c,10,color)
			terminal(RULES.point(h.source),true,true)
			terminal(RULES.point(h.target),false,result.receiver)
		"lamps":
			for i in range(h.lamps.size()):
				var p=RULES.point(h.lamps[i])
				var c=center(p)
				var on=int(values[i])==1
				draw_circle(c,28,GOLD if on else Color("#52616b"))
				draw_arc(c,28,0,TAU,40,Color("#ffe9af") if on else Color("#99afbd"),3,true)
				caption("ABCDEFGHIJKLMNOPQRSTUVWXYZ".substr(i,1),c+Vector2(0,10),DARK if on else Color.WHITE,30)
			for p in RULES.points(h.targets):
				draw_circle(center(p),25,GOLD if p in lit else DARK)
				draw_arc(center(p),25,0,TAU,36,GOLD,5,true)
				caption("✓" if p in lit else "+",center(p)+Vector2(0,10),DARK if p in lit else GOLD,30)
			for p in RULES.points(h.dark):
				draw_circle(center(p),25,RED if p in lit else DARK)
				draw_arc(center(p),25,0,TAU,36,RED,5,true)
				caption("×" if p in lit else "−",center(p)+Vector2(0,10),DARK if p in lit else RED,30)

func terminal(p:Vector2i,source:bool,active:bool) -> void:
	var c=center(p).clamp(Vector2(45,23),size-Vector2(45,23))
	draw_circle(c,19,LIGHT if active else DARK)
	draw_arc(c,19,0,TAU,32,LIGHT if active else GOLD,4,true)
	caption("Q" if source else "E",c+Vector2(0,10),DARK if active else GOLD,27)

func make_box() -> StyleBoxFlat:
	var b=StyleBoxFlat.new()
	b.bg_color=Color("#0d1720")
	b.border_color=Color("#876f4b")
	b.set_border_width_all(2)
	b.set_corner_radius_all(16)
	return b
