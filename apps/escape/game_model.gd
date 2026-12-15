class_name EscapeModel
extends RefCounted

const SAVE_VERSION := 4
const SAVE_PATH := "user://escape-save.json"
const EDITION_PATH := "res://edition.json"
var catalog: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://content/rooms.json"))
var edition: String = "midnox"
## Amazon-Ausgabe: Vollversion per In-App-Kauf gekauft (wird von escape.gd aus dem Shop gesetzt).
var entitled := false
var room: Dictionary
var w: Dictionary = {}
var room_states: Dictionary = {}
var completed: Dictionary = {}
var seals: Dictionary = {}
const StoryRules=preload("res://story_rules.gd")
var story_seed:=0
var story_route:=""
var story_cleared:Dictionary={}
var audio_enabled := true
var music_enabled := true
var effects_enabled := true
const AdventureRules=preload("res://adventure_rules.gd")
const MovementRules=preload("res://movement_rules.gd")
const PuzzleRules=preload("res://puzzle_rules.gd")
const ProgressData=preload("res://progress_data.gd")
var profile=ProgressData.new()
var latest_awards:Array[Dictionary]=[]
var latest_best=false

func _init() -> void:
	var edition_path=FileAccess.get_file_as_string(EDITION_PATH)
	if not edition_path.is_empty():
		var e=JSON.parse_string(edition_path)
		if e is Dictionary: edition=str(e.get("edition","midnox"))
	room=catalog.rooms[0]
	new_game()
	w.started=false

func is_unlocked(r:Dictionary,entitled:bool=false) -> bool:
	var prev=str(r.get("story_prev",""))
	if not prev.is_empty() and not bool(story_cleared.get(prev,false)):return false
	for token in r.get("bonus_requires",[]):
		if not bool(seals.get(str(token),false)):return false
	return edition=="midnox" or not bool(r.get("premium",false)) or entitled or self.entitled

## Gesperrt nur wegen der Vollversion (Kampagnen- und Siegelvoraussetzungen sind erfüllt).
func paywalled(r:Dictionary) -> bool:
	if edition=="midnox" or entitled or not bool(r.get("premium",false)):return false
	var prev=str(r.get("story_prev",""))
	if not prev.is_empty() and not bool(story_cleared.get(prev,false)):return false
	for token in r.get("bonus_requires",[]):
		if not bool(seals.get(str(token),false)):return false
	return true


func bonus_count(r:Dictionary) -> int:
	var n=0
	for token in r.get("bonus_requires",[]):
		if bool(seals.get(str(token),false)):n+=1
	return n

func zone_by_id(id:String) -> Dictionary:
	for z in room.get("zones",[]):
		if str(z.id)==id:return z
	return {}

func zone_unlocked(id:String) -> bool:
	var z=zone_by_id(id)
	return not z.is_empty() and prerequisites_met(z)

func switch_zone(id:String) -> bool:
	if not zone_unlocked(id):return false
	w.zone=id
	var hs=visible_hotspots()
	if not hs.is_empty():w.last_hotspot=str(hs[0].id)
	return true

func current_art() -> String:
	return str(zone_by_id(str(w.get("zone",""))).get("art",room.art))

func visible_hotspots() -> Array:
	var hs=[]
	for h in room.hotspots:
		if room.has("zones") and str(h.get("zone",""))!=str(w.zone):continue
		if h.get("optional",false) and not prerequisites_met(h):continue
		hs.append(h)
	return hs

func station_in_zone(h:Dictionary) -> bool:
	return not room.has("zones") or (str(h.get("zone",""))==str(w.zone) and zone_unlocked(str(w.zone)))

