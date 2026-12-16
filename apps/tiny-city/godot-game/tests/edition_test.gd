extends SceneTree
func free2(c,start:Vector2i) -> Vector2i:
	var q=start
	while true:
		var ok=true
		for y in range(2):
			for x in range(2):
				if not c.tile_free(q+Vector2i(x,y)) or c.w.fences.has(c.key(q+Vector2i(x,y))): ok=false
		if ok: return q
		q.x+=1
		if q.x>start.x+40: q.x=start.x;q.y+=1
	return q
# Amazon-Ausgabe: Stein- und Jungsteinzeit gratis, weitere Epochen und Freies Bauen nur mit Vollversion.
var v
var n=0
func fail(m:String) -> void:
	print("FAIL edition: ",m); quit(1)
func _initialize():
	v=load("res://main.tscn").instantiate()
	root.add_child(v)
func labels() -> Array:
	return v.actions.get_children().filter(func(b):return b is Button).map(func(b):return b.text)
func _process(_dt) -> bool:
	n+=1
	if n!=10: return false
	var c=v.city
	if c.edition!="midnox" or not c.full_version() or c.era_locked(7): fail("midnox edition must be free"); return false
	c.edition="amazon"; c.entitled=false
	if not c.era_locked(2) or c.era_locked(1): fail("lock boundary"); return false
	v.show_title()
	var t=labels()
	if not t.any(func(x):return x.begins_with("Vollversion freischalten")): fail("title buy button "+str(t)); return false
	v.show_eras()
	if not labels().any(func(x):return x.ends_with("Vollversion")): fail("eras locked"); return false
	# gesperrte Epoche führt zur Kaufseite, Zurück zum Titel
	for b in v.actions.get_children():
		if b is Button and b.text.begins_with("Bronzezeit"): b.pressed.emit(); break
	if v.menu!="Vollversion" or not labels()[0].begins_with("Für "): fail("buy page "+str(labels())); return false
	v.back_action()
	if v.menu!="title": fail("back to title"); return false
	# im Spiel: Epochenwechsel zur Bronzezeit gesperrt
	c.new_world("discover",1,2070)
	c.w.milestones={}
	for k in c.data.MILE[1]: c.w.milestones[k]=true
	if c.advance().ok: fail("advance to bronze age without full version"); return false
	v.begin()
	v.progress_menu()
	for b in v.actions.get_children():
		if b is Button and b.text.begins_with("Nächste Epoche"):
			if not b.text.ends_with("Vollversion"): fail("progress label"); return false
			b.pressed.emit(); break
	if v.menu!="Vollversion": fail("progress opens buy page"); return false
	v.back_action()
	if v.menu=="Vollversion": fail("leave buy page"); return false
	# nach dem Kauf ist alles frei
	c.entitled=true
	# Epochenwechsel braucht jetzt auch die Dorfstufe: ein paar verschiedene Gebäude errichten
	for r in c.w.res: c.w.res[r]=200
	var bp=Vector2i(30,30)
	for k in ["huette","haus","lager","garten","markt","werkstatt","brunnen","sitzbank","pfad","blumenkasten"]:
		while not c.tile_free(bp): bp.x+=1
		c.place(k,bp); bp.x+=1
	var wp=free2(c,Vector2i(30,40)); c.place("wunder_steinkreis",wp)
	for i in range(80): c.tick()
	if c.era_locked(8) or not c.advance().ok: fail("entitled advance "+str(c.advance().message)); return false
	print("PASS edition: midnox free, amazon free part (2 eras), locked eras/creative lead to buy page, purchase unlocks all.")
	quit()
	return false
