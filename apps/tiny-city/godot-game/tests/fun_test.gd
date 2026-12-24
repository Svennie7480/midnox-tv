extends SceneTree
const MODEL=preload("res://city_model.gd")
const FUN=preload("res://fun.gd")
var failed:=false
func check(ok: bool, what: String) -> void:
	if not ok and not failed:
		failed=true
		print("FAIL fun: ", what)
func _initialize() -> void:
	var c=MODEL.new()
	c.new_world("discover",1,2070)
	# Ruhm: Stufen und Belohnung
	check(FUN.fame_info(c).level==1, "start level")
	var ups=FUN.add_fame(c,FUN.fame_need(1)+FUN.fame_need(2))
	check(ups==[2,3], "levelups "+str(ups))
	var h=int(c.w.res.Holz)
	check(FUN.level_reward(c,3).contains("Holz") and int(c.w.res.Holz)>h, "reward")
	# Glücksfund
	var f=FUN.lucky_find(c,1.0)
	check(not f.is_empty() and str(f.gain).begins_with("+"), "find")
	check(FUN.lucky_find(c,0.0).is_empty(), "no find")
	# Tagesbonus: einmal pro Tag
	var d=FUN.daily_bonus(c)
	check(not d.is_empty() and int(d.streak)==1, "daily")
	check(FUN.daily_bonus(c).is_empty(), "daily once")
	# Alle Ereignisse und alle Wahlmöglichkeiten durchspielen
	var ids=["woelfe","unwetter","wanderer","beeren","bienen","krank","haendler","sternschnuppe","fels","heilerin","erntedank","hochwasser"]
	for id in ids:
		for i in range(20):
			var e=FUN.event_def(c,id)
			check(not e.is_empty() and e.choices.size()>=2, "event "+id)
			for ch in e.choices:
				c.w.res.Holz=50; c.w.res.Früchte=50; c.w.res.Stein=50
				var r=FUN.resolve(c,ch[2],ch[1])
				check(r.has("message") and str(r.message)!="Nichts geschieht.", "outcome "+str(ch[2]))
	# Kosten werden geprüft
	c.w.res.Holz=0
	check(not FUN.resolve(c,"woelfe_fackel",{"Holz":2}).ok, "cost check")
	# Ereignis-Takt und Freies Bauen
	c.w.day=5; c.w.tick=1000; c.w.erase("next_event_tick")
	check(not FUN.event_due(c), "first schedule")
	c.w.tick=int(c.w.next_event_tick)
	check(FUN.event_due(c), "due")
	check(not FUN.pick_event(c).is_empty(), "pick")
	var cr=MODEL.new(); cr.new_world("creative",0,2070)
	check(FUN.add_fame(cr,999).is_empty() and FUN.daily_bonus(cr).is_empty(), "creative no rewards")
	if not failed: print("PASS fun: fame levels and rewards, lucky finds, daily bonus once per day, 12 events with all choices, cost checks, schedule.")
	quit(1 if failed else 0)