func new_game(room_id:String="observatory",mode:String="standard") -> bool:
	for r in catalog.rooms:
		if r.id==room_id and is_unlocked(r):
			room=r
			w={"version":SAVE_VERSION,"room":room_id,"note":false,"chest":false,"cabinet":false,"lens_installed":false,"focus":false,"door":false,"hints":0,"hint_stage":{},"attempts":0,"elapsed":0,"last_hotspot":"note","audio":audio_enabled,"music":music_enabled,"effects":effects_enabled,"solved":{},"drafts":{}}
			if r.get("story",0):
				if story_seed==0:story_seed=randi_range(1,999999)
				w.story_attempt=randi_range(1,2000000000)
				room=StoryRules.prepare(r,story_seed,int(w.story_attempt),story_route)
			w.last_hotspot=str(room.hotspots[0].id)
			w.zone=str(room.zones[0].id) if room.has("zones") else ""
			w.mode=mode if mode in ProgressData.MODES else "standard"
			w.started=true
			w.failed=false
			latest_awards.clear()
			latest_best=false
			return true
	return false

func story_rooms() -> Array:
	return catalog.rooms.filter(func(r):return r.get("story",0)>0)

func story_status(r:Dictionary) -> String:
	if not is_unlocked(r):return "Gesperrt"
	if story_cleared.has(str(r.id)):return "Gelöst"
	var state:Dictionary=w if str(w.room)==str(r.id) else room_states.get(str(r.id),{})
	return "Fortsetzen" if bool(state.get("started",false)) else "Neu"

func restart_story() -> void:
	# Preserve all non-campaign saves, lifetime achievements and records.
	if room.get("story",0):
		new_game("observatory")
		var previous:Dictionary=room_states.get("observatory",{})
		if previous.is_empty():w.started=false
		else:restore_state(previous)
	else:stash_room()
	for r in story_rooms():room_states.erase(str(r.id))
	story_cleared.clear()
	story_route=""
	story_seed=0

func is_legacy() -> bool:
	return str(room.get("kind","legacy"))=="legacy"

func room_by_id(id:String) -> Dictionary:
	for r in catalog.rooms:
		if r.id==id:return r
	return {}

func stash_room() -> void:
	if w.is_empty():return
	room_states[str(w.room)]=w.duplicate(true)
	if w.door:completed[str(w.room)]=true

func select_room(id:String) -> bool:
	var r=room_by_id(id)
	if r.is_empty() or not is_unlocked(r):return false
	if str(w.room)==id:return true
	stash_room()
	var saved:Variant=room_states.get(id,{})
	if not new_game(id):return false
	if saved is Dictionary and not saved.is_empty():restore_state(saved)
	else:w.started=false
	return true

func mode() -> String:
	return str(w.get("mode","standard"))

func mode_name() -> String:
	return profile.mode_name(mode())

func failed() -> bool:
	return bool(w.get("failed",false))

func has_run(id:String) -> bool:
	var state:Dictionary=w if str(w.room)==id else room_states.get(id,{})
	return bool(state.get("started",not state.is_empty()))

func hints_allowed() -> bool:
	return not failed() and mode()!="hardcore" and not w.door

func remaining_attempts() -> int:
	return maxi(0,ProgressData.HARDCORE_LIMIT-int(w.attempts))

func failure_result() -> Dictionary:
	return result(false,"Fünf Fehlversuche. Der Hardcore-Versuch ist beendet.","failed","fail")

func wrong_answer(message:String,view:String) -> Dictionary:
	if failed():return failure_result()
	w.attempts=int(w.attempts)+1
	profile.add("mistakes")
	if mode()=="hardcore":
		if remaining_attempts()==0:
			w.failed=true
			profile.add("failed")
			return failure_result()
		message="Falsch · Noch %d Fehlversuche."%remaining_attempts()
	return result(false,message,view,"fail")

func achievements() -> Array[Dictionary]:
	return profile.achievements(catalog.rooms,completed)

func earned_count() -> int:
	var n=0
	for a in achievements():
		if a.earned:n+=1
	return n

func finish_run() -> Dictionary:
	if failed():return failure_result()
	if w.door:return result(true,"Bereits entkommen.","win","click")
	var before={}
	for a in achievements():
		if a.earned:before[a.id]=true
	w.door=true
	completed[str(w.room)]=true
	if room.get("story",0):story_cleared[str(w.room)]=true
	latest_best=profile.win(str(w.room),mode(),int(w.elapsed),int(w.hints),int(w.attempts))
	latest_awards=[]
	for a in achievements():
		if a.earned and not before.has(a.id):latest_awards.append(a)
	return result(true,"Geschafft! Du bist entkommen.","win","win")

