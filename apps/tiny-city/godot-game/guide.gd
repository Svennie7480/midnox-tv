extends RefCounted
# Zielführung für den Entdecken-Modus: immer genau ein nächstes Ziel mit Anleitung.
# Jede Anleitung nennt den Weg über die Fernbedienung (OK / ≡ Menü) und die Kosten.

const M := "≡ Menü"

static func has_build(city, k: String) -> bool:
	for t in city.w.tiles.values():
		if t.get("build","")==k: return true
	return false

static func steps(city) -> Array:
	var f: Dictionary=city.w.family
	var ms: Dictionary=city.w.milestones
	var res: Dictionary=city.w.res
	var who:String="Partner" if bool(city.w.residents.founder.female) else "Partnerin"
	return [
		{"id":"sammeln","title":"Holz und Stein sammeln",
		 "how":"Geh mit dem Steuerkreuz zu einem Baum oder Felsen und drück OK. Für den Anfang brauchst du etwa 3 Holz und 3 Stein.",
		 "done":ms.get("werkzeug",false) or (int(res.get("Holz",0))>=3 and int(res.get("Stein",0))>=3)},
		{"id":"werkzeug","title":"Steinwerkzeug herstellen",
		 "how":M+" › Dorf & Übersicht › Welt & Fortschritt › „Steinwerkzeug herstellen“. Kostet 1 Holz + 2 Stein.",
		 "done":ms.get("werkzeug",false)},
		{"id":"feuer","title":"Feuer entdecken",
		 "how":"Im selben Menü (Welt & Fortschritt): „Feuer entdecken“. Kostet 2 Holz + 1 Stein. Danach kannst du ein Lagerfeuer bauen.",
		 "done":ms.get("feuer",false)},
		{"id":"lager","title":"Ein Lagerfeuer bauen",
		 "how":"Stell dich auf eine freie Wiese, "+M+" › Bauen › Lagerfeuer (2 Holz + 2 Stein). Am Feuer wird aus Früchten eine warme Mahlzeit.",
		 "done":has_build(city,"lager")},
		{"id":"heim","title":"Ein Zuhause haben",
		 "how":"Bau eine Urhütte ("+M+" › Bauen › Wohnen, 4 Holz + 2 Stein) oder stell dich auf eine Höhle und wähle „Höhle beziehen“. Das erste Zuhause wird automatisch deins.",
		 "done":str(f.home)!=""},
		{"id":"partner","title":who+" finden",
		 "how":"Sammle 3 Früchte (Beerensträucher und Obstbäume: OK). Dann auf deinem Zuhause "+M+" › Familie & Beziehung › „"+who+" kennenlernen“. Voraussetzung: Feuer und ein freier Schlafplatz.",
		 "done":bool(f.partner)},
		{"id":"ernten","title":"Etwas anpflanzen und ernten",
		 "how":"Stell dich auf eine freie Wiese, "+M+" › Pflanzen › z. B. Beerenstrauch (1 Frucht). Sobald er reif ist, drück auf dem Strauch OK zum Ernten.",
		 "done":ms.get("ernten",false)},
		{"id":"bond","title":"Eine innige Beziehung",
		 "how":"Familie & Beziehung › „Zeit zu zweit verbringen“ – an verschiedenen Spieltagen, bis die Beziehung 3/3 erreicht.",
		 "done":int(f.bond)>=3 or not f.children.is_empty() or int(f.due)>=0},
		{"id":"baby","title":"Nachwuchs bekommen",
		 "how":"Familie & Beziehung › „Liebe & Nachwuchs“. Braucht 5 Früchte + 2 Holz, satte Eltern und ein freies Bett im Zuhause (die Urhütte hat 3).",
		 "done":not f.children.is_empty() or int(f.due)>=0},
	]

const TASK_HOW := {
	"werkzeug":"Welt & Fortschritt › „Steinwerkzeug herstellen“ (1 Holz + 2 Stein).",
	"feuer":"Welt & Fortschritt › „Feuer entdecken“ (2 Holz + 1 Stein).",
	"heim":"Bau ein Wohngebäude dieser Epoche: "+M+" › Bauen › Wohnen.",
	"ernten":"Pflanze etwas ("+M+" › Pflanzen) und ernte es reif mit OK.",
	"anbau":"Säe Getreide: auf einer Wiese "+M+" › Pflanzen › Weizen – oder einen Acker bauen und aussäen.",
	"handel":"Bau einen Tauschmarkt ("+M+" › Bauen) und tausche dort Rohstoffe.",
	"tier":"Freunde dich mit einem Tier an: auf einer Wiese "+M+" › Tiere (2 Früchte).",
	"metall":"Bau Kupfererz in einer Höhle ab und schmilz es im Schmelzofen – oder Welt & Fortschritt › „Metall herstellen“.",
	"forschung":"Forsche: Welt & Fortschritt › Technologiebaum, oder betreibe eine Schule bzw. ein Labor.",
	"beruf":"Gib einem Bewohner einen Beruf: Dorf & Übersicht › Dorfbewohner › Bewohner wählen › Beruf.",
}

