extends SceneTree
var failures=0
func check(c:bool,msg:String) -> void:
	if not c:
		failures+=1
		push_error(msg)
func _initialize() -> void:
	var m=EscapeModel.new()
	check(m.catalog.schema==2,"content schema")
	check(m.room.hotspots.size()==5,"five hotspots")
	var ids={}
	for h in m.room.hotspots:
		check(not ids.has(h.id),"unique hotspot")
		ids[h.id]=true
		check(h.x>=0 and h.x<=1 and h.y>=0 and h.y<=1,"normalized hotspot")
	for g in m.room.goals:
		check(g.hints.size()>=3,"progressive hints")
	check(not m.interact("door").ok,"door locked early")
	check(not m.interact("telescope").ok,"telescope locked early")
	check(not m.interact("cabinet").ok,"cabinet locked early")
	check(m.hint_text()!=m.hint_text(),"progressive hint")
	check(m.interact("note").ok,"letter")
	check(not m.solve_chest(["sun","moon","star"]).ok,"wrong chest")
	check(m.solve_chest(m.room.chest_solution).ok,"chest solution")
	check(m.interact("cabinet").ok,"key use")
	check(m.interact("telescope").ok,"lens use")
	check(not m.solve_focus([0,0,0]).ok,"wrong dials")
	var correct=[]
	for d in m.room.focus_dials:correct.append(d.correct)
	check(m.solve_focus(correct).ok,"focus correct")
	check(m.door_code()=="472","data derived code")
	check(not m.solve_door("123").ok,"wrong door")
	m.tick(94)
	check(m.time_text()=="01:34","timer")
	var temp="user://escape-model-test.json"
	check(m.save_game(temp)==OK,"save")
	var loaded=EscapeModel.new()
	check(loaded.load_game(temp) and loaded.w.focus and loaded.w.attempts==3,"load progress and stats")
	check(loaded.solve_door(m.door_code()).ok and loaded.progress()==5,"win from saved state")
	check(loaded.new_game() and loaded.progress()==0,"replay")
	var f=FileAccess.open(temp,FileAccess.WRITE)
	f.store_string('{"room":"observatory","note":true,"chest":true}')
	f.close()
	check(loaded.load_game(temp) and loaded.w.note and loaded.w.chest and loaded.w.version==3,"v0 migration")
	f=FileAccess.open(temp,FileAccess.WRITE)
	f.store_string('{"version":1,"room":"observatory","note":true,"audio":false}')
	f.close()
	check(loaded.load_game(temp) and loaded.w.note and not loaded.music_enabled and not loaded.effects_enabled,"v1 mute migration")
	loaded.music_enabled=true
	check(loaded.save_game(temp)==OK and loaded.load_game(temp) and loaded.music_enabled and not loaded.effects_enabled,"independent sound settings")
	f=FileAccess.open(temp,FileAccess.WRITE)
	f.store_string('{"version":2,"room":"observatory","note":true,"chest":true,"music":true,"effects":false}')
	f.close()
	check(loaded.load_game(temp) and loaded.w.chest and loaded.music_enabled and not loaded.effects_enabled,"v2 migration")
	check(loaded.catalog.rooms.size()==25,"twenty-five rooms")
	check(loaded.select_room("library"),"open library")
	check(not loaded.interact("exit").ok,"early exit blocked")
	check(not loaded.solve_stage("exit","675").ok,"solve cannot bypass prerequisites")
	check(loaded.interact("journal").ok and loaded.progress()==1,"library progress")
	check(loaded.select_room("greenhouse") and loaded.progress()==0,"independent progress")
	check(loaded.interact("notes").ok,"greenhouse progress")
	check(loaded.select_room("library") and loaded.progress()==1,"resume library")
	check(loaded.save_game(temp)==OK,"save multiple rooms")
	var restored=EscapeModel.new()
	check(restored.load_game(temp) and restored.room.id=="library" and restored.progress()==1,"active room migration")
	check(restored.select_room("greenhouse") and restored.progress()==1,"other room persisted")
	check(restored.select_room("observatory") and restored.w.note,"old room retained")
	for r in restored.catalog.rooms:
		if r.kind=="legacy":continue
		check(ResourceLoader.exists("res://art/"+str(r.art)+".webp"),"room illustration "+str(r.id))
		check(restored.select_room(str(r.id)),"select "+str(r.id))
		restored.new_game(str(r.id))
		var seen:Dictionary={}
		for h in r.hotspots:
			check(not seen.has(h.id),"unique hotspot "+str(h.id))
			for req in h.requires:check(seen.has(req),"acyclic prerequisites "+str(h.id))
			seen[h.id]=true
			check(h.hints.size()>=3,"progressive hints")
			if r.get("interaction_pack",false):check(r.hotspots.size()==9,"interaction steps")
			elif r.get("master_pack",false):check(r.hotspots.size()==9,"master steps")
			elif r.get("expert_pack",false):check(r.hotspots.size()==7,"expert steps")
			var q=restored.interact(str(h.id))
			check(q.ok,"reachable "+str(h.id))
			if h.type=="puzzle":
				check(not restored.solve_stage(str(h.id),"incorrect").ok,"reject wrong answer")
				check(restored.solve_stage(str(h.id),h.solution).ok,"accept solution")
		check(restored.progress()==r.goals.size() and restored.w.door,"complete "+str(r.id))
		check(restored.status_for(str(r.id))=="Gelöst","solved status")
	check(restored.completion_count()>=24,"completion tracked")
	check(restored.save_game(temp)==OK and restored.load_game(temp),"completed save")
	check(restored.completion_count()>=24,"completed persisted")
	# Combinations are commutative, illegal pairs and tools are rejected,
	# ingredients disappear only after a successful assembly, and progress
	# is restored without storing a separate mutable inventory.
	var im=EscapeModel.new()
	check(im.new_game("gallery"),"interactive gallery")
	check(im.physical_items().is_empty(),"empty inventory")
	check(not im.solve_stage("d",["lamp_shell","batteries"]).ok,"cannot combine uncollected items")
	im.interact("a")
	im.interact("a")
	check(im.physical_items().size()==1,"no duplicate items")
	im.interact("b")
	check(im.physical_items().size()==1,"opening stage alone does not collect")
	check(im.solve_stage("b","take").ok,"collect hidden batteries")
	im.solve_stage("c","take")
	check(im.physical_items().size()==3,"three objects collected")
	check(not im.solve_stage("d",["lamp_shell","plate"]).ok and im.physical_items().size()==3,"wrong pair preserves inventory")
	check(not im.solve_stage("d",["lamp_shell","lamp_shell"]).ok,"duplicate ingredient rejected")
	check(im.solve_stage("d",["batteries","lamp_shell"]).ok,"reverse assembly works")
	check(im.available_item_ids().size()==2 and "uv_lamp" in im.available_item_ids() and not "batteries" in im.available_item_ids(),"consumed ingredients removed")
	check(not im.solve_stage("e","plate").ok,"wrong tool rejected")
	check(im.save_game(temp)==OK,"inventory save")
	var im2=EscapeModel.new()
	check(im2.load_game(temp) and im2.available_item_ids()==im.available_item_ids(),"physical inventory restored")
	check(im2.solve_stage("e","uv_lamp").ok,"proper tool used")
	check(im2.new_game("gallery") and im2.physical_items(true).is_empty(),"reset clears inventory")
	loaded.edition="amazon"
	check(not loaded.is_unlocked({"premium":true}),"paywall switch")
	check(loaded.is_unlocked({"premium":true},true),"entitlement switch")
	loaded.edition="midnox"
	check(loaded.is_unlocked({"premium":true}),"free edition")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(temp))
	print("MODEL: ", "PASS" if failures==0 else "FAIL")
	quit(failures)