func completion_count() -> int:
	var count=0
	for r in catalog.rooms:
		if (is_unlocked(r) or r.get("story",0)) and bool(completed.get(r.id,false)):count+=1
	return count

func status_for(id:String) -> String:
	var state:Dictionary=w if str(w.room)==id else room_states.get(id,{})
	if bool(state.get("door",false)):return "Gelöst"
	if bool(state.get("failed",false)):return "Neuer Versuch"
	if bool(state.get("started",false)) or bool(state.get("note",false)) or not state.get("solved",{}).is_empty():return "Fortsetzen"
	if bool(completed.get(id,false)):return "Gelöst"
	return "Neu"

func prerequisites_met(h:Dictionary) -> bool:
	for id in h.get("requires",[]):
		if not bool(w.solved.get(id,false)):return false
	return true

func stage_interact(h:Dictionary) -> Dictionary:
	if failed():return failure_result()
	if not station_in_zone(h):return result(false,"Wechsle in den passenden Raum.","stage_locked","fail")
	if not prerequisites_met(h):
		var missing:Array[String]=[]
		for id in h.get("requires",[]):
			if not bool(w.solved.get(id,false)):
				missing.append(str(hotspot(str(id)).get("label","Hinweis")))
		return result(false,"Hier fehlt noch ein Hinweis oder ein Teilmechanismus." if bool(room.get("expert_pack",false)) else "Untersuche zuerst: "+", ".join(missing)+".","stage_locked","fail")
	var solved=bool(w.solved.get(h.id,false))
	if h.type=="clue":
		w.solved[h.id]=true
		return result(true,"Hinweis gefunden." if not solved else "Hinweis erneut gelesen.","stage_detail","find" if not solved else "click")
	if solved:
		return result(true,"Bereits gelöst.","win" if bool(h.get("final",false)) else "stage_detail","click")
	return result(true,"Löse das Rätsel.","challenge","click")

# Physical inventory is derived from solved stations, so old saves need no
# conversion and collecting an item twice cannot duplicate it.
func physical_items(include_used:bool=false) -> Array[Dictionary]:
	var consumed:Array=[]
	for h in room.hotspots:
		if goal_done(str(h.id)):consumed.append_array(h.get("consume",[]))
	var found:Array[Dictionary]=[]
	var prev=str(room.get("story_prev",""))
	if not prev.is_empty() and story_cleared.has(prev):
		var carry:Dictionary=room_by_id(prev).story_relic.duplicate(true)
		carry.description="Relikt aus dem vorigen Kapitel. Gravur: %d."%StoryRules.engraving(story_seed,int(room.story)-1)
		carry.used="carry" in consumed
		if include_used or not carry.used:found.append(carry)
	for h in room.hotspots:
		if goal_done(str(h.id)) and h.has("object"):
			var item:Dictionary=h.object.duplicate(true)
			item.used=item.id in consumed
			if include_used or not item.used:found.append(item)
	return found

func inventory_details() -> Array[Dictionary]:
	if room.get("interaction_pack",false):
		var entries:Array[Dictionary]=[]
		for item in physical_items(true):
			entries.append({"id":str(item.id),"used":bool(item.used),"title":str(item.name),"text":str(item.description)+("\n\nBereits kombiniert." if item.used else "\n\nIm Inventar verfügbar."),"art":str(item.get("art",""))})
		return entries
	# Earlier chapters retain original gameplay. Notes remain inspectable.
	if is_legacy():
		var entries:Array[Dictionary]=journal_entries()
		if w.chest:entries.append({"title":"Messingschlüssel","text":"Der Schlüssel aus der Truhe." + (" Bereits benutzt." if w.cabinet else " Er könnte in ein kleines Schloss passen.")})
		if w.cabinet:entries.append({"title":"Linse","text":"Die optische Linse aus der Vitrine." + (" Bereits eingesetzt." if w.lens_installed else " Sie passt zum Fernrohr.")})
		return entries
	return journal_entries()

