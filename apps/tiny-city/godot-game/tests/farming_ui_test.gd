extends SceneTree
func _initialize() -> void:
	call_deferred("check")
func check() -> void:
	var game=load("res://main.tscn").instantiate()
	root.add_child(game)
	await process_frame
	game.city.new_world("creative",1,2070)
	game.on_title=false
	var p=Vector2i(15,15)
	for y in range(2):
		for x in range(2): assert(game.city.landscape(p+Vector2i(x,y),"grass").ok)
	assert(game.city.place("acker",p).ok)
	for i in range(10): game.city.tick()
	assert(game.city.sow_field(p,"emmer").ok)
	game.city.field_at(p).growth=80.0
	game.cursor=p
	game.sync_world(true)
	game.open_menu()
	assert(game.world.object_entries.filter(func(e):return e.kind=="crop_emmer").size()==24)
	game.field_menu()
	assert(game.actions.get_child_count()>=5)
	game.tech_menu()
	assert(game.actions.get_child_count()==9)
	game.tech_branch_menu("acker")
	assert(game.actions.get_child_count()==10)
	game.tech_detail("acker",0)
	assert(game.actions.get_child_count()==2)
	game.farming_menu()
	assert(game.actions.get_child_count()>=5)
	game.seed_menu()
	assert(game.actions.get_child_count()>=12)
	# Agriculture job selects the actual plot, not a decorative tile.
	game.city.w.residents.founder.home=""
	game.city.w.residents.founder.anchor=game.city.key(p)
	assert(game.city.resident_job("founder","bauer").ok)
	game.city.field_at(p).growth=100.0
	assert(game.city.farm_job_available(p))
	assert(game.city.farm_work(p).ok)
	print("PASS: field sprites per cell, farming and technology UI menus, landworker assigned and crop harvested.")
	quit()
