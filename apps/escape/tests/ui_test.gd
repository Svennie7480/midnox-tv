extends SceneTree
var failures=0
var use_checks=0
func check(c:bool,msg:String) -> void:
	if not c:
		failures+=1
		push_error(msg)
func layout(scene) -> void:
	await process_frame
	var controls:Array[Control]=[]
	var illustrations:Array[Control]=[]
	for c in scene.screen.get_children():
		if c is Label or c is Button:
			controls.append(c)
			var area:Rect2=c.get_meta("layout_rect")
			check(Rect2(48,24,1824,1036).encloses(c.get_rect()),"Outside TV safe region: "+c.text)
			check(c.size.x<=area.size.x+1 and c.size.y<=area.size.y+1,"Unexpected control growth: "+c.text)
			check(c.get_theme_font_size("font_size")>=30,"TV font: "+c.text)
			if c is Label:
				var needed=c.get_line_count()*c.get_line_height()
				check(needed<=c.size.y+2,"Clipped label: "+c.text+" needs "+str(needed)+" px; available "+str(c.size.y))
			elif c is Button:
				var font=c.get_theme_font("font")
				var font_size=c.get_theme_font_size("font_size")
				var max_width=0.0
				for line in c.text.split("\n"):
					max_width=maxf(max_width,font.get_string_size(line,HORIZONTAL_ALIGNMENT_LEFT,-1,font_size).x)
				check(max_width+32+(70 if c.icon else 0)<=c.size.x,"Clipped button: "+c.text)
		elif c is TextureRect and not c.has_meta("decorative_background"):
			illustrations.append(c)
	for i in range(controls.size()):
		for j in range(i+1,controls.size()):
			check(not controls[i].get_rect().intersects(controls[j].get_rect()),"Text/control overlap: "+controls[i].text+" / "+controls[j].text)
		for art in illustrations:
			check(not controls[i].get_rect().intersects(art.get_rect()),"Text/art overlap: "+controls[i].text)
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	var scene=load("res://main.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	check(scene.screen_kind=="title","title loaded")
	await layout(scene)
	check(scene.ambience.playing,"Music starts automatically")
	scene.test_audio()
	check(scene.fx.playing and scene.audio_status.text.begins_with("Tontest:"),"Sound test")
	scene.new_game()
	check(scene.room_buttons.size()==5,"five selectable objects")
	check(scene.room_buttons[0].has_focus(),"default focus")
	check("Notiz lesen" in scene.footer.text,"dynamic footer")
	await layout(scene)
	scene.room_buttons[0].pressed.emit()
	check(scene.modal_kind=="note","OK opens letter")
	await layout(scene)
	scene.back()
	check(scene.screen_kind=="room","back to room")
	scene.show_inventory()
	check(scene.screen_kind=="inventory" and scene.model.inventory_details().size()==1,"legacy inventory opens")
	await layout(scene)
	scene.back()
	scene.room_buttons[1].pressed.emit()
	check(scene.modal_kind=="chest","chest UI")
	await layout(scene)
	for s in scene.model.room.chest_solution:scene.select_symbol(s)
	scene.apply_result(scene.model.solve_chest(scene.chest_sequence))
	check(scene.modal_kind=="chest_open","chest reveal")
	await layout(scene)
	scene.back()
	scene.room_buttons[3].pressed.emit()
	check(scene.modal_kind=="cabinet","cabinet UI")
	await layout(scene)
	scene.back()
	scene.room_buttons[2].pressed.emit()
	check(scene.modal_kind=="focus","focus UI")
	await layout(scene)
	for i in range(3):
		for n in range(scene.model.room.focus_dials[i].correct):scene.cycle_dial(i)
	scene.apply_result(scene.model.solve_focus(scene.dials))
	check(scene.modal_kind=="observations","observations UI")
	await layout(scene)
	scene.back()
	scene.room_buttons[4].pressed.emit()
	check(scene.modal_kind=="door","door UI")
	await layout(scene)
	for d in scene.model.door_code():scene.digit(d)
	scene.apply_result(scene.model.solve_door(scene.code))
	check(scene.screen_kind=="win","win UI")
	await layout(scene)
	scene.show_title()
	scene.new_game()
	scene.show_modal("menu")
	await layout(scene)
	scene.toggle_audio("music")
	check(not scene.ambience.playing,"Music toggle")
	scene.toggle_audio("effects")
	check(not scene.model.effects_enabled,"Effects toggle")
	scene.test_audio()
	check(scene.fx.playing,"Test overrides mute")
	scene.toggle_audio("music")
	scene.toggle_audio("effects")
	scene.show_modal("restart")
	await layout(scene)
	scene.back()
	check(scene.modal_kind=="menu","menu back from restart")
	await layout(scene)
	scene.back()
	check(scene.screen_kind=="room","menu back to room")
	scene.show_hint()
	check(scene.modal_kind=="hint" and scene.model.w.hints==1,"hint")
	await layout(scene)
	scene.back()
	await layout(scene)
	scene.interact("door")
	await layout(scene)
	scene.back()
	scene.interact("telescope")
	await layout(scene)
	scene.back()
	scene.interact("cabinet")
	await layout(scene)
	scene.show_title()
	await layout(scene)
	scene.show_chapters("title")
	await layout(scene)
	check(scene.screen_kind=="chapters" and scene.actions.size()==9,"seven room buttons, next page and back")
	scene.show_chapters("title",1)
	await layout(scene)
	check(scene.chapter_page==1 and scene.actions.size()==10,"second page")
	scene.show_chapters("title",2)
	await layout(scene)
	check(scene.chapter_page==2 and scene.actions.size()==10,"third page")
	scene.show_chapters("title",3)
	await layout(scene)
	check(scene.chapter_page==3 and scene.actions.size()==10,"fourth page")
	scene.show_chapters("title",4)
	await layout(scene)
	check(scene.chapter_page==4 and scene.actions.size()==10,"fifth page")
	scene.show_chapters("title",5)
	await layout(scene)
	check(scene.chapter_page==5 and scene.actions.size()==10,"sixth page")
	var locked=0
	for b in scene.actions:
		if b.disabled:locked+=1
	check(locked==2,"two locked bonus rooms")
	scene.show_chapters("title",6)
	await layout(scene)
	check(scene.chapter_page==6 and scene.actions.size()==9,"last page")
	scene.show_story("title")
	await layout(scene)
	check(scene.screen_kind=="story" and scene.actions.size()==10,"campaign selection")
	check(scene.actions[0].has_focus() and not scene.actions[0].disabled and scene.actions[1].disabled,"campaign starts with first chapter")
	scene.back()
	check(scene.screen_kind=="title","campaign back")

	for r in scene.model.catalog.rooms:
		if r.kind=="legacy":continue
		scene.open_chapter(str(r.id))
		if scene.screen_kind=="mode":
			await layout(scene)
			for b in scene.actions:
				if b.text=="Standard":b.pressed.emit();break
		check(scene.screen_kind=="room","room opened "+str(r.id))
		if r.get("story",0):check(scene.story_audio.playing and scene.story_audio_chapter==int(r.story),"chapter-specific ambience")
		await layout(scene)
		for h in scene.model.room.hotspots:
			if r.get("adventure_pack",false) and str(scene.model.w.zone)!=str(h.zone):
				for b in scene.actions:
					if b.get_meta("zone_id","")==str(h.zone):
						check(not b.disabled,"zone available via remote")
						b.pressed.emit()
						break
				check(str(scene.model.w.zone)==str(h.zone),"connected room switch")
				await layout(scene)
			if h.get("mode","")=="combine":
				scene.show_inventory()
				await layout(scene)
				check(scene.model.inventory_details().size()>=2,"inventory contains ingredients")
				for e in scene.model.inventory_details():
					scene.show_inventory_item(e)
					await layout(scene)
				for b in scene.actions:
					if b.text=="Kombinieren":b.pressed.emit();break
			elif h.get("mode","")=="use_item" and r.get("interaction_pack",false) and use_checks<3:
				use_checks+=1
				scene.show_room()
				scene.show_inventory()
				await layout(scene)
				var used:=false
				var entries=scene.model.inventory_details()
				for i in range(entries.size()):
					if str(entries[i].get("id",""))==str(h.solution):
						scene.inventory_index=i
						for b in scene.actions:
							if b.text=="Im Raum benutzen":b.pressed.emit();used=true;break
				check(used,"inventory offers use in room "+str(h.id))
				check(scene.screen_kind=="room" and scene.use_item_id==str(h.solution),"use mode active")
				await layout(scene)
				var wrong=""
				for o in scene.model.room.hotspots:
					if o.get("mode","")!="use_item" and str(o.id)!=str(h.id) and str(o.get("zone",""))==str(scene.model.w.zone):wrong=str(o.id);break
				if wrong!="":
					var before=scene.model.progress()
					scene.interact(wrong)
					check(scene.screen_kind=="room" and scene.use_item_id=="" and scene.model.progress()==before,"wrong spot rejected softly")
					scene.start_item_use(str(h.solution))
				scene.interact(str(h.id))
				await layout(scene)
				check(scene.model.goal_done(str(h.id)),"item used in room "+str(h.id))
				continue
			else:scene.interact(str(h.id))
			await layout(scene)
			if h.type=="puzzle":
				check(scene.modal_kind=="challenge","puzzle view "+str(h.id))
				# Exercise the actual controls used by the Fire TV remote.
				match h.mode:
					"sequence":
						for val in h.solution:
							for b in scene.actions:
								if b.text==str(val):b.pressed.emit();break
					"code","word":
						for val in str(h.solution):
							for b in scene.actions:
								if b.text==val:b.pressed.emit();break
					"reveal":
						check(scene.reveal_take.disabled,"pickup initially locked")
						scene.reveal_open.pressed.emit()
						await create_timer(.8).timeout
						check(not scene.reveal_take.disabled and scene.reveal_take.has_focus(),"cover moved and collection focused")
						await layout(scene)
						scene.reveal_take.pressed.emit()
					"combine","use_item":
						var wanted=h.solution if h.mode=="combine" else [h.solution]
						for val in wanted:
							for b in scene.item_buttons:
								if b.get_meta("object_id")==val:b.pressed.emit();break
					"dials","switches","grid","matrix","nonogram","gears":
						for i in range(h.solution.size()):
							for n in range(int(h.solution[i])):scene.challenge_buttons[i].pressed.emit()
					"mirrors","circuit","lamps":
						var cap=4 if h.mode=="circuit" else 2
						for i in range(h.solution.size()):
							for n in range(posmod(int(h.solution[i])-int(h.initial[i]),cap)):scene.challenge_buttons[i].pressed.emit()
						check(scene.puzzle_board.values==scene.challenge_answer,"live puzzle board updated")
					"hidden","timing":
						var starting=scene.challenge_answer.duplicate()
						scene.challenge_buttons[int(h.solution[0])].pressed.emit()
						check(scene.challenge_answer.size()==starting.size()+1,"adventure action")
						for b in scene.actions:
							if b.text=="Zug zurück":b.pressed.emit();break
						check(scene.challenge_answer==starting,"adventure undo")
						for v in h.solution:scene.challenge_buttons[int(v)].pressed.emit()
						check(scene.model.puzzle_draft(h)==scene.challenge_answer,"saved adventure board")
					"geartrain","pipes":
						var cap=6 if h.mode=="geartrain" else 3
						for i in range(h.solution.size()):
							for n in range(posmod(int(h.solution[i])-int(h.initial[i]),cap)):scene.challenge_buttons[i].pressed.emit()
						check(scene.puzzle_board.values==scene.challenge_answer,"live gear or flow board")
					"maze","sokoban","sliding":
						var starting=scene.challenge_answer.duplicate()
						var first=str(h.solution[0])
						for b in scene.actions:
							if b.get_meta("move_dir","")==first:b.pressed.emit();break
						check(scene.challenge_answer.size()==starting.size()+1,"legal move recorded")
						for b in scene.actions:
							if b.text=="Zug zurück":b.pressed.emit();break
						check(scene.challenge_answer==starting,"undo restores previous board")
						for val in h.solution:
							for b in scene.actions:
								if b.get_meta("move_dir","")==str(val):b.pressed.emit();break
						check(scene.puzzle_board.values==scene.challenge_answer,"live movement board")
						check(scene.model.puzzle_draft(h)==scene.challenge_answer,"movement draft stored")
					"balance":
						for i in range(h.solution.size()):
							for n in range(posmod(int(h.solution[i])-int(h.initial[i]),h.weights.size())):scene.challenge_buttons[i].pressed.emit()
						check(scene.puzzle_board.values==scene.challenge_answer,"live balance board")
					"audio":
						for b in scene.actions:
							if b.text=="Signal abspielen":b.pressed.emit();break
						check(scene.tone_player.playing and scene.puzzle_board.shown_tone>=0,"audible and visible tone sequence")
						for val in h.solution:
							for b in scene.actions:
								if b.text=="Ton "+str(val):b.pressed.emit();break
					"lightsout":
						for n in h.press_plan:scene.challenge_buttons[int(n)].pressed.emit()
					"choice":
						for b in scene.actions:
							if b.text==str(h.solution):b.pressed.emit();break
				if h.mode not in ["choice","reveal"]:
					await layout(scene)
					var saved=scene.challenge_answer.duplicate(true) if scene.challenge_answer is Array else scene.challenge_answer
					scene.show_journal("challenge")
					await layout(scene)
					check(scene.model.journal_entries().size()>0,"journal contains collected clues")
					for e in scene.model.journal_entries():
						scene.show_journal_entry(e)
						await layout(scene)
					scene.return_from_journal()
					await layout(scene)
					check(scene.challenge_answer==saved,"journal retains puzzle input")
					for b in scene.actions:
						if b.text in ["Prüfen","Kombinieren","Benutzen"]:b.pressed.emit();break
				check(scene.model.goal_done(str(h.id)),"solved via controls "+str(h.id))
				await layout(scene)
			if scene.screen_kind=="modal":
				scene.back()
				await layout(scene)
				if r.get("interaction_pack",false) or scene.model.progress()==1:
					scene.show_inventory()
					await layout(scene)
					for e in scene.model.inventory_details():
						scene.show_inventory_item(e)
						await layout(scene)
					scene.back()
					check(scene.screen_kind=="room","inventory Back returns to room")
		check(scene.screen_kind=="win" and scene.model.w.door,"win UI "+str(r.id))
		if r.get("story",0):
			check(not scene.story_audio.playing,"room ambience stops on win")
			scene.show_story("win")
			await layout(scene)
			scene.confirm_story_restart()
			await layout(scene)
			scene.back()
			scene.return_from_story()
			await layout(scene)
		scene.show_chapters("win")
		await layout(scene)
	check(scene.model.completion_count()==49,"all forty-nine completions")
	# Validate every profile page at realistic completion, including long titles.
	scene.show_profile("stats","title",0)
	await layout(scene)
	check(scene.model.profile.totals.wins==49,"all runs recorded")
	for page in range(14):
		scene.show_profile("awards","title",page)
		await layout(scene)
	for page in range(7):
		scene.show_profile("records","title",page)
		await layout(scene)
	scene.back()
	check(scene.screen_kind=="title","profile back")
	await layout(scene)
	scene.show_modes("library","chapters")
	await layout(scene)
	for b in scene.actions:
		if b.text=="Hardcore":b.pressed.emit();break
	check(scene.screen_kind=="room" and scene.model.mode()=="hardcore","mode choice from TV")
	await layout(scene)
	scene.show_hint()
	check(scene.modal_kind=="hint_blocked" and scene.model.w.hints==0,"no spoiler in hardcore")
	await layout(scene)
	scene.back()
	scene.interact("journal")
	scene.back()
	scene.interact("shelf")
	for i in range(5):
		for b in scene.actions:
			if b.text=="Prüfen":b.pressed.emit();break
		await layout(scene)
	check(scene.screen_kind=="failed" and scene.model.failed(),"hardcore fail screen")
	for b in scene.actions:
		if b.text=="Neuer Versuch":b.pressed.emit();break
	await layout(scene)
	scene.back()
	check(scene.screen_kind=="failed","cancel mode keeps failed attempt")
	for b in scene.actions:
		if b.text=="Neuer Versuch":b.pressed.emit();break
	for b in scene.actions:
		if b.text=="Entspannt":b.pressed.emit();break
	check(scene.model.mode()=="relaxed" and not scene.model.failed(),"relaxed restart")
	await layout(scene)
	# Amazon-Ausgabe: Einstiegsräume frei, Vollversions-Kapitel öffnen die Kaufseite
	scene.model.edition="amazon"
	scene.model.entitled=false
	scene.show_chapters("title",0)
	await layout(scene)
	check(scene.actions.size()==9,"amazon: starter rooms playable")
	scene.show_chapters("title",1)
	await layout(scene)
	check(scene.actions.size()==10 and not scene.model.is_unlocked(scene.model.catalog.rooms[7]),"amazon: locked rooms lead to purchase")
	scene.show_buy("chapters")
	await layout(scene)
	check(scene.screen_kind=="buy" and scene.actions.size()==2,"amazon: purchase screen")
	scene.back()
	check(scene.screen_kind=="chapters","amazon: back from purchase screen")
	scene.model.entitled=true
	scene.show_chapters("title",1)
	await layout(scene)
	check(scene.actions.size()==10,"amazon: full version unlocks rooms")
	scene.model.edition="midnox"
	scene.model.entitled=false
	scene.fx.stop()
	scene.ambience.stop()
	await create_timer(0.35).timeout
	scene.queue_free()
	await process_frame
	print("UI: ", "PASS" if failures==0 else "FAIL")
	quit(failures)
