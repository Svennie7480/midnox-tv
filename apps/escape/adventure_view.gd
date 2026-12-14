extends Control
const Rules=preload("res://adventure_rules.gd")
const GOLD=Color("#f0c879")
const PAPER=Color("#f5e6c9")
const TEAL=Color("#73ddd2")
const RED=Color("#ef9b91")
const DARK=Color("#152433")
const muted=Color("#7f8f99")
var h:Dictionary={}
var values:Array=[]
const GLYPHS={"Sonne":"☀","Mond":"☾","Stern":"★","Krone":"♛","Welle":"≈","Blatt":"❧","Ring":"○","Feder":"❯","Auge":"◇"}

func setup(data:Dictionary,answer:Array) -> void:
	h=data
	update_values(answer)

func update_values(answer:Array) -> void:
	values=answer
	queue_redraw()

func caption(s:String,p:Vector2,c:Color=PAPER,fs:int=34) -> void:
	var f=ThemeDB.fallback_font
	draw_string(f,p-Vector2(f.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x*.5,-f.get_ascent(fs)*.36),s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs,c)

func frame(r:Rect2,fill:Color,stroke:Color=muted) -> void:
	draw_rect(r,fill)
	draw_rect(r,stroke,false,3)

func _draw() -> void:
	if h.is_empty():return
	var style=StyleBoxFlat.new()
	style.bg_color=Color("#0e1821")
	style.border_color=Color("#826b48")
	style.set_border_width_all(2)
	style.set_corner_radius_all(16)
	draw_style_box(style,Rect2(Vector2.ZERO,size))
	var result=Rules.evaluate(h,values)
	if not result.legal:return
	match str(h.mode):
		"hidden":draw_hidden()
		"geartrain":draw_gears(result)
		"pipes":draw_pipes(result)
		"timing":draw_timing(result)

func draw_hidden() -> void:
	var tw=248.0
	var th=166.0
	var origin=Vector2((size.x-3*tw)*.5,(size.y-3*th)*.5)
	for i in range(9):
		var r=Rect2(origin+Vector2(i%3*tw,floori(i/3.0)*th)+Vector2(7,7),Vector2(tw-14,th-14))
		var chosen=values.find(i)
		frame(r,Color("#264c4c") if chosen>=0 else Color("#60472e"),TEAL if chosen>=0 else GOLD)
		draw_rect(r.grow(-9),Color("#cbab71") if chosen<0 else TEAL,false,2)
		caption(str(i+1),r.position+Vector2(25,25),PAPER,26)
		caption(str(GLYPHS.get(str(h.motifs[i]),"◇")),r.position+Vector2(r.size.x*.5,60),TEAL if chosen>=0 else GOLD,58)
		caption(str(h.motifs[i]),r.position+Vector2(r.size.x*.5,113),PAPER,32)
		if chosen>=0:
			draw_circle(r.end-Vector2(25,25),18,TEAL)
			caption(str(chosen+1),r.end-Vector2(25,25),DARK,26)

func gear(center:Vector2,teeth:int,color:Color) -> void:
	var radius=teeth*1.8
	var points=PackedVector2Array()
	for n in range(teeth*4):
		var a=TAU*n/(teeth*4)
		var rr=radius+(5 if n%4 in [1,2] else -2)
		points.append(center+Vector2(cos(a),sin(a))*rr)
	draw_colored_polygon(points,color)
	draw_circle(center,radius*.55,Color("#25303a"))
	draw_arc(center,radius*.55,0,TAU,48,GOLD,2,true)
	caption(str(teeth),center,PAPER,32)

