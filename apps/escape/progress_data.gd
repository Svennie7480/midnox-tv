extends RefCounted
## Persistent local achievements and distinct records per room and rule set.
const MODES=["relaxed","standard","hardcore"]
const MODE_NAMES={"relaxed":"Entspannt","standard":"Standard","hardcore":"Hardcore"}
const HARDCORE_LIMIT=5
var totals:Dictionary={"seconds":0,"hints":0,"mistakes":0,"wins":0,"failed":0}
var records:Dictionary={}
var history_partial=false

func mode_name(mode:String) -> String:
	return str(MODE_NAMES.get(mode,"Standard"))

func add(key:String,amount:int=1) -> void:
	if totals.has(key):totals[key]=int(totals[key])+maxi(0,amount)

func for_room(id:String,mode:String) -> Dictionary:
	var modes:Dictionary=records.get(id,{})
	return modes.get(mode,{})

func win(id:String,mode:String,seconds:int,hints:int,mistakes:int) -> bool:
	if not mode in MODES:mode="standard"
	var modes:Dictionary=records.get(id,{})
	var rec:Dictionary=modes.get(mode,{"wins":0,"no_hint":0,"perfect":0,"best":-1})
	rec.wins=int(rec.wins)+1
	if hints==0:rec.no_hint=int(rec.no_hint)+1
	if hints==0 and mistakes==0:rec.perfect=int(rec.perfect)+1
	var best=int(rec.best)
	var improved=mode!="relaxed" and (best<0 or seconds<best)
	if improved:rec.best=maxi(0,seconds)
	modes[mode]=rec
	records[id]=modes
	add("wins")
	return improved

func time_string(seconds:int) -> String:
	if seconds<0:return "—"
	return "%02d:%02d"%[floori(seconds/60.0),seconds%60]

func duration_string(seconds:int) -> String:
	if seconds<3600:return time_string(seconds)
	return "%d h %02d min"%[floori(seconds/3600.0),floori((seconds%3600)/60.0)]

func best_text(id:String,mode:String) -> String:
	return time_string(int(for_room(id,mode).get("best",-1)))

func count_flag(key:String,mode:String="") -> int:
	var count=0
	for id in records:
		var modes:Dictionary=records[id]
		for m in modes:
			if mode.is_empty() or m==mode:count+=int(modes[m].get(key,0))
	return count

func room_flag(id:String,key:String) -> bool:
	var modes:Dictionary=records.get(id,{})
	for m in modes:
		if int(modes[m].get(key,0))>0:return true
	return false

func unique_mode_wins(mode:String) -> int:
	var n=0
	for id in records:
		if int(for_room(id,mode).get("wins",0))>0:n+=1
	return n

func achievement(id:String,title:String,description:String,done:int,target:int=1) -> Dictionary:
	return {"id":id,"title":title,"description":description,"done":mini(maxi(done,0),target),"target":target,"earned":done>=target}

func achievements(rooms:Array,completed:Dictionary) -> Array[Dictionary]:
	var out:Array[Dictionary]=[]
	var n=0
	for r in rooms:
		if bool(completed.get(r.id,false)):n+=1
	out.append(achievement("first","Erste Flucht","Entkomme aus einem Raum.",n))
	out.append(achievement("five","Spürnase","Löse 5 verschiedene Räume.",n,5))
	out.append(achievement("ten","Rätselprofi","Löse 10 verschiedene Räume.",n,10))
	out.append(achievement("fifteen","Schlossknacker","Löse 15 verschiedene Räume.",n,15))
	out.append(achievement("twenty","Escape-Meister","Löse 20 verschiedene Räume.",n,20))
	out.append(achievement("all25","Unaufhaltsam","Löse 25 verschiedene Räume.",n,25))
	var independent=0
	for r in rooms:
		if room_flag(str(r.id),"no_hint"):independent+=1
	out.append(achievement("independent","Auf eigene Faust","Löse 5 Räume ohne Hinweise.",independent,5))
	out.append(achievement("perfect","Makellose Flucht","Ein Sieg ohne Tipp und Fehlversuch.",count_flag("perfect")))
	var hc=unique_mode_wins("hardcore")
	out.append(achievement("hardcore_first","Nerven aus Stahl","Löse einen Raum im Hardcore-Modus.",hc))
	out.append(achievement("hardcore_three","Harte Nuss","Löse 3 Räume im Hardcore-Modus.",hc,3))
	for r in rooms:
		var id=str(r.id)
		var title=str(r.short_title)
		out.append(achievement("room_"+id,title,"Entkomme aus diesem Raum.",int(bool(completed.get(id,false)))))
		out.append(achievement("solo_"+id,title+" – solo","Entkomme ohne einen Hinweis.",int(room_flag(id,"no_hint"))))
	return out

func to_dict() -> Dictionary:
	return {"totals":totals.duplicate(true),"records":records.duplicate(true),"history_partial":history_partial}

func load_data(raw:Variant,valid_ids:Array[String]) -> bool:
	if not raw is Dictionary or not raw.get("records",null) is Dictionary or not raw.get("totals",null) is Dictionary:return false
	for k in totals:
		totals[k]=maxi(0,int(raw.totals.get(k,0)))
	history_partial=bool(raw.get("history_partial",false))
	records={}
	for id in raw.records:
		if not str(id) in valid_ids or not raw.records[id] is Dictionary:continue
		var modes={}
		for mode in MODES:
			var rec:Variant=raw.records[id].get(mode,{})
			if not rec is Dictionary:continue
			var wins=maxi(0,int(rec.get("wins",0)))
			if wins==0:continue
			var no_hint=clampi(int(rec.get("no_hint",0)),0,wins)
			var perfect=clampi(int(rec.get("perfect",0)),0,no_hint)
			modes[mode]={"wins":wins,"no_hint":no_hint,"perfect":perfect,"best":-1 if mode=="relaxed" else maxi(-1,int(rec.get("best",-1)))}
		if not modes.is_empty():records[id]=modes
	totals.wins=maxi(int(totals.wins),count_flag("wins"))
	return true
