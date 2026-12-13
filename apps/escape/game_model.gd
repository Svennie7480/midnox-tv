class_name EscapeModel
extends RefCounted

const SAVE_VERSION := 2
const SAVE_PATH := "user://escape-save.json"
const EDITION_PATH := "res://edition.json"
var catalog: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://content/rooms.json"))
var edition: String = "midnox"
var room: Dictionary
var w: Dictionary = {}
var audio_enabled := true
var music_enabled := true
var effects_enabled := true

func _init() -> void:
	var edition_path=FileAccess.get_file_as_string(EDITION_PATH)
	if not edition_path.is_empty():
		var e=JSON.parse_string(edition_path)
		if e is Dictionary: edition=str(e.get("edition","midnox"))
	room=catalog.rooms[0]
	new_game()

func is_unlocked(r:Dictionary,entitled:bool=false) -> bool:
	return edition=="midnox" or not bool(r.get("premium",false)) or entitled

func new_game(room_id:String="observatory") -> bool:
	for r in catalog.rooms:
		if r.id==room_id and is_unlocked(r):
			room=r
			w={"version":SAVE_VERSION,"room":room_id,"note":false,"chest":false,"cabinet":false,"lens_installed":false,"focus":false,"door":false,"hints":0,"hint_stage":{},"attempts":0,"elapsed":0,"last_hotspot":"note","audio":audio_enabled,"music":music_enabled,"effects":effects_enabled}
			return true
	return false

func result(ok:bool,message:String,view:String="",sound:String="click") -> Dictionary:
	return {"ok":ok,"message":message,"view":view,"sound":sound}

func hotspot(id:String) -> Dictionary:
	for h in room.hotspots:
		if h.id==id:return h
	return {}

func interact(id:String) -> Dictionary:
	var h=hotspot(id)
	if h.is_empty():return result(false,"Hier gibt es nichts zu untersuchen.","","fail")
	w.last_hotspot=id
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
	if w.chest:return result(true,"Die Truhe ist schon geöffnet.","chest_open")
	if sequence.size()!=room.chest_solution.size():return result(false,"Wähle zuerst drei Zeichen.","chest","fail")
	if sequence!=room.chest_solution:
		w.attempts=int(w.attempts)+1
		return result(false,"Der Verschluss rührt sich nicht. Prüfe die Reihenfolge.","chest","fail")
	w.chest=true
	return result(true,"+ Messingschlüssel · Truhe geöffnet!","chest_open","unlock")

func solve_focus(choices:Array) -> Dictionary:
	if not w.lens_installed:return result(false,"Setze zuerst die fehlende Linse ein.","telescope_locked","fail")
	if w.focus:return result(true,"Messwerte sind bereits sichtbar.","observations")
	if choices.size()!=room.focus_dials.size():return result(false,"Stelle alle drei Regler ein.","focus","fail")
	for i in range(choices.size()):
		if int(choices[i])!=int(room.focus_dials[i].correct):
			w.attempts=int(w.attempts)+1
			return result(false,"Das Bild bleibt unscharf. Prüfe die Messnotiz.","focus","fail")
	w.focus=true
	return result(true,"Messung gelungen · das Zahlenschloss ist freigegeben!","observations","unlock")

func door_code() -> String:
	var digits={}
	for o in room.observations: digits[o.symbol]=int(o.digit)
	var code=""
	for sym in room.chest_solution: code+=str(digits[sym])
	return code

func solve_door(code:String) -> Dictionary:
	if not w.focus:return result(false,"Stelle zuerst das Fernrohr richtig ein.","door_locked","fail")
	if code.length()!=door_code().length():return result(false,"Gib alle drei Ziffern ein.","door","fail")
	if code!=door_code():
		w.attempts=int(w.attempts)+1
		return result(false,"Falsche Kombination. Die Tür bleibt geschlossen.","door","fail")
	w.door=true
	return result(true,"Geschafft! Du bist entkommen.","win","win")

func goal() -> Dictionary:
	for g in room.goals:
		if not bool(w.get(g.id,false)):return g
	return {}

func progress() -> int:
	var n=0
	for g in room.goals:
		if bool(w.get(g.id,false)):n+=1
	return n

func hint_text() -> String:
	var g=goal()
	if g.is_empty():return "Du bist entkommen!"
	var i=mini(int(w.hint_stage.get(g.id,0)),g.hints.size()-1)
	w.hint_stage[g.id]=i+1
	w.hints=int(w.hints)+1
	return str(g.hints[i])

func inventory() -> Array[String]:
	var items:Array[String]=[]
	if w.note:items.append("Brief")
	if w.chest:items.append("Messingschlüssel"+(" (benutzt)" if w.cabinet else ""))
	if w.cabinet:items.append("Linse"+(" (eingesetzt)" if w.lens_installed else ""))
	if w.focus:items.append("Messwerte")
	return items

func tick(sec:int=1) -> void:
	if not w.door:w.elapsed=int(w.elapsed)+maxi(0,sec)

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
	f.store_string(JSON.stringify(w))
	f.close()
	return DirAccess.rename_absolute(ProjectSettings.globalize_path(path+".tmp"),ProjectSettings.globalize_path(path))

func load_game(path:String=SAVE_PATH) -> bool:
	if not FileAccess.file_exists(path):return false
	var v=JSON.parse_string(FileAccess.get_file_as_string(path))
	if not v is Dictionary:return false
	var version=int(v.get("version",0))
	if version<0 or version>SAVE_VERSION:return false
	# v0 development saves use the same flag names, but lacked statistics and audio.
	# Unknown future schemas are never silently overwritten by load.
	if not new_game(str(v.get("room","observatory"))):return false
	for k in w:
		if v.has(k):w[k]=v[k]
	for flag in ["note","chest","cabinet","lens_installed","focus","door","audio"]:w[flag]=bool(w.get(flag,false))
	if not w.chest:w.cabinet=false
	if not w.cabinet:w.lens_installed=false
	if not w.lens_installed:w.focus=false
	if not w.focus:w.door=false
	for k in ["hints","attempts","elapsed"]:w[k]=maxi(0,int(w.get(k,0)))
	if not w.hint_stage is Dictionary:w.hint_stage={}
	if hotspot(str(w.last_hotspot)).is_empty():w.last_hotspot="note"
	w.version=SAVE_VERSION
	music_enabled=bool(v.get("music",w.audio))
	effects_enabled=bool(v.get("effects",w.audio))
	audio_enabled=music_enabled or effects_enabled
	w.music=music_enabled
	w.effects=effects_enabled
	return true