# Liefert {title, how, id} für das nächste offene Ziel, oder {} im Freien Bauen.
static func next_goal(city) -> Dictionary:
	if city.has_method("gifts") and not city.gifts().is_empty():
		var n:int=city.gifts().size()
		return {"id":"geschenke","title":"%d Geschenk%s vom Weihnachtsmann"%[n,"e" if n>1 else ""],
			"how":"Sie liegen rund um dein Zuhause und glitzern. Hingehen und OK drücken – jedes bringt Rohstoffe und gute Laune."}
	if city.creative(): return {}
	# Essen geht vor: wer hungert oder bald nichts mehr hat, bekommt das als nächstes Ziel
	if city.has_method("food_portions") and city.w.get("hunger_enabled",true):
		var people:int=city.w.residents.size()
		var food:int=city.food_portions()
		var hungry:int=city.hungry_count()
		if hungry>0 or (people>=2 and food<people):
			return {"id":"essen","title":("%d Bewohner haben Hunger!"%hungry) if hungry>0 else "Vorräte auffüllen",
				"how":"Alle 3 Tage isst jeder Bewohner 1 Portion – Vorrat: %d für %d Bewohner. Ernte Beerensträucher und Obstbäume (OK), pflanze neue (%s › Pflanzen), angle am Fluss oder koche am Lagerfeuer."%[food,people,M]}
	for s in steps(city):
		if not s.done: return s
	var rem: Array=[]
	for k in city.data.MILE[int(city.w.era)]:
		if not city.w.milestones.get(k,false): rem.append(k)
	if int(city.w.era)>=8 and rem.is_empty():
		return {"id":"ende","title":"Deine Stadt ist in der Zukunft angekommen","how":"Alle Epochen geschafft! Bau weiter, gründe Familien und sammle Errungenschaften."}
	if rem.is_empty() and int(city.w.era)<8:
		var PROG=load("res://progress.gd")
		var need:int=PROG.era_requirement(int(city.w.era))
		var lv:int=PROG.level(city)
		if lv<need:
			return {"id":"dorfstufe-"+str(need),"title":"Dorfstufe %d erreichen (jetzt %d)"%[need,lv],
				"how":"Baue neue Gebäudearten, baue Gebäude aus und beginne das Wunder der Epoche (Bauen › Wunder der Epochen). Übersicht: Dorf & Übersicht › Dorfstufe & Wunder."}
	if rem.is_empty():
		return {"id":"epoche","title":"Bereit für "+str(city.data.ERAS[int(city.w.era)+1])+"!",
			"how":M+" › Dorf & Übersicht › Welt & Fortschritt › „Nächste Epoche“. Neue Gebäude, Tiere und Pflanzen warten."}
	var k: String=rem[0]
	return {"id":"era-"+str(city.w.era)+"-"+k,"title":str(city.data.TASK[k])+(" (noch %d Ziele bis zur nächsten Epoche)"%rem.size() if rem.size()>1 else " (letztes Ziel dieser Epoche)"),
		"how":TASK_HOW.get(k,"")}

# Hilfe-Themen für „Wie geht …?“
static func topics(city) -> Array:
	var who:String="Partner" if bool(city.w.residents.founder.female) else "Partnerin"
	return [
		["Steuerung","Steuerkreuz: über die Karte gehen. OK: das, was unten in der Leiste steht (z. B. Baum fällen) – du bleibst auf der Karte. ≡ Menü (oder Play/Pause): alle Aktionen für dieses Feld. Zurück: eine Ebene zurück."],
		["Holz, Stein, Früchte","Bäume geben 3 Holz, Felsen 3 Stein – einfach hingehen und OK drücken. Früchte gibt es an Beerensträuchern und Obstbäumen, sobald sie reif sind."],
		["Lagerfeuer","Erst „Feuer entdecken“ (Welt & Fortschritt, 2 Holz + 1 Stein, braucht Steinwerkzeug). Dann auf einer Wiese ≡ Menü › Bauen › Lagerfeuer (2 Holz + 2 Stein)."],
		["Zuhause","Urhütte bauen (4 Holz + 2 Stein, 3 Schlafplätze) oder eine Höhle beziehen (4 Schlafplätze). Auf dem Haus: „Als Zuhause wählen“."],
		[who+" finden","Du brauchst Feuer, ein Zuhause mit freiem Schlafplatz und 3 Früchte. Auf deinem Zuhause ≡ Menü › Familie & Beziehung › „"+who+" kennenlernen“."],
		["Kinder","Zeit zu zweit verbringen (an mehreren Tagen) bis zur Beziehung 3/3. Dann „Liebe & Nachwuchs“: 5 Früchte + 2 Holz und ein freies Bett. Das Baby kommt nach 3 Spieltagen, Kinder wachsen in 10 Tagen heran."],
		["Essen & Hunger","Bewohner werden hungrig. Am Lagerfeuer werden aus 2 Früchten + 1 Holz 3 Mahlzeiten (Feuer auswählen › Produktion ein, später Lager abholen mit OK). Jagen und Angeln bringen Fleisch und Fisch."],
		["Tiere","Auf einer Wiese ≡ Menü › Tiere (2 Früchte). Tiere helfen beim Sammeln. Ein Zaun (Gehege) verhindert, dass sie weglaufen."],
		["Nächste Epoche","Jede Epoche hat ein paar Ziele (oben links angezeigt). Sind alle geschafft: Welt & Fortschritt › „Nächste Epoche“."],
		["Höhlen & Bergbau","Stell dich auf eine Höhle › „Höhle erkunden“. Drinnen findest du Erzadern. Ab der Bronzezeit lohnt ein Bergwerk und ein Schmelzofen."],
	]
