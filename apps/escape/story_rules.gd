extends RefCounted
## Campaign engravings belong to the whole run; register values and cipher
## offsets belong to the individual room attempt.
const ROUTES=["Archiv","Mechanik"]

static func engraving(seed:int,chapter:int) -> int:
	return 100+posmod(seed*(31+chapter*17)+chapter*chapter*73,900)

static func prepare(source:Dictionary,seed:int,attempt:int,route:String) -> Dictionary:
	var r=source.duplicate(true)
	var chapter=int(r.story)
	var rng=RandomNumberGenerator.new()
	rng.seed=attempt
	var a=rng.randi_range(12,89)
	var b=rng.randi_range(12,89)
	var c=rng.randi_range(12,89)
	var shift=rng.randi_range(2,19)
	var incoming=engraving(seed,chapter-1)
	var outgoing=engraving(seed,chapter)
	var mult=chapter+3
	var checkpoint=(a*mult+b*3+incoming)%10000
	var exit_code=(checkpoint*2+c*5+outgoing)%10000
	var protocol="Prüfcode = I × %d + II × 3 + frühere Gravur. Ausgang = Prüfcode × 2 + III × 5 + neue Gravur. Je vier Stellen; bei Bedarf vorne Nullen."%mult
	if chapter==1:
		protocol+=" Die Startgravur steht im Voss-Brief."
	else:
		protocol+=" Die frühere Gravur steht im Inventar und im Voss-Brief."
	for i in range(r.hotspots.size()):
		var h:Dictionary=r.hotspots[i]
		var variants:Dictionary=h.get("route_variants",{})
		if variants.has(route):
			h=variants[route].duplicate(true)
			r.hotspots[i]=h
		if h.has("story_word"):
			var encrypted=""
			for ch in str(h.story_word):
				encrypted+=String.chr(65+posmod(ch.unicode_at(0)-65+shift,26))
			h.instruction="Entschlüssle %s. Den Versatz findest du im Rechenprotokoll."%encrypted
			protocol+=" Chiffre: jeden Buchstaben %d Stellen zurückschieben (A↔Z)."%shift
		match str(h.id):
			"a":
				h.text=str(h.text).replace("{incoming}","Startgravur: %d."%incoming if chapter==1 else "Frühere Reliktgravur: %d."%incoming)
			"b":
				if h.get("story_choice",false) and route in ROUTES:
					h.options=[route]
					h.solution=route
					h.instruction="Dein Pfad: "+route+". Wechsel nur mit neuer Kampagne."
					h.success="Dein gewählter Pfad: "+route+"."
			"c":h.success="Erste Sperre geöffnet. Register I: %d."%a
			"e":h.success="Zweites Register geöffnet. Register II: %d."%b
			"f":
				h.solution="%04d"%checkpoint
				h.hints[2]="Prüfcode: "+h.solution+"."
				h.success="Prüfcode bestätigt: "+h.solution+"."
			"g":
				h.success="Register III: %d. Du findest %s mit Gravur %d."%[c,h.object.name,outgoing]
				h.object.description=str(h.object.description).replace("{outgoing}",str(outgoing))
			"x":
				h.solution="%04d"%exit_code
				h.hints[2]="Ausgangscode: "+h.solution+"."
	if chapter==8:
		r.victory="Voss’ Wissen wird öffentlich zugänglich. Das Archiv bleibt erhalten." if route=="Archiv" else "Voss’ Maschine erwacht, um ihr Wissen für spätere Generationen zu bewahren."
	for h in r.hotspots:
		if h.id=="d":h.text=protocol
		for g in r.goals:
			if g.id==h.id:g.hints=h.hints.duplicate(true)
	return r
