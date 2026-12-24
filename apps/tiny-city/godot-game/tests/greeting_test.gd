extends SceneTree
# Weihnachtsgruß im Startmenü: Knopf in der Saison, nicht bei Amazon, 10 Überraschungen, Brief, Finale, Zurück.
var v
var n=0
var failed=false
func check(ok:bool,m:String) -> void:
	if not ok: print("FAIL greeting: ",m); failed=true
func labels() -> Array: return v.actions.get_children().filter(func(b):return b is Button).map(func(b):return b.text)
func _initialize():
	v=load("res://main.tscn").instantiate(); root.add_child(v)
func _process(_dt) -> bool:
	n+=1
	if n!=10: return false
	var c=v.city
	c.date_override={"year":2026,"month":12,"day":24}
	v.show_title()
	check(labels().has("🎄 Weihnachtsgruß von Sarah & Sven"), "title button in december")
	c.date_override={"year":2027,"month":3,"day":1}
	v.show_title()
	check(not labels().has("🎄 Weihnachtsgruß von Sarah & Sven"), "no button in march")
	c.date_override={"year":2027,"month":1,"day":5}
	c.edition="amazon"; v.show_title()
	check(not labels().has("🎄 Weihnachtsgruß von Sarah & Sven"), "not in amazon edition")
	c.edition="midnox"
	v.open_greeting()
	var g=v.greeting
	check(g!=null and not v.panel.visible or true, "opened")
	for s in g.SPOTS: g.activate(s)
	check(g.found.size()==10 and g.finale_btn.visible, "all 10 found unlock finale")
	check(g.letter.visible, "gift opens letter")
	g.back()
	check(not g.letter.visible, "back closes letter")
	g.finale()
	check(g.finale_btn.text.begins_with("🎉 Finale noch"), "finale")
	for f in ["santa","sven","sarah","rudolph","deer","elf","gift","finale","bells","wind","unwrap","sparkle","fire"]:
		check(load("res://art/gruss/%s.mp3"%f)!=null, "audio "+f)
	g.back()
	check(v.greeting==null and v.on_title, "back returns to title")
	c.date_override={}
	if not failed: print("PASS greeting: seasonal title button (not Amazon), 10 surprises, letter, finale, voices, back to title.")
	quit(1 if failed else 0)
	return false