func draw_gears(s:Dictionary) -> void:
	for row in range(3):
		var y=100+row*177
		var p=Vector2(166,y)
		var q=Vector2(166+float(h.pair_sums[row])*1.8,y)
		var ok=int(s.pair_sums[row])==int(h.pair_sums[row])
		draw_line(p,q,muted,3,true)
		gear(p,int(s.teeth[row*2]),TEAL if ok else Color("#ad834d"))
		gear(q,int(s.teeth[row*2+1]),TEAL if ok else Color("#ad834d"))
		caption("ABCDEF".substr(row*2,1),p+Vector2(0,82),GOLD,30)
		caption("ABCDEF".substr(row*2+1,1),q+Vector2(0,82),GOLD,30)
		caption("Paar "+"ABCDEF".substr(row*2,2),Vector2(626,y-35),PAPER,31)
		caption(str(s.pair_sums[row])+" / "+str(h.pair_sums[row])+" Zähne",Vector2(626,y+8),TEAL if ok else GOLD,34)
		if row<2:draw_line(Vector2(490,y+67),Vector2(490,y+125),Color("#3c515b"),5,true)

func draw_pipes(s:Dictionary) -> void:
	var pt=[Vector2(425,96),Vector2(237,226),Vector2(613,226),Vector2(110,356),Vector2(425,356),Vector2(740,356),Vector2(100,510),Vector2(315,510),Vector2(535,510),Vector2(750,510)]
	draw_line(Vector2(425,23),pt[0],TEAL,12,true)
	caption("Zulauf "+str(h.supply),Vector2(425,26),PAPER,29)
	for i in range(6):
		for k in range(2):
			var to=int(h.edges[i][k])
			var a:Vector2=pt[i]
			var b:Vector2=pt[to]
			var f=int(s.edge_flow[i][k])
			draw_line(a,b,Color("#495660"),15,true)
			if f>0:draw_line(a,b,TEAL,7,true)
			var mid=a.lerp(b,.57)
			draw_circle(mid,22,DARK)
			caption(str(f),mid,TEAL if f>0 else muted,28)
	for i in range(6):
		draw_circle(pt[i],43,Color("#63503c"))
		draw_arc(pt[i],43,0,TAU,40,GOLD,3,true)
		caption("ABCDEF".substr(i,1),pt[i]-Vector2(0,13),GOLD,30)
		caption(["L","R","L+R"][int(values[i])],pt[i]+Vector2(0,17),PAPER,27)
	for i in range(4):
		var r=Rect2(pt[i+6]-Vector2(77,43),Vector2(154,88))
		var correct=int(s.flow[i+6])==int(h.targets[i])
		frame(r,Color("#244644") if correct else DARK,TEAL if correct else GOLD)
		caption(("Tank "+str(i+1)) if i<3 else "Abfluss",r.position+Vector2(77,19),PAPER,27)
		caption(str(s.flow[i+6])+" / "+str(h.targets[i]),r.position+Vector2(77,58),TEAL if correct else GOLD,34)

func draw_timing(s:Dictionary) -> void:
	var n=int(h.ticks)
	var cell=(size.x-126)/n
	var origin=Vector2(108,112)
	var checkpoints={}
	for c in h.checks:checkpoints[int(c[0])]=int(c[1])
	caption("Takt",Vector2(57,64),GOLD,29)
	for i in range(n):
		var x=origin.x+cell*(i+.5)
		var idx=i+1
		caption(str(idx),Vector2(x,64),GOLD if checkpoints.has(idx) else PAPER,31)
		if checkpoints.has(idx):
			var target=int(checkpoints[idx])
			for j in range(3):
				var y=146+j*90
				draw_rect(Rect2(x-cell*.46,y-39,cell*.92,78),Color("#514734"),false,2)
				draw_arc(Vector2(x,y),24,0,TAU,32,GOLD,3,true)
				if target&(1<<j):draw_circle(Vector2(x,y),20,Color("#665136"))
		if i<s.masks.size():
			var mask=int(s.masks[i])
			for j in range(3):
				var y=146+j*90
				draw_circle(Vector2(x,y),13,TEAL if mask&(1<<j) else Color("#25323f"))
			caption(["A","B","C","·"][int(values[i])],Vector2(x,436),RED if mask==7 else PAPER,31)
		else:caption("—",Vector2(x,436),muted,30)
	for j in range(3):
		caption("ABC".substr(j,1),Vector2(58,146+j*90),PAPER,38)
	caption("Gold = Sollzustand · Türkis = tatsächliches Signal",Vector2(size.x*.5,505),GOLD,31)
