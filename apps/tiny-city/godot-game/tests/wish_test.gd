extends SceneTree
const MODEL=preload("res://city_model.gd")
func fail(m:String) -> void:
	print("FAIL wish: ",m); quit(1)
func _initialize() -> void:
	var c=MODEL.new()
	c.new_world("creative",4,2070)
	c.w.hunger_enabled=false
	for y in range(-6,7):
		for x in range(-6,7): c.w.tiles[c.key(Vector2i(10+x,10+y))]={"terrain":"grass"}
	if not c.place("huette",Vector2i(10,10)).ok: return fail("hut")
	var id="settler:"+str(c.w.next_resident)
	c.w.residents[id]=c.new_resident("Wunschtest",true,int(c.w.day)-20,0,c.key(Vector2i(10,10)))
	c.ensure_profile(id)
	# Wünsche entstehen von selbst über die Tage
	var got=false
	for d in range(12):
		c.wish_day(); c.w.day=int(c.w.day)+1
		if c.wish_text(id)!="": got=true;break
	if not got: return fail("no wish assigned")
	# Bauwunsch: Bank neben das Haus stellen erfüllt ihn
	var r=c.w.residents[id]
	r.wish="bank"; r.wish_day=int(c.w.day); r.wish_tick=int(c.w.tick)
	if c.check_wishes(): return fail("bank wish fulfilled without bench")
	var mood=int(r.mood)
	if not c.place("sitzbank",Vector2i(12,11)).ok: return fail("bench")
	if not c.check_wishes(): return fail("bench did not fulfil wish")
	if c.wish_text(id)!="" or int(r.mood)<=mood or not c.w.ach.has("wunsch"): return fail("fulfil effects")
	if not c.resident_status(id).contains("Stimmung"): return fail("status")
	# Gesprächswunsch: erst nach dem Gespräch erfüllt
	r.wish="gespraech"; r.wish_day=int(c.w.day); r.wish_tick=int(c.w.tick)+1
	c.w.tick=int(c.w.tick)+1
	if c.check_wishes(): return fail("talk wish early")
	if not c.resident_status(id).contains("Wunsch: ein Gespräch mit dir"): return fail("status wish line")
	c.w.residents[id].last_talk=-1
	if not c.resident_talk(id).ok or not c.check_wishes(): return fail("talk wish")
	# Unerfüllte Wünsche verfallen nach einigen Tagen
	r.wish="brunnen"; r.wish_day=int(c.w.day)
	c.w.day=int(c.w.day)+c.WISH_DAYS
	c.wish_day()
	if c.wish_text(id)!="": return fail("wish did not expire")
	print("PASS wish: wishes appear, building/talk wishes fulfil with mood and achievement, unmet wishes expire.")
	quit()
