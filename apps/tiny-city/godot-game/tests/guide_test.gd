extends SceneTree
const MODEL=preload("res://city_model.gd")
const GUIDE=preload("res://guide.gd")
var failed:=false
func check(ok: bool, what: String) -> void:
	if not ok and not failed:
		failed=true
		print("FAIL guide: ", what)
func _initialize() -> void:
	var c=MODEL.new()
	c.new_world("discover",0,2070)
	c.w.hunger_enabled=false
	c.w.res["Holz"]=0; c.w.res["Stein"]=0
	check(GUIDE.next_goal(c).id=="sammeln", "start "+str(GUIDE.next_goal(c).id))
	c.w.res["Holz"]=20; c.w.res["Stein"]=20; c.w.res["Früchte"]=20
	check(GUIDE.next_goal(c).id=="werkzeug", "werkzeug "+str(GUIDE.next_goal(c).id))
	check(c.learn("werkzeug").ok, "learn werkzeug")
	check(GUIDE.next_goal(c).id=="feuer", "feuer "+str(GUIDE.next_goal(c).id))
	check(c.learn("feuer").ok, "learn feuer")
	check(GUIDE.next_goal(c).id=="lager", "lager "+str(GUIDE.next_goal(c).id))
	var p=Vector2i(40,40)
	for y in range(4):
		for x in range(4): c.w.tiles[c.key(p+Vector2i(x,y))]={"terrain":"grass"}
	var r=c.place("lager",p)
	check(r.ok, "place lager "+str(r.message))
	check(GUIDE.next_goal(c).id in ["heim","partner"], "after lager "+str(GUIDE.next_goal(c).id))
	r=c.place("huette",p+Vector2i(2,2))
	check(r.ok, "place huette "+str(r.message))
	if str(c.w.family.home)=="": c.home_here(p+Vector2i(2,2))
	check(GUIDE.next_goal(c).id=="partner", "partner "+str(GUIDE.next_goal(c).id))
	r=c.meet_partner()
	check(r.ok, "meet "+str(r.message))
	check(GUIDE.next_goal(c).id=="ernten", "ernten "+str(GUIDE.next_goal(c).id))
	check(str(GUIDE.next_goal(c).how).contains("≡ Menü"), "how text")
	var cr=MODEL.new(); cr.new_world("creative",0,2070)
	check(GUIDE.next_goal(cr).is_empty(), "creative")
	check(GUIDE.topics(c).size()>=8, "topics")
	if not failed: print("PASS guide: step chain from gathering to partner, era goals, creative mode without guide, help topics.")
	quit(1 if failed else 0)