func item_name(id:String) -> String:
	if id=="carry" and not str(room.get("story_prev","")).is_empty():
		return str(room_by_id(str(room.story_prev)).story_relic.name)
	for h in room.hotspots:
		if h.has("object") and str(h.object.id)==id:return str(h.object.name)
	return id

func combination_station() -> String:
	for h in room.hotspots:
		if h.get("mode","")=="combine" and not goal_done(str(h.id)) and prerequisites_met(h):return str(h.id)
	return ""

func available_item_ids() -> Array[String]:
	var ids:Array[String]=[]
	for item in physical_items():ids.append(str(item.id))
	return ids

func answer_matches(h:Dictionary,answer:Variant) -> bool:
	if h.mode in AdventureRules.MODES:return AdventureRules.validate(h,answer)
	if h.mode in ["maze","sokoban","sliding","balance"]:return MovementRules.validate(h,answer)
	if h.mode in ["mirrors","circuit","lamps"]:return PuzzleRules.validate(h,answer)
	if bool(h.get("story_choice",false)):return answer is String and answer in h.options
	var solution:Variant=h.solution
	if typeof(answer)!=typeof(solution):return false
	if h.mode=="combine":
		if answer.size()!=2 or answer[0]==answer[1]:return false
		var available=available_item_ids()
		return answer[0] in available and answer[1] in available and answer[0] in solution and answer[1] in solution
	if h.mode=="use_item":return answer in available_item_ids() and answer==solution
	if h.mode in ["dials","switches","grid","matrix","nonogram","lightsout","gears"]:
		if answer.size()!=solution.size():return false
		for i in range(solution.size()):
			if typeof(answer[i]) not in [TYPE_INT,TYPE_FLOAT]:return false
			if float(answer[i])!=float(solution[i]):return false
		return true
	return answer==solution

func solve_stage(id:String,answer:Variant) -> Dictionary:
	if failed():return failure_result()
	var h=hotspot(id)
	if is_legacy() or h.is_empty() or h.get("type","")!="puzzle":
		return result(false,"Kein Rätsel.","stage_locked","fail")
	w.last_hotspot=id
	if not prerequisites_met(h) or not station_in_zone(h):
		return stage_interact(h)
	if bool(w.solved.get(id,false)):return stage_interact(h)
	if not answer_matches(h,answer):
		return wrong_answer("Noch nicht richtig. Überprüfe deine Hinweise.","challenge")
	w.solved[id]=true
	w.drafts.erase(id)
	if bool(h.get("story_choice",false)):
		story_route=str(answer)
		h.success="Dein gewählter Pfad: "+story_route+"."
	if h.has("secret_reward"):seals[str(h.secret_reward)]=true
	if bool(h.get("final",false)):
		return finish_run()
	var item=str(h.get("item",""))
	return result(true,"Rätsel gelöst!"+(" · + "+item if not item.is_empty() else ""),"stage_detail","assemble" if h.mode=="combine" else "unlock")

func result(ok:bool,message:String,view:String="",sound:String="click") -> Dictionary:
	return {"ok":ok,"message":message,"view":view,"sound":sound}

func hotspot(id:String) -> Dictionary:
	for h in room.hotspots:
		if h.id==id:return h
	return {}

