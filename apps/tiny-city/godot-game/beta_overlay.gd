extends CanvasLayer
# Beta-Kennzeichnung: immer sichtbar, über allem (auch Titel, Menüs, Höhle, Innenräume).
# Eckband „BETA“ oben links + midnox.de-Plakette oben in der Mitte. Nimmt keine Eingaben weg.
var version := ""
var root_c: Control

func _ready() -> void:
	layer=90
	root_c=Control.new()
	root_c.set_anchors_preset(Control.PRESET_FULL_RECT)
	root_c.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(root_c)
	root_c.draw.connect(_paint)
	# Plakette: midnox.de-Logo + BETA-Testversion
	var pill=PanelContainer.new()
	pill.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var sb=StyleBoxFlat.new()
	sb.bg_color=Color("#141522e8")
	sb.set_corner_radius_all(14)
	sb.border_color=Color("#ff8a1e")
	sb.set_border_width_all(2)
	sb.content_margin_left=12; sb.content_margin_right=12; sb.content_margin_top=4; sb.content_margin_bottom=4
	pill.add_theme_stylebox_override("panel",sb)
	var h=HBoxContainer.new()
	h.add_theme_constant_override("separation",10)
	h.mouse_filter=Control.MOUSE_FILTER_IGNORE
	pill.add_child(h)
	var logo=TextureRect.new()
	logo.texture=load("res://art/midnox_logo.png")
	logo.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	logo.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	logo.custom_minimum_size=Vector2(118,18)
	logo.mouse_filter=Control.MOUSE_FILTER_IGNORE
	h.add_child(logo)
	var tag=Label.new()
	tag.text="BETA"
	tag.add_theme_font_size_override("font_size",18)
	tag.add_theme_color_override("font_color",Color("#ffb35c"))
	tag.mouse_filter=Control.MOUSE_FILTER_IGNORE
	h.add_child(tag)
	var info=Label.new()
	info.text="Testversion "+version+" · nicht final"
	info.add_theme_font_size_override("font_size",14)
	info.add_theme_color_override("font_color",Color("#d8d3c4"))
	info.mouse_filter=Control.MOUSE_FILTER_IGNORE
	h.add_child(info)
	root_c.add_child(pill)
	pill.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	pill.grow_horizontal=Control.GROW_DIRECTION_BOTH
	pill.position.y=104
	get_viewport().size_changed.connect(root_c.queue_redraw)

func _paint() -> void:
	# Diagonales Eckband oben links
	var c=root_c
	var w=124.0
	var band=30.0
	var a=Vector2(0,w-band*1.41); var b=Vector2(w-band*1.41,0); var d=Vector2(w,0); var e=Vector2(0,w)
	c.draw_colored_polygon(PackedVector2Array([Vector2(0,w+4),Vector2(w+4,0),Vector2(w+8,0),Vector2(0,w+8)]),Color(0,0,0,.25))
	c.draw_colored_polygon(PackedVector2Array([a,b,d,e]),Color("#ff7a12"))
	c.draw_line(a,b,Color("#ffd29b"),2.0,true)
	c.draw_line(e,d,Color("#b84f00"),2.0,true)
	var font=ThemeDB.fallback_font
	var txt="BETA"
	var fs=22
	var tw=font.get_string_size(txt,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x
	c.draw_set_transform(Vector2(w*.5-band*.35,w*.5-band*.35),-PI/4.0,Vector2.ONE)
	c.draw_string(font,Vector2(-tw*.5,fs*.36),txt,HORIZONTAL_ALIGNMENT_LEFT,-1,fs,Color.WHITE)
	c.draw_set_transform(Vector2.ZERO,0.0,Vector2.ONE)
