extends Logger
# Fehlerprotokoll für Tester: Skriptfehler und Engine-Fehler landen in user://fehlerbericht.json
# (gleiche Fehler werden gezählt statt wiederholt). In den Einstellungen anzeigbar.
const PATH := "user://fehlerbericht.json"
const KEEP := 40
var entries: Array = []
var lock := Mutex.new()
var dirty := false

func _init() -> void:
	if FileAccess.file_exists(PATH):
		var v=JSON.parse_string(FileAccess.get_file_as_string(PATH))
		if v is Array: entries=v

func _log_error(function: String, file: String, line: int, code: String, rationale: String, _editor_notify: bool, error_type: int, script_backtraces: Array[ScriptBacktrace]) -> void:
	var where="%s:%d"%[file.get_file(),line]
	# Bei Skriptfehlern die Stelle im Spielskript statt der Engine-Stelle angeben
	if not script_backtraces.is_empty() and script_backtraces[0].get_frame_count()>0:
		var bt: ScriptBacktrace=script_backtraces[0]
		where="%s:%d (%s)"%[bt.get_frame_file(0).get_file(),bt.get_frame_line(0),bt.get_frame_function(0)]
	var text=(rationale if rationale!="" else code).strip_edges()
	add(["Fehler","Warnung","Skriptfehler","Shader"][clampi(error_type,0,3)],text,where)

func _log_message(_message: String, _error: bool) -> void:
	pass

func add(kind: String,text: String,where: String) -> void:
	lock.lock()
	var now=Time.get_datetime_string_from_system(false,true)
	var found=false
	for e in entries:
		if e.text==text and e.where==where:
			e.count=int(e.count)+1; e.last=now; found=true
			break
	if not found:
		entries.append({"kind":kind,"text":text.left(300),"where":where,"count":1,"first":now,"last":now})
		while entries.size()>KEEP: entries.pop_front()
	dirty=true
	lock.unlock()

# Vom Hauptthread aus regelmäßig aufgerufen – Schreiben nie aus dem Logger-Rückruf selbst
func flush() -> void:
	if not dirty: return
	lock.lock()
	var data=JSON.stringify(entries)
	dirty=false
	lock.unlock()
	var f=FileAccess.open(PATH,FileAccess.WRITE)
	if f!=null: f.store_string(data)

func clear() -> void:
	lock.lock(); entries.clear(); dirty=true; lock.unlock()
	flush()

func total() -> int:
	var n=0
	for e in entries: n+=int(e.count)
	return n