func interact(id:String) -> Dictionary:
	if failed():return failure_result()
	var h=hotspot(id)
	if h.is_empty():return result(false,"Hier gibt es nichts zu untersuchen.","","fail")
	w.last_hotspot=id
	if not is_legacy():return stage_interact(h)
	match id:
		"note":
			var first=not w.note
			w.note=true
			return result(true,"Nachricht entdeckt." if first else "Du liest den Brief erneut.","note","find" if first else "click")
		"chest":
			return result(true,"Der Messingverschluss ist geöffnet." if w.chest else "Wähle die drei richtigen Zeichen.","chest_open" if w.chest else "chest","click")
		"cabinet":
			if w.cabinet:return result(true,"Die Vitrine ist offen.","cabinet","click")
			if not w.chest:return result(false,"Die Vitrine ist verschlossen. Ein kleiner Schlüssel könnte passen.","cabinet_locked","fail")
			w.cabinet=true
			return result(true,"Schlüssel benutzt · Linse und Messnotiz gefunden.","cabinet","unlock")
		"telescope":
			if w.focus:return result(true,"Die astronomischen Messwerte sind sichtbar.","observations","click")
			if not w.cabinet:return result(false,"Dem Fernrohr fehlt eine Linse. Suche in der Sternwarte.","telescope_locked","fail")
			var first=not w.lens_installed
			w.lens_installed=true
			return result(true,"Linse eingesetzt. Stelle das Fernrohr richtig ein." if first else "Das Fernrohr ist bereit.","focus","find" if first else "click")
		"door":
			if w.door:return result(true,"Die Tür ist offen.","win","win")
			if not w.focus:return result(false,"Der Mechanismus ist blockiert. Das Fernrohr muss zuerst eingestellt sein.","door_locked","fail")
			return result(true,"Der Türmechanismus ist bereit.","door","click")
	return result(false,"Unbekannte Aktion.","","fail")

func solve_chest(sequence:Array) -> Dictionary:
	if failed():return failure_result()
	if w.chest:return result(true,"Die Truhe ist schon geöffnet.","chest_open")
	if sequence.size()!=room.chest_solution.size():return result(false,"Wähle zuerst drei Zeichen.","chest","fail")
	if sequence!=room.chest_solution:
		return wrong_answer("Der Verschluss rührt sich nicht. Prüfe die Reihenfolge.","chest")
	w.chest=true
	return result(true,"+ Messingschlüssel · Truhe geöffnet!","chest_open","unlock")

func solve_focus(choices:Array) -> Dictionary:
	if failed():return failure_result()
	if not w.lens_installed:return result(false,"Setze zuerst die fehlende Linse ein.","telescope_locked","fail")
	if w.focus:return result(true,"Messwerte sind bereits sichtbar.","observations")
	if choices.size()!=room.focus_dials.size():return result(false,"Stelle alle drei Regler ein.","focus","fail")
	for i in range(choices.size()):
		if int(choices[i])!=int(room.focus_dials[i].correct):
			return wrong_answer("Das Bild bleibt unscharf. Prüfe die Messnotiz.","focus")
	w.focus=true
	return result(true,"Messung gelungen · das Zahlenschloss ist freigegeben!","observations","unlock")

func door_code() -> String:
	var digits={}
	for o in room.observations: digits[o.symbol]=int(o.digit)
	var code=""
	for sym in room.chest_solution: code+=str(digits[sym])
	return code

func solve_door(code:String) -> Dictionary:
	if failed():return failure_result()
	if w.door:return result(true,"Bereits entkommen.","win","click")
	if not w.focus:return result(false,"Stelle zuerst das Fernrohr richtig ein.","door_locked","fail")
	if code.length()!=door_code().length():return result(false,"Gib alle drei Ziffern ein.","door","fail")
	if code!=door_code():
		return wrong_answer("Falsche Kombination. Die Tür bleibt geschlossen.","door")
	return finish_run()

func goal_done(id:String) -> bool:
	return bool(w.get(id,false)) if is_legacy() else bool(w.solved.get(id,false))

func goal() -> Dictionary:
	for g in room.goals:
		if not goal_done(str(g.id)):return g
	return {}

func progress() -> int:
	var n=0
	for g in room.goals:
		if goal_done(str(g.id)):n+=1
	return n

