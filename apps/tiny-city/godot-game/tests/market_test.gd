extends SceneTree
const MODEL=preload("res://city_model.gd")
func fail(m:String) -> void:
	print("FAIL market: ",m); quit(1)
func _initialize() -> void:
	var c=MODEL.new()
	c.new_world("discover",2,2070)
	c.w.hunger_enabled=false
	for y in range(-6,7):
		for x in range(-6,7): c.w.tiles[c.key(Vector2i(10+x,10+y))]={"terrain":"grass"}
	c.w.res["Holz"]=50; c.w.res["Stein"]=50; c.w.res["Früchte"]=40; c.w.res["Münzen"]=0
	c.w.milestones["markt"]=true
	var m=Vector2i(10,10)
	c.w.tiles[c.key(m)]={"terrain":"grass","build":"markt"}
	# Jahreszeiten: Essen im Winter teurer als im Sommer, Holz im Winter teurer
	var day0=int(c.w.day)
	c.w.day=31+5
	var summer_fruit=c.season_factor("Früchte"); var summer_wood=c.season_factor("Holz")
	c.w.day=91+5
	if c.season_index()!=3: return fail("winter index")
	if not (c.season_factor("Früchte")>summer_fruit and c.season_factor("Holz")>summer_wood): return fail("seasonal factors")
	c.w.day=day0
	# Verkaufen und Kaufen
	var price=c.market_sell_price("Holz",m)
	var r=c.market_sell("Holz",5,m)
	if not r.ok or int(c.w.res["Münzen"])!=price*5 or int(c.w.res["Holz"])!=45: return fail("sell "+str(r))
	if c.market_sell_price("Holz",m)>c.market_buy_price("Holz") and c.market_deals().wanted!="Holz": return fail("spread")
	var coins=int(c.w.res["Münzen"])
	var bp=c.market_buy_price("Stein")
	r=c.market_buy("Stein",1)
	if not r.ok or int(c.w.res["Münzen"])!=coins-bp: return fail("buy")
	c.w.res["Münzen"]=0
	if c.market_buy("Stein",1).ok: return fail("buy without coins")
	if not c.w.ach.has("markttag"): return fail("achievement")
	var d=c.market_deals()
	if d.deal=="" or d.deal==d.wanted: return fail("deals")
	if c.market_known("Gold"): return fail("gold known in bronze age")
	# Händlerkarren
	c.w.event={"kind":"haendler","until":int(c.w.day)+3,"used":false,"place":c.key(m+Vector2i(1,1)),"offers":c.trader_offers()}
	if c.w.event.offers.size()<2: return fail("offers")
	c.w.res["Münzen"]=500
	var animals=c.w.animals.size()
	for i in range(c.w.event.offers.size()):
		var o=c.w.event.offers[i]
		var res=c.buy_offer(i)
		if not res.ok: return fail("offer "+str(o)+" "+str(res))
		if o.kind=="animal" and c.w.animals.size()!=animals+1: return fail("animal placed")
	if c.buy_offer(0).ok: return fail("sold twice")
	print("PASS market: seasonal prices, sell/buy with coins and spread, daily deals, era goods, trader cart offers incl. animal.")
	quit()
