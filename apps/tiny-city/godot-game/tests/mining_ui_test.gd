extends SceneTree
func _initialize() -> void:
	call_deferred("check")
func check() -> void:
	var game=load("res://main.tscn").instantiate()
	root.add_child(game)
	await process_frame
	game.city.new_world("creative",3,2070)
	game.on_title=false
	game.cursor=Vector2i(2,1)
	game.city.w.tiles[game.city.key(game.cursor)]={"terrain":"cave"}
	game.sync_world(true)
	game.open_menu()
	game.enter_cave()
	assert(game.cave.visible and not game.world.visible and game.cave_pos==game.city.CAVE_ENTRY)
	assert(game.cave.chamber!=null)
	assert(game.world.textures.has("ore_copper") and game.world.textures.has("bergwerk"))
	var input=InputEventAction.new()
	input.action="ui_right";input.pressed=true
	game._input(input)
	assert(game.cave_pos==Vector2i(1,2))
	var accept=InputEventAction.new()
	accept.action="ui_accept";accept.pressed=true
	game._input(accept)
	assert(not game.cave_walk_mode)
	game.back_action()
	assert(game.cave_walk_mode)
	for i in range(2,7): game.cave_move(Vector2i(i,2))
	assert(game.cave_pos==game.city.CAVE_STAIRS)
	game.cave_panel(false)
	var b=game.actions.get_child(0)
	assert(b.text=="Tiefer hinabsteigen")
	b.pressed.emit()
	assert(game.cave_depth==2 and game.cave_pos==game.city.CAVE_ENTRY)
	await process_frame
	game.cave_tools_menu()
	assert(game.menu=="Höhlenwerkzeug" and game.cave.visible)
	game.back_action()
	assert(game.menu=="Höhle" and game.cave_walk_mode)
	game.back_action()
	assert(not game.cave.visible and game.world.visible and game.cursor==Vector2i(2,1))
	print("PASS cave view assets, remote movement and OK, action focus/back, floor transition, cave tool menu and return to map.")
	quit()