func hint_text() -> String:
	if not hints_allowed():return "Im Hardcore-Modus gibt es keine Hinweise." if mode()=="hardcore" else "Für diesen Versuch sind keine Hinweise verfügbar."
	var g=goal()
	if g.is_empty():return "Du bist entkommen!"
	var i=mini(int(w.hint_stage.get(g.id,0)),g.hints.size()-1)
	w.hint_stage[g.id]=i+1
	w.hints=int(w.hints)+1
	profile.add("hints")
	return str(g.hints[i])

func inventory() -> Array[String]:
	var items:Array[String]=[]
	if room.get("interaction_pack",false):
		for it in physical_items():items.append(str(it.name))
		return items
	if not is_legacy():
		for h in room.hotspots:
			if bool(w.solved.get(h.id,false)) and not str(h.get("item","")).is_empty():
				items.append(str(h.item))
		return items
	if w.note:items.append("Brief")
	if w.chest:items.append("Messingschlüssel"+(" (benutzt)" if w.cabinet else ""))
	if w.cabinet:items.append("Linse"+(" (eingesetzt)" if w.lens_installed else ""))
	if w.focus:items.append("Messwerte")
	return items

# Master puzzles may reuse whole solved boards in later calculations.
# Only record verified results; never expose an unsolved answer.
func solved_record(h:Dictionary) -> String:
	var mode=str(h.get("mode",""))
	if mode=="gears":
		var dirs=["N","O","S","W"]
		var words:Array[String]=[]
		for i in range(h.solution.size()):words.append("ABCD".substr(i,1)+" = "+dirs[int(h.solution[i])])
		return "Zeiger: "+" · ".join(words)
	if mode in ["word","code"]:return "Gelöste Eingabe: "+str(h.solution)
	if mode in ["sequence","audio"]:
		var words:Array[String]=[]
		for v in h.solution:words.append(str(v))
		return "Gelöste Reihenfolge: "+" · ".join(words)
	if mode=="switches":
		var words:Array[String]=[]
		for i in range(h.solution.size()):
			if int(h.solution[i])==1:words.append(str(h.options[i]))
		return "Aktive Schalter: "+" · ".join(words)
	if mode in ["matrix","nonogram"]:
		var n=int(h.get("size",5))
		var board:Array=h.solution.duplicate()
		if mode=="matrix":
			board=h.cells.duplicate()
			var j=0
			for i in range(board.size()):
				if int(board[i])==0:
					board[i]=h.solution[j]
					j+=1
		var lines:Array[String]=[]
		for y in range(n):
			var line=""
			for x in range(n):line+=str(int(board[y*n+x]))
			lines.append(line)
		return "Zeilen von oben"+(" (1 = markiert)" if mode=="nonogram" else "")+": "+(" / ".join(lines))
	return ""

func journal_entries() -> Array[Dictionary]:
	var entries:Array[Dictionary]=[]
	if is_legacy():
		if w.note:entries.append({"title":"Brief","text":str(room.letter)})
		if w.cabinet:entries.append({"title":"Messnotiz","text":str(room.cabinet_note)})
		if w.focus:
			var values:Array[String]=[]
			for o in room.observations:
				var name=str(o.symbol)
				for sym in room.symbols:
					if sym.id==o.symbol:name=str(sym.name)
				values.append(name+": "+str(o.digit))
			entries.append({"title":"Messwerte","text":"\n".join(values)})
	else:
		for h in room.hotspots:
			if goal_done(str(h.id)) and not bool(h.get("final",false)):
				var note=str(h.get("text",h.get("success","Gelöst!")))
				if (room.get("master_pack",false) or room.get("interaction_pack",false) or room.get("mechanism_pack",false) or room.get("movement_pack",false)) and h.get("type","")=="puzzle":
					var record=solved_record(h)
					if not record.is_empty():note+="\n\n"+record
				entries.append({"title":str(h.get("item",h.label)) if not str(h.get("item","")).is_empty() else str(h.label),"text":note})
	return entries

func tick(sec:int=1) -> void:
	if not w.door and not failed() and w.started:
		w.elapsed=int(w.elapsed)+maxi(0,sec)
		profile.add("seconds",sec)

func time_text() -> String:
	var s=int(w.elapsed)
	return "%02d:%02d"%[floori(s/60.0),s%60]

