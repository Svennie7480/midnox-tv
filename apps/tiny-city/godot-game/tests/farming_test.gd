extends SceneTree
const MODEL=preload("res://city_model.gd")
func _initialize() -> void:
	var c=MODEL.new()
	c.new_world("discover",1,2070)
	c.w.hunger_enabled=false
	c.w.nature=false
	c.w.wildlife_enabled=false
	var p=Vector2i(40,40)
	for y in range(4):
		for x in range(4):
			c.w.tiles[c.key(p+Vector2i(x,y))]={"terrain":"grass"}
	c.w.res.Holz=30;c.w.res.Stein=30;c.w.res.Früchte=50;c.w.res.Wasser=3;c.w.res.Kompost=3
	assert(c.data.TECH_BRANCHES.size()==7 and c.data.CROPS.size()==12)
	assert(not c.tech_research("acker",2).ok)
	assert(not c.tech_research("acker",1).ok)
	assert(c.tech_research("acker",0).ok)
	assert(c.tech_research("acker",1).ok)
	assert(not c.tech_research("acker",1).ok)
	assert(c.observe_research().ok and not c.observe_research().ok)
	assert(not c.place("regenfass",p+Vector2i(2,0)).ok)
	assert(c.tech_research("wasser",0).ok and c.tech_research("wasser",1).ok)
	assert(c.place("regenfass",p+Vector2i(2,0)).ok)
	assert(c.place("acker",p).ok)
	assert(c.occupied_plot(p+Vector2i(1,1)))
	assert(c.field_at(p).is_empty())
	for i in range(12): c.tick()
	assert(c.building(p)=="acker" and not c.field_at(p).is_empty())
	assert(c.sow_field(p+Vector2i(1,1),"emmer").ok)
	assert(not c.sow_field(p,"barley").ok)
	assert(c.field_water(p).ok)
	assert(c.field_compost(p).ok)
	assert(c.w.seeds.emmer==2)
	c.w.tiles[c.key(p+Vector2i(-1,0))]={"terrain":"water"}
	for i in range(110): c.tick()
	assert(float(c.field_at(p).growth)>=100)
	var before=int(c.w.res.Getreide)
	assert(c.field_harvest(p).ok and int(c.w.res.Getreide)>before and c.w.seeds.emmer==4)
	assert(c.sow_field(p,"peas").ok and c.w.ach.has("fruchtfolge"))
	c.w.day=94
	var g=float(c.field_at(p).growth)
	c.farm_tick(false)
	assert(is_equal_approx(g,float(c.field_at(p).growth)))
	assert(c.tech_research("lager",0).ok and c.tech_research("lager",1).ok)
	assert(c.preserve_food("Früchte").ok and c.w.res["Wintervorräte"]>=4)
	var reserve=int(c.w.res["Wintervorräte"])
	assert(c.consume_food() and int(c.w.res["Wintervorräte"])==reserve-1)
	c.w.weather="regen";c.w.weather_enabled=true
	c.farm_tick(true)
	assert(c.tile(p+Vector2i(2,0)).water>0)
	assert(c.rain_collect(p+Vector2i(2,0)).ok)
	assert(c.save_game("user://farming-test.json")==OK)
	var copy=MODEL.new()
	assert(copy.load_game("user://farming-test.json"))
	assert(copy.field_at(p).crop=="peas" and copy.w.tech.has("acker_1"))
	print("PASS farming: 12 crop definitions, research gates/points, multi-cell fields, watering, compost, crop rotation, food storage, rain barrel, winter dormancy, saved growth and technology.")
	c.new_world("creative",7,2070)
	p=Vector2i(50,50)
	for y in range(2):
		for x in range(2): assert(c.landscape(p+Vector2i(x,y),"grass").ok)
	assert(c.place("gewaechshaus",p).ok)
	for i in range(30): c.tick()
	c.w.day=94
	assert(c.sow_field(p,"cotton").ok)
	for i in range(100): c.farm_tick(false)
	assert(c.field_harvest(p).ok and int(c.w.res.Fasern)>0)
	for i in range(8): assert(c.tech_research("bau",i).ok)
	assert(not c.tech_research("bau",8).ok)
	assert(c.remove(p).ok and c.field_at(p).is_empty() and not c.occupied_plot(p+Vector2i(1,1)))
	# Old-format saves gain the new keys without losing old data.
	c.w.erase("fields");c.w.erase("seeds");c.w.erase("tech");c.w.erase("insight")
	assert(c.save_game("user://old-farm-test.json")==OK)
	assert(copy.load_game("user://old-farm-test.json") and copy.w.has("fields") and copy.w.has("tech") and copy.w.res.Fasern>0)
	print("PASS greenhouse winter growth, creative free technology with era gates, removal, migration.")
	quit()
