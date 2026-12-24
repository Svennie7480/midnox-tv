extends SceneTree
# Sicherungen: rotieren (max. 3), beschädigter Spielstand fällt auf Sicherung zurück, Menü lädt Sicherung
var v
var n=0
var failed=false
func check(ok:bool,m:String) -> void:
	if not ok: print("FAIL backup: ",m); failed=true
func _initialize():
	v=load("res://main.tscn").instantiate(); root.add_child(v)
func _process(_dt) -> bool:
	n+=1
	if n!=10: return false
	var c=v.city
	for p in [c.MAIN_SLOT]+range(1,5).map(func(i): return c.backup_path(c.MAIN_SLOT,i)):
		if FileAccess.file_exists(p): DirAccess.remove_absolute(ProjectSettings.globalize_path(p))
	c.new_world("discover",0,77); v.begin()
	for d in [3,4,5,6]:
		c.w.day=d
		c.save_game()
		c.rotate_backups(c.MAIN_SLOT,true)
	var bs=c.backups(c.MAIN_SLOT)
	check(bs.size()==3 and bs[0].day==6 and bs[2].day==4, "three rotating backups "+str(bs.map(func(b):return b.day)))
	# Hauptstand kaputt machen
	var f=FileAccess.open(c.MAIN_SLOT,FileAccess.WRITE); f.store_string("{kaputt"); f.close()
	check(c.load_with_backup(c.MAIN_SLOT) and int(c.w.day)==6, "corrupt save falls back to newest backup")
	check(str(c.w.news).contains("Sicherung"), "player is told")
	# Menü: ältere Sicherung laden
	c.w.day=9; c.save_game()
	v.backup_menu()
	var btn=null
	for b in v.actions.get_children():
		if b is Button and b.text.begins_with("Tag 4"): btn=b
	check(btn!=null, "menu lists backups")
	if btn: btn.pressed.emit()
	check(int(c.w.day)==4, "backup loaded from menu, day %d"%int(c.w.day))
	check(c.backups(c.MAIN_SLOT)[0].day==9, "current state saved before restoring")
	if not failed: print("PASS backup: rotating backups, corrupt-save fallback, restore menu keeps current state.")
	quit(1 if failed else 0)
	return false