func save_game(path:String=SAVE_PATH) -> Error:
	audio_enabled=music_enabled or effects_enabled
	w.audio=audio_enabled
	w.music=music_enabled
	w.effects=effects_enabled
	var f=FileAccess.open(path+".tmp",FileAccess.WRITE)
	if f==null:return FileAccess.get_open_error()
	stash_room()
	var payload=w.duplicate(true)
	payload.room_states=room_states
	payload.completed=completed
	payload.seals=seals
	payload.story_seed=story_seed
	payload.story_route=story_route
	payload.story_cleared=story_cleared
	payload.profile=profile.to_dict()
	f.store_string(JSON.stringify(payload))
	f.close()
	return DirAccess.rename_absolute(ProjectSettings.globalize_path(path+".tmp"),ProjectSettings.globalize_path(path))

func puzzle_draft(h:Dictionary) -> Array:
	var a:Variant=w.get("drafts",{}).get(str(h.id),null)
	if a is Array:
		var result=draft_result(h,a)
		if result.get("legal",false):return a.duplicate(true)
	if h.mode in AdventureRules.MODES:return AdventureRules.initial(h)
	return h.initial.duplicate(true) if h.mode=="balance" else []

func draft_result(h:Dictionary,a:Variant) -> Dictionary:
	if h.mode in AdventureRules.MODES:return AdventureRules.evaluate(h,a)
	return MovementRules.balance(h,a) if h.mode=="balance" else MovementRules.evaluate(h,a)

func set_puzzle_draft(h:Dictionary,a:Array) -> void:
	if not w.solved.has(str(h.id)):
		w.drafts[str(h.id)]=a.duplicate(true)

func restore_state(v:Dictionary) -> void:
	for k in w:
		if v.has(k):w[k]=v[k]
	for flag in ["note","chest","cabinet","lens_installed","focus","door","audio"]:w[flag]=bool(w.get(flag,false))
	if room.get("story",0):
		w.story_attempt=clampi(int(w.story_attempt),1,2000000000)
		room=StoryRules.prepare(room_by_id(str(w.room)),story_seed,int(w.story_attempt),story_route)
	if not w.solved is Dictionary:w.solved={}
	if is_legacy():
		if not w.chest:w.cabinet=false
		if not w.cabinet:w.lens_installed=false
		if not w.lens_installed:w.focus=false
		if not w.focus:w.door=false
	else:
		var valid:Dictionary={}
		for h in room.hotspots:
			if bool(w.solved.get(h.id,false)):
				var allowed=true
				for id in h.get("requires",[]):
					if not bool(valid.get(id,false)):allowed=false
				if allowed:valid[h.id]=true
		w.solved=valid
		w.door=false
		for h in room.hotspots:
			if bool(h.get("final",false)) and bool(w.solved.get(h.id,false)):w.door=true
	for k in ["hints","attempts","elapsed"]:w[k]=maxi(0,int(w.get(k,0)))
	if not w.hint_stage is Dictionary:w.hint_stage={}
	var drafts:Dictionary={}
	if w.drafts is Dictionary:
		for id in w.drafts:
			var h=hotspot(str(id))
			if h.is_empty() or h.get("mode","") not in (["maze","sokoban","sliding","balance"]+AdventureRules.MODES) or w.solved.has(id) or not prerequisites_met(h):continue
			var a:Variant=w.drafts[id]
			var result=draft_result(h,a)
			if result.get("legal",false):drafts[id]=a.duplicate(true)
	w.drafts=drafts
	if room.has("zones") and not zone_unlocked(str(w.zone)):w.zone=str(room.zones[0].id)
	if room.has("zones") and not station_in_zone(hotspot(str(w.last_hotspot))):
		var hs=visible_hotspots()
		if not hs.is_empty():w.last_hotspot=str(hs[0].id)
	if hotspot(str(w.last_hotspot)).is_empty():w.last_hotspot=str(room.hotspots[0].id)
	w.version=SAVE_VERSION
	w.mode=str(w.mode) if str(w.mode) in ProgressData.MODES else "standard"
	w.started=bool(w.started)
	w.failed=not w.door and mode()=="hardcore" and (bool(w.failed) or remaining_attempts()==0)
	if w.door:completed[str(w.room)]=true

