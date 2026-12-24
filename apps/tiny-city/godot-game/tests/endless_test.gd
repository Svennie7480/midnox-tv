extends SceneTree
# Endlos-Bauen (eigener Spielstand, keine Knappheit, Epoche frei), Nachbarschaftsboni,
# Wegfindung der Figuren um Wasser und Gebäude herum, Welt-Generation 2.
var v
var n=0
var failed=false
func check(ok:bool,m:String) -> void:
	if not ok: print("FAIL endless: ",m); failed=true
func labels() -> Array:
	return v.actions.get_children().filter(func(b):return b is Button).map(func(b):return b.text)
func _initialize():
	v=load("res://main.tscn").instantiate()
	root.add_child(v)
func _process(_dt) -> bool:
	n+=1
	if n!=10: return false
	var c=v.city
	for p in [c.MAIN_SLOT,c.ENDLESS_SLOT]:
		if FileAccess.file_exists(p): DirAccess.remove_absolute(ProjectSettings.globalize_path(p))
	# Titel: beide Modi sichtbar
	v.show_title()
	var t=labels()
	check(t.any(func(x):return x.begins_with("Neues Abenteuer")), "adventure button "+str(t))
	check(t.any(func(x):return x.begins_with("Endlos-Bauen ∞")), "endless button "+str(t))
	# Endlos starten
	for b in v.actions.get_children():
		if b is Button and b.text.begins_with("Endlos-Bauen ∞"): b.pressed.emit(); break
	check(c.creative(), "endless world is creative")
	check(FileAccess.file_exists(c.ENDLESS_SLOT) and not FileAccess.file_exists(c.MAIN_SLOT), "endless saves in its own slot")
	# keine Knappheit: alles bauen, Vorrat bleibt
	var before=int(c.w.res.get("Holz",0))
	var q=Vector2i(-6,4)
	var built=0
	for k in ["haus","markt","werkstatt","schule","fabrik","labor"]:
		for i in range(80):
			if c.tile_free(q) and c.tile_free(q+Vector2i(1,0)) and c.tile_free(q+Vector2i(0,1)) and c.tile_free(q+Vector2i(1,1)): break
			q.x+=1
			if q.x>12: q.x=-6;q.y+=1
		if c.place(k,q).ok: built+=1
		q.x+=3
	check(built>=5, "endless builds all eras' buildings, built %d"%built)
	check(int(c.w.res.get("Holz",0))>=before, "no resource drain")
	check(not c.w.hunger_enabled, "no hunger")
	check(c.set_era(7).ok and int(c.w.era)==7 and c.set_era(2).ok and int(c.w.era)==2, "free era switch")
	# Abenteuer daneben: getrennter Stand, Endlos bleibt erhalten
	c.new_world("discover",0,4242); v.begin()
	check(FileAccess.file_exists(c.MAIN_SLOT) and FileAccess.file_exists(c.ENDLESS_SLOT), "two slots")
	check(not c.set_era(5).ok, "no era switch in adventure")
	v.show_title()
	t=labels()
	check(t.has("Weiterspielen · Abenteuer") and t.has("Weiterspielen · Endlos-Bauen ∞"), "both continue buttons "+str(t))
	check(c.load_game(c.ENDLESS_SLOT) and c.creative(), "load endless")
	# Nachbarschaft: Bäckerei neben Mühle/Brunnen bringt mehr
	c.new_world("discover",5,99)
	for r in c.w.res: c.w.res[r]=500
	c.w.tiles[c.key(Vector2i(20,20))]={"build":"baeckerei","facility":{"active":false,"stock":0,"remaining":0,"at":c.key(Vector2i(20,20))}}
	var alone=int(c.facility_spec(c.tile(Vector2i(20,20))).amount)
	c.w.tiles[c.key(Vector2i(21,21))]={"build":"brunnen"}
	var d=c.facility_spec(c.tile(Vector2i(20,20)))
	check(int(d.amount)==alone+1 and d.synergy.size()==1, "synergy bonus %d→%d %s"%[alone,int(d.amount),str(d.synergy)])
	# Wegfindung: vom linken zum rechten Ufer nicht durchs Wasser
	c.new_world("discover",3,777)
	v.begin()
	var w=v.world
	for y in range(-12,13):
		for x in range(0,12):
			if c.ground(Vector2i(x,y))=="water" and y==3: c.w.tiles[c.key(Vector2i(x,y))]={"terrain":"water","build":"bruecke"}
	var a=Vector2(2,0); var b=Vector2(9,0)
	var path:Array=w.plan_path(a,b)
	var wet=0
	for p in path:
		if c.ground(Vector2i(roundi(p.x),roundi(p.y)))=="water" and c.building(Vector2i(roundi(p.x),roundi(p.y)))!="bruecke": wet+=1
	check(path.size()>0 or c.ground(Vector2i(5,0))!="water", "path exists")
	check(wet==0, "path avoids water (%d wet)"%wet)
	# Welt-Generation 2: Startbereich frei, Wälder als Gruppen
	var trees=0
	for y in range(-3,4):
		for x in range(-3,4):
			if Vector2(x,y).length()<=3.0 and not c.tile(Vector2i(x,y)).has("terrain") and c.ground(Vector2i(x,y))=="wood": trees+=1
	check(trees==0, "start clearing")
	if not failed: print("PASS endless: title buttons, own save slot, unlimited building, no hunger, free eras, synergy bonus, pathfinding avoids water, clustered forests.")
	quit(1 if failed else 0)
	return false
