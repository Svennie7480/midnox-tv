extends CanvasLayer
# Kurzes midnox.de-Intro beim Start (ca. 2 s). Jede Taste oder Berührung überspringt es.
# Nimmt keinen Fokus weg: das Menü darunter bleibt ausgewählt.
const HOLD := 1.6
const FADE := 0.35
var root_c: Control
var bar: TextureRect
var bar_w := 0.0
var t := 0.0
var closing := false

func _ready() -> void:
	layer=100
	root_c=Control.new()
	root_c.set_anchors_preset(Control.PRESET_FULL_RECT)
	root_c.mouse_filter=Control.MOUSE_FILTER_STOP
	add_child(root_c)
	var bg=ColorRect.new()
	bg.color=Color("#0f1018")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter=Control.MOUSE_FILTER_IGNORE
	root_c.add_child(bg)
	var size=get_viewport().get_visible_rect().size
	var logo=TextureRect.new()
	logo.texture=load("res://art/midnox_intro_logo.png")
	logo.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	logo.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var lw=size.x*.62
	var lh=lw*float(logo.texture.get_height())/float(logo.texture.get_width())
	logo.position=Vector2((size.x-lw)/2.0,size.y*.5-lh*.75)
	logo.size=Vector2(lw,lh)
	logo.mouse_filter=Control.MOUSE_FILTER_IGNORE
	root_c.add_child(logo)
	var bw=lw*.42
	var by=logo.position.y+lh+size.y*.07
	var track=ColorRect.new()
	track.color=Color(1,1,1,.13)
	track.position=Vector2((size.x-bw)/2.0,by)
	track.size=Vector2(bw,maxf(3.0,size.y*.0045))
	root_c.add_child(track)
	var g=Gradient.new()
	g.set_color(0,Color("#8a2be2")); g.set_color(1,Color("#00e5ff"))
	var gt=GradientTexture2D.new()
	gt.gradient=g; gt.width=256; gt.height=4
	bar=TextureRect.new()
	bar.texture=gt
	bar.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	bar.stretch_mode=TextureRect.STRETCH_SCALE
	bar.position=track.position
	bar.size=Vector2(0,track.size.y)
	bar_w=bw
	root_c.add_child(bar)
	var tag=Label.new()
	tag.text="Apps, Spiele & mehr auf midnox.de"
	tag.add_theme_font_size_override("font_size",int(maxf(14.0,size.y*.03)))
	tag.add_theme_color_override("font_color",Color("#b9bdcc"))
	tag.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	tag.position=Vector2(0,by+size.y*.035)
	tag.size=Vector2(size.x,size.y*.06)
	root_c.add_child(tag)
	root_c.modulate.a=0.0
	create_tween().tween_property(root_c,"modulate:a",1.0,FADE)

func _process(dt:float) -> void:
	t+=dt
	bar.size.x=bar_w*minf(1.0,t/(FADE+HOLD))
	if t>=FADE+HOLD: close()

func _input(e:InputEvent) -> void:
	if closing: return
	if (e is InputEventKey or e is InputEventJoypadButton or e is InputEventScreenTouch or e is InputEventMouseButton or e is InputEventAction) and e.is_pressed():
		get_viewport().set_input_as_handled()
		if t>0.25: close()
	elif e is InputEventKey or e is InputEventJoypadButton or e is InputEventAction:
		get_viewport().set_input_as_handled()

func close() -> void:
	if closing: return
	closing=true
	var tw=create_tween()
	tw.tween_property(root_c,"modulate:a",0.0,FADE)
	tw.tween_callback(queue_free)