func restore_profile(v:Dictionary,version:int) -> void:
	profile=ProgressData.new()
	var ids:Array[String]=[]
	for r in catalog.rooms:ids.append(str(r.id))
	if version>=4 and profile.load_data(v.get("profile",null),ids):return
	profile.history_partial=true
	var snapshots=room_states.duplicate(true)
	var active_snapshot=w.duplicate(true)
	# Earlier formats may omit counters entirely. Missing is not zero.
	for k in ["elapsed","hints","attempts"]:
		if not v.has(k):active_snapshot.erase(k)
	snapshots[str(w.room)]=active_snapshot
	for id in snapshots:
		var state:Dictionary=snapshots[id]
		profile.add("seconds",int(state.get("elapsed",0)))
		profile.add("hints",int(state.get("hints",0)))
		profile.add("mistakes",int(state.get("attempts",0)))
		# Completed historic rooms without an intact finished snapshot unlock
		# room achievements but cannot establish a time or a no-hint record.
		if bool(state.get("door",false)) and bool(completed.get(id,false)):
			if state.has("elapsed") and state.has("hints") and state.has("attempts"):
				profile.win(str(id),str(state.get("mode","standard")) if version>=4 else "standard",maxi(0,int(state.elapsed)),maxi(0,int(state.hints)),maxi(0,int(state.attempts)))
	profile.totals.wins=maxi(int(profile.totals.wins),completion_count())

func load_game(path:String=SAVE_PATH) -> bool:
	if not FileAccess.file_exists(path):return false
	var v=JSON.parse_string(FileAccess.get_file_as_string(path))
	if not v is Dictionary:return false
	var version=int(v.get("version",0))
	if version<0 or version>SAVE_VERSION:return false
	# Read only known permanent seal tokens before opening a bonus room.
	var old_seals=seals
	seals={}
	var raw:Variant=v.get("seals",{})
	if raw is Dictionary:
		for r in catalog.rooms:
			for h in r.hotspots:
				if h.has("secret_reward") and bool(raw.get(str(h.secret_reward),false)):
					seals[str(h.secret_reward)]=true
	var old_seed=story_seed
	var old_route=story_route
	var old_cleared=story_cleared
	story_seed=clampi(int(v.get("story_seed",0)),0,999999)
	story_route=str(v.get("story_route",""))
	if not story_route in StoryRules.ROUTES:story_route=""
	story_cleared={}
	var raw_story:Variant=v.get("story_cleared",{})
	if story_seed>0 and not story_route.is_empty() and raw_story is Dictionary:
		for r in story_rooms():
			if not bool(raw_story.get(str(r.id),false)):break
			story_cleared[str(r.id)]=true
	# v0–v2 stored the active room only. Preserve it when migrating.
	if not new_game(str(v.get("room","observatory"))):
		seals=old_seals
		story_seed=old_seed
		story_route=old_route
		story_cleared=old_cleared
		return false
	room_states={}
	completed={}
	if v.get("room_states",{}) is Dictionary:
		for id in v.get("room_states",{}):
			var state:Variant=v.room_states[id]
			if not room_by_id(str(id)).is_empty() and state is Dictionary and str(state.get("room",""))==str(id):
				room_states[id]=state.duplicate(true)
	if v.get("completed",{}) is Dictionary:
		for id in v.get("completed",{}):
			if not room_by_id(str(id)).is_empty() and bool(v.completed[id]):completed[id]=true
	restore_state(v)
	restore_profile(v,version)
	music_enabled=bool(v.get("music",w.audio))
	effects_enabled=bool(v.get("effects",w.audio))
	audio_enabled=music_enabled or effects_enabled
	w.music=music_enabled
	w.effects=effects_enabled
	stash_room()
	return true
