extends SceneTree
var failures=0
func check(c:bool,msg:String) -> void:
	if not c:
		failures+=1
		push_error(msg)
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	var scene=load("res://main.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	check(scene.screen_kind=="title","title loaded")
	scene.new_game()
	check(scene.room_buttons.size()==5,"five selectable objects")
	check(scene.room_buttons[0].has_focus(),"default focus")
	check("Notiz lesen" in scene.footer.text,"dynamic footer")
	scene.room_buttons[0].pressed.emit()
	check(scene.modal_kind=="note","OK opens letter")
	scene.back()
	check(scene.screen_kind=="room","back to room")
	scene.room_buttons[1].pressed.emit()
	check(scene.modal_kind=="chest","chest UI")
	for s in scene.model.room.chest_solution:scene.select_symbol(s)
	scene.apply_result(scene.model.solve_chest(scene.chest_sequence))
	check(scene.modal_kind=="chest_open","chest reveal")
	scene.back()
	scene.room_buttons[3].pressed.emit()
	check(scene.modal_kind=="cabinet","cabinet UI")
	scene.back()
	scene.room_buttons[2].pressed.emit()
	check(scene.modal_kind=="focus","focus UI")
	for i in range(3):
		for n in range(scene.model.room.focus_dials[i].correct):scene.cycle_dial(i)
	scene.apply_result(scene.model.solve_focus(scene.dials))
	check(scene.modal_kind=="observations","observations UI")
	scene.back()
	scene.room_buttons[4].pressed.emit()
	check(scene.modal_kind=="door","door UI")
	for d in scene.model.door_code():scene.digit(d)
	scene.apply_result(scene.model.solve_door(scene.code))
	check(scene.screen_kind=="win","win UI")
	scene.show_title()
	scene.new_game()
	scene.show_modal("menu")
	scene.show_modal("restart")
	scene.back()
	check(scene.modal_kind=="menu","menu back from restart")
	scene.back()
	check(scene.screen_kind=="room","menu back to room")
	scene.show_hint()
	check(scene.modal_kind=="hint" and scene.model.w.hints==1,"hint")
	scene.fx.stop()
	scene.ambience.stop()
	await create_timer(0.35).timeout
	scene.queue_free()
	await process_frame
	print("UI: ", "PASS" if failures==0 else "FAIL")
	quit(failures)
