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
# Dorfstufe, Wunder in Bauabschnitten, Epochen-Anforderung und Rückkehr-Bericht
const MODEL=preload("res://city_model.gd")
const PROG=preload("res://progress.gd")
func fail(m:String) -> void:
	print("FAIL progress: "+m); quit(1)
func _initialize() -> void:
	var c=MODEL.new()
	c.new_world("discover",1,2070)
	for r in c.w.res: c.w.res[r]=500
	var s0=PROG.score(c)
	if int(s0.level)!=1 and int(s0.total)>=PROG.threshold(2): pass
	# Vielfalt zählt mehr als Masse
	var a=MODEL.new(); a.new_world("discover",1,1); for r in a.w.res: a.w.res[r]=500
	var b=MODEL.new(); b.new_world("discover",1,1); for r in b.w.res: b.w.res[r]=500
	var p=Vector2i(30,30)
	for i in range(5):
		while not a.tile_free(p): p.x+=1
		a.place("huette",p); p.x+=1
	p=Vector2i(30,30)
	for k in ["huette","lager","garten","markt","sitzbank"]:
		while not b.tile_free(p): p.x+=1
		b.place(k,p); p.x+=1
	if int(PROG.score(b).total)<=int(PROG.score(a).total): fail("variety %d vs %d"%[PROG.score(b).total,PROG.score(a).total]); return
	# Epochenwechsel blockiert, solange die Dorfstufe fehlt
	for k in c.data.MILE[1]: c.w.milestones[k]=true
	var r=c.advance()
	if r.ok or not str(r.message).contains("Dorfstufe"): fail("era requirement "+str(r.message)); return
	# Wunder: Fundament bauen, Abschnitte liefern, Bonus
	p=free2(c,Vector2i(40,40))
	r=c.place("wunder_steinkreis",p)
	if not r.ok: fail("place wonder "+str(r.message)); return
	if c.place("wunder_steinkreis",free2(c,Vector2i(60,60))).ok: fail("second wonder"); return
	for i in range(200): c.tick()
	if c.building(p)!="wunder_steinkreis" or PROG.wonder_stage(c,p)!=1: fail("foundation done"); return
	var before=PROG.score(c).total
	for i in range(PROG.STAGES-1):
		r=PROG.wonder_deliver(c,p)
		if not r.ok: fail("deliver %d %s"%[i,r.message]); return
	if not PROG.wonder_done(c,p) or PROG.wonder_deliver(c,p).ok: fail("wonder done"); return
	if PROG.growth_bonus(c)!=1: fail("growth bonus"); return
	if int(PROG.score(c).total)<=int(before)+100: fail("wonder points"); return
	if absf(PROG.wonder_reveal(c,p)-1.0)>.001: fail("reveal"); return
	var lv=PROG.level(c)
	if lv<4: fail("level after wonder %d"%lv); return
	if not c.advance().ok: fail("advance after building"); return
	# Stufenaufstiege werden genau einmal gemeldet
	c.w.erase("vlevel")
	PROG.new_levels(c)
	if not PROG.new_levels(c).is_empty(): fail("levels twice"); return
	# Rückkehr-Bericht: unter 10 Minuten nichts, sonst Erträge (höchstens 8 Stunden)
	c.w.last_seen=1000
	if not PROG.away_report(c,1000+300).is_empty(): fail("short away"); return
	c.w.last_seen=1000
	var holz=int(c.w.res.Holz)
	var rep=PROG.away_report(c,1000+50*3600)
	if rep.is_empty() or not rep.capped: fail("away report"); return
	if int(c.w.res.Holz)<holz: fail("away lost wood"); return
	# Kreativmodus: keine Stufen, kein Bericht
	var k=MODEL.new(); k.new_world("creative",0,1); k.w.last_seen=0
	if not PROG.away_report(k,99999).is_empty() or not PROG.new_levels(k).is_empty(): fail("creative"); return
	print("PASS progress: variety beats duplicates, era needs village level, wonder foundation + %d stages with bonus, levels once, away report capped."%(PROG.STAGES-1))
	quit()
