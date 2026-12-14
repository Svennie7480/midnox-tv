extends Control
const RULES=preload("res://movement_rules.gd")
const GOLD=Color("#f0c879")
const PAPER=Color("#f5e6c9")
const TEAL=Color("#6edbd6")
const RED=Color("#e7a19a")
const DARK=Color("#172532")
var h:Dictionary={}
var values:Array=[]
var shown_tone=-1

func setup(data:Dictionary,answer:Array) -> void:
	h=data
	update_values(answer)

func update_values(answer:Array) -> void:
	values=answer
	queue_redraw()

func caption(s:String,p:Vector2,color:Color=PAPER,fs:int=36) -> void:
	var font=ThemeDB.fallback_font
	draw_string(font,p-Vector2(font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x*.5,-font.get_ascent(fs)*.36),s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs,color)

func _draw() -> void:
	if h.is_empty():return
	var bg=StyleBoxFlat.new()
	bg.bg_color=Color("#0e1821")
	bg.border_color=Color("#826b48")
	bg.set_border_width_all(2)
	bg.set_corner_radius_all(16)
	draw_style_box(bg,Rect2(Vector2.ZERO,size))
	if h.mode=="balance":
		draw_balance()
		return
	var w=int(h.width)
	var ht=int(h.height)
	var tile=minf((size.x-40)/w,(size.y-40)/ht)
	var origin=(size-Vector2(w,ht)*tile)*.5
	var state=RULES.evaluate(h,values)
	if not state.legal:return
	var grid="".join(h.get("grid",[]))
	for i in range(w*ht):
		var c=origin+(Vector2(i%w,floori(i/float(w)))+Vector2(.5,.5))*tile
		var r=Rect2(c-Vector2.ONE*(tile*.5-2),Vector2.ONE*(tile-4))
		if h.mode=="sliding":
			var v=int(state.board[i])
			if v==0:
				draw_rect(r,Color("#09111c"))
				draw_rect(r,Color("#68818d"),false,2)
				continue
			var correct=v==i+1
			draw_rect(r,Color("#536c68") if correct else Color("#68543a"))
			draw_rect(r,TEAL if correct else GOLD,false,3)
			draw_line(r.position+Vector2(7,8),r.position+Vector2(r.size.x-7,8),Color(1,1,1,.35),3,true)
			caption(str(v),c,PAPER,48 if w>3 else 64)
			continue
		var ch=grid.substr(i,1)
		draw_rect(r,Color("#746249") if ch=="#" else Color("#253844"))
		draw_rect(r,Color("#bc9a6c") if ch=="#" else Color("#40515d"),false,2)
		if ch=="#":
			for n in [1,2]:draw_line(r.position+Vector2(2,r.size.y*n/3),r.position+Vector2(r.size.x-2,r.size.y*n/3),Color("#a48c6d"),2)
		elif h.mode=="maze":
			var keys=int(state.keys)
			if ch in ["A","B"]:
				var open=bool(keys&(1 if ch=="A" else 2))
				if not open:
					draw_rect(r.grow(-6),Color("#796646"))
					draw_rect(r.grow(-6),GOLD,false,3)
				caption(ch,c,TEAL if open else GOLD,36)
			elif ch in ["a","b"] and not keys&(1 if ch=="a" else 2):
				draw_circle(c,tile*.25,GOLD)
				caption(ch.to_upper(),c,DARK,30)
			elif ch=="E":
				draw_rect(r.grow(-7),Color("#3e7667") if keys==3 else Color("#384450"))
				caption("E",c,TEAL if keys==3 else PAPER,38)
		else:
			if i in state.targets:
				draw_circle(c,tile*.29,Color("#8c754a"))
				draw_arc(c,tile*.27,0,TAU,32,GOLD,4,true)
			if i in state.boxes:
				var cr=r.grow(-7)
				draw_rect(cr,Color("#4b7b70") if i in state.targets else Color("#92704b"))
				draw_rect(cr,TEAL if i in state.targets else GOLD,false,3)
				draw_line(cr.position+Vector2(7,7),cr.end-Vector2(7,7),Color("#d0b28d"),4,true)
				draw_line(Vector2(cr.end.x-7,cr.position.y+7),Vector2(cr.position.x+7,cr.end.y-7),Color("#d0b28d"),4,true)
		if i==int(state.pos):
			draw_circle(c,tile*.28,TEAL)
			draw_arc(c,tile*.29,0,TAU,32,Color.WHITE,3,true)
			caption("●",c,DARK,29)

func draw_balance() -> void:
	var state=RULES.balance(h,values)
	if not state.legal:return
	var pivot=Vector2(size.x*.5,210)
	var diff=int(state.right)-int(state.left)
	var tilt=clampf(diff/120.0,-.22,.22)
	var beam=Vector2(360,tilt*360)
	draw_colored_polygon(PackedVector2Array([pivot,Vector2(pivot.x-58,337),Vector2(pivot.x+58,337)]),Color("#886844"))
	draw_line(Vector2(pivot.x-110,337),Vector2(pivot.x+110,337),GOLD,12,true)
	draw_line(pivot-beam,pivot+beam,Color("#86663c"),22,true)
	draw_line(pivot-beam,pivot+beam,GOLD,6,true)
	draw_circle(pivot,19,GOLD)
	for i in range(values.size()):
		var arm=int(h.arms[i])
		var x=arm*113.0
		var top=pivot+Vector2(x,x*tilt)
		var bottom=top+Vector2(0,74)
		draw_line(top,bottom,GOLD,3,true)
		var weight_rect=Rect2(bottom-Vector2(41,0),Vector2(82,62))
		draw_rect(weight_rect,Color("#725937"))
		draw_rect(weight_rect,GOLD,false,3)
		caption(str(state.values[i]),weight_rect.get_center(),PAPER,37)
		caption("ABCDEF".substr(i,1),top-Vector2(0,30),GOLD,34)
		caption(str(absi(arm))+"×",bottom+Vector2(0,91),PAPER,30)
	caption("LINKS  "+str(state.left),Vector2(size.x*.25,size.y-70),TEAL if diff==0 else GOLD,39)
	caption("RECHTS  "+str(state.right),Vector2(size.x*.75,size.y-70),TEAL if diff==0 else GOLD,39)
