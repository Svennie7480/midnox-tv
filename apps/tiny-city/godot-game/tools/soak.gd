extends SceneTree
# Aufruf: ERA=3 SEED=12 TICKS=4000 godot --headless --path . --script res://tools/soak.gd
# Langzeitlauf: großes Dorf, viele Bewohner, tausende Ticks; prüft Fehler, Grenzen und Zeit pro Tick.
const MODEL=preload("res://city_model.gd")
func _initialize():
	var c=MODEL.new()
	c.load_edition()
	c.new_world(OS.get_environment("MODE") if OS.get_environment("MODE")!="" else "discover",int(OS.get_environment("ERA")),int(OS.get_environment("SEED")))
	for r in c.w.res.keys(): c.w.res[r]=int(c.w.res[r])+200
	var placed=0
	var keys=c.data.BUILD.keys()
	for y in range(-10,11,3):
		for x in range(-10,11,3):
			var k=keys[(x*7+y*13+100)%keys.size()]
			if int(c.data.BUILD[k].era)>int(c.w.era) or c.data.BUILD[k].get("water",false): continue
			var was=c.w.mode; c.w.mode="creative"
			if c.place(k,Vector2i(x,y)).ok: placed+=1
			c.w.mode=was
	for k in c.w.construction.keys(): c.w.construction[k].until=0
	var homes=[]
	for k in c.w.tiles:
		if c.w.tiles[k].get("build","") in ["huette","haus","langhaus","gasthaus","arkologie","gemeinschaftshaus"]: homes.append(k)
	if homes.is_empty():
		c.w.tiles[c.key(Vector2i(12,12))]={"terrain":"grass","build":"huette"}; homes.append(c.key(Vector2i(12,12)))
	for n in range(14):
		var id="settler:"+str(c.w.next_resident)
		c.w.next_resident=int(c.w.next_resident)+1
		c.w.residents[id]=c.new_resident("S"+str(n),n%2==0,int(c.w.day)-25-n,n%3,homes[n%homes.size()])
		c.ensure_profile(id)
	c.update_population()
	var t0=Time.get_ticks_usec()
	var worst=0
	var problems={}
	for i in range(int(OS.get_environment("TICKS"))):
		var a=Time.get_ticks_usec()
		c.tick()
		worst=maxi(worst,Time.get_ticks_usec()-a)
		if i%400==0: print("DAY ",c.w.day," people ",c.w.residents.size()," food ",c.w.res.get("Früchte",0)," meals ",c.w.res.get("Mahlzeiten",0))
		if i%50==0:
			for r in c.w.res:
				if int(c.w.res[r])<0: problems["negative "+r]=true
			for id in c.w.residents:
				var p=c.w.residents[id]
				for f in ["mood","energy","hunger"]:
					if p.has(f) and (int(p[f])<0 or int(p[f])>100): problems[f+" out of range"]=true
			if c.w.event.get("kind","")=="haendler" and c.w.event.has("offers"):
				for o in range(c.w.event.offers.size()): c.buy_offer(o)
			c.check_wishes()
	var s=JSON.stringify(c.w)
	var back=JSON.parse_string(s)
	if not back is Dictionary: problems["save roundtrip"]=true
	print("SOAK era=",c.w.era," placed=",placed," day=",c.w.day," people=",c.w.residents.size()," animals=",c.w.animals.size()," avg_ms=",float(Time.get_ticks_usec()-t0)/1000.0/float(OS.get_environment("TICKS"))," worst_ms=",worst/1000.0," wishes_done=",c.w.get("wishes_done",0)," problems=",problems)
	for e in c.w.get("chronicle",[]).slice(-25): print("CHR ",e)
	quit()
