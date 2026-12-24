extends SceneTree
# Fehlerprotokoll: fängt Fehler ein, zählt Wiederholungen, speichert, Bericht im Menü
var v
var n=0
var failed=false
func check(ok:bool,m:String) -> void:
	if not ok: print("FAIL errorlog: ",m); failed=true
func _initialize():
	v=load("res://main.tscn").instantiate(); root.add_child(v)
func _process(_dt) -> bool:
	n+=1
	if n!=10: return false
	var log=v.errlog
	check(log!=null, "logger installed")
	log.clear()
	for i in range(2): push_error("Testfehler A")
	push_error("Testfehler B")
	check(log.entries.size()==2 and log.total()==3, "dedupe %d/%d"%[log.entries.size(),log.total()])
	log.flush()
	check(FileAccess.file_exists(log.PATH), "saved")
	var again=load("res://error_log.gd").new()
	check(again.entries.size()==2, "reload from file")
	v.city.new_world("discover",0,5); v.begin()
	v.error_report()
	check(v.status.text.contains("Testfehler B") and v.status.text.contains("Gerät:"), "report shows entries")
	log.clear()
	check(log.total()==0, "clear")
	if not failed: print("PASS errorlog: captures errors, dedupes, persists, report menu, clear.")
	quit(1 if failed else 0)
	return false
