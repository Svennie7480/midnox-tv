extends SceneTree
const MODEL=preload("res://city_model.gd")
func ore(c:CityModel,p:Vector2i,depth:int,kind:String) -> Vector2i:
	var cells=c.cave_map(p,depth)
	for k in cells:
		if cells[k].type==kind and int(cells[k].left)>0: return c.pos(k)
	return Vector2i(-1,-1)
func accessible(c:CityModel,p:Vector2i,depth:int) -> int:
	var todo:Array[Vector2i]=[c.CAVE_ENTRY]
	var visited={c.key(c.CAVE_ENTRY):true}
	while not todo.is_empty():
		var q:Vector2i=todo.pop_front()
		for d in c.DIRECTIONS:
			var n:Vector2i=q+d
			if c.cave_can_walk(p,depth,n) and not visited.has(c.key(n)):
				visited[c.key(n)]=true;todo.append(n)
	return visited.size()
func _initialize() -> void:
	var c=MODEL.new()
	c.new_world("discover",0,2070)
	c.w.hunger_enabled=false;c.w.nature=false;c.w.wildlife_enabled=false
	var p=Vector2i(2,1)
	c.w.tiles[c.key(p)]={"terrain":"cave"}
	assert(c.cave_valid(p) and c.cave_open(p).ok)
	assert(c.w.ach.has("cave_first"))
	var cells=c.cave_map(p,1)
	assert(cells.size()==35 and cells[c.key(c.CAVE_ENTRY)].seen)
	assert(accessible(c,p,1)==cells.values().filter(func(e):return e.type!="wall").size())
	assert(not c.cave_can_walk(p,1,Vector2i(0,0)))
	var q=ore(c,p,1,"flint")
	var n=int(cells[c.key(q)].left)
	assert(c.cave_extract(p,1,q).ok and c.w.res.Feuerstein>0 and int(cells[c.key(q)].left)<n)
	while int(cells[c.key(q)].left)>0: assert(c.cave_extract(p,1,q).ok)
	assert(not c.cave_extract(p,1,q).ok)
	assert(not c.cave_descend(p,1,c.CAVE_STAIRS).ok)
	assert(not c.craft_cave_lamp().ok)
	assert(not c.craft_mine_tool(0).ok)
	c.w.res.Holz=100;c.w.res.Stein=100
	assert(c.learn("werkzeug").ok and c.learn("feuer").ok)
	assert(c.craft_mine_tool(0).ok and c.craft_cave_lamp().ok)
	assert(not c.cave_extract(p,1,ore(c,p,1,"copper")).ok)
	c.w.era=2
	assert(c.cave_descend(p,1,c.CAVE_STAIRS).ok)
	assert(accessible(c,p,2)==c.cave_map(p,2).values().filter(func(e):return e.type!="wall").size())
	assert(not c.cave_descend(p,2,c.CAVE_STAIRS).ok)
	assert(c.cave_extract(p,2,ore(c,p,2,"copper")).ok)
	assert(c.cave_extract(p,2,ore(c,p,2,"tin")).ok)
	assert(not c.cave_extract(p,2,ore(c,p,2,"iron")).ok)
	assert(c.learn("metall").ok and c.w.res.Kupfer>=2 and c.w.res.Metall>=2)
	c.w.insight=100
	assert(c.tech_research("bergbau",0).ok and c.tech_research("bergbau",1).ok)
	assert(c.place("bergwerk",p).ok)
	c.tile(p).mine_preference="tin"
	assert(not c.mine_target(p).is_empty())
	var old=int(c.w.res.Zinnerz)
	assert(c.mine_work(p).ok and int(c.w.res.Zinnerz)>old)
	# Real production with recipes, output and generic construction metal.
	for i in range(3): assert(c.tech_research("handwerk",i).ok)
	var a=Vector2i(10,10)
	for x in range(3): c.w.tiles[c.key(a+Vector2i(x,0))]={"terrain":"grass"}
	assert(c.place("meiler",a).ok)
	assert(c.facility_toggle(a).ok)
	for i in range(9): c.tick()
	assert(c.facility_toggle(a).ok)
	assert(c.collect(a).ok and c.w.res.Holzkohle>=4)
	var b=a+Vector2i.RIGHT
	assert(c.place("kupferofen",b).ok)
	assert(c.select_mining_recipe(b,1).ok)
	c.w.res.Zinnerz=15
	assert(c.facility_toggle(b).ok)
	c.tick()
	assert(c.facility_toggle(b).ok and c.tile(b).facility.stop_after)
	assert(not c.select_mining_recipe(b,0).ok)
	for i in range(12): c.tick()
	assert(not c.tile(b).facility.active and int(c.tile(b).facility.stock)>0)
	assert(c.collect(b).ok and c.w.res.Zinn>0)
	assert(c.select_mining_recipe(b,0).ok)
	c.w.res.Kupfererz=12
	assert(c.facility_toggle(b).ok)
	for i in range(8): c.tick()
	assert(c.facility_toggle(b).ok and c.collect(b).ok)
	assert(c.w.ach.has("smelt_copper"))
	var f=b+Vector2i.RIGHT
	assert(c.place("bronzegiesserei",f).ok)
	assert(c.facility_toggle(f).ok)
	for i in range(8): c.tick()
	assert(c.collect(f).ok and c.w.res.Bronze>0 and c.w.ach.has("smelt_bronze"))
	assert(c.craft_mine_tool(1).ok)
	c.w.era=3
	assert(c.cave_descend(p,2,c.CAVE_STAIRS).ok)
	assert(accessible(c,p,3)==c.cave_map(p,3).values().filter(func(e):return e.type!="wall").size())
	assert(c.cave_extract(p,3,ore(c,p,3,"iron")).ok)
	assert(not c.cave_extract(p,3,ore(c,p,3,"gold")).ok)
	# The mine can be upgraded while preserving all deposits and preferences.
	c.w.res.Bronze=8
	assert(c.upgrade_building(p).ok)
	for i in range(16): c.tick()
	assert(c.building_level(p)==2)
	assert(c.save_game("user://mine-test.json")==OK)
	var copy=MODEL.new()
	assert(copy.load_game("user://mine-test.json"))
	assert(copy.w.mine_tool==1 and 1 in copy.w.mine_tools and copy.w.cave_lamp and copy.w.mine_count==c.w.mine_count)
	assert(copy.cave_map(p,1)[c.key(q)].left==0 and copy.tile(p).mine_preference=="tin")
	print("PASS mining: finite persistent deposits, connected maps, fog reveal, tool and era requirements, 3 floors, directed mining, smelting, recipe stop/switch, bronze and upgrade/save.")
	for k in ["caves","mine_tools","mine_tool","cave_lamp","mine_count"]: c.w.erase(k)
	assert(c.save_game("user://old-mine-test.json")==OK)
	assert(copy.load_game("user://old-mine-test.json") and copy.w.caves.is_empty() and copy.w.res.Bronze==c.w.res.Bronze)
	print("PASS previous-save migration.")
	quit()
