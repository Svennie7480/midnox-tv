#!/usr/bin/env python3
"""Update only the SchichtPilot Store entry after verifying its signed APK."""
import json,sys
from pathlib import Path
p=Path(sys.argv[1]);version,url=sys.argv[2:4]
data=json.loads(p.read_text())
entry={"id":"midnox-pilot","name":"midnox SchichtPilot (Beta)","cat":"midnox","pkg":"de.midnox.pilot","url":url,"version":version,"desc":"Privater Schichtplaner für Android-Handys, Tablets und Fire TV: Direkter PERDIS WebComm-Dienstplanimport mit eigenem Login, historische Monatsimporte, freiwilliger verschlüsselter PERDIS-Hintergrundabgleich mit Änderungsverlauf und Benachrichtigungen (automatische Übernahme neuer/geänderter Plandienste auch rückwirkend beim Öffnen, geschützte Ist-Daten, genaue Abrufdiagnose), Stempeluhr, Android-Widget, PDF-Jahresbericht, Dienstnotizsuche, Dark Mode, großes Statistik-Dashboard mit Monats-/Jahresvergleich, Dienstverteilung und Arbeitsrhythmus, persönlicher Brutto-Verdienst- und Zuschlagsrechner (Schätzung), konfigurierbare Ruhezeit-Hinweise, Urlaubsoptimierer, Foto-/Screenshotimport mit lokaler Texterkennung, Monatskalender mit direkter Monats-/Jahreswahl, CSV-Import mit Vorschau, optionaler Schichtwecker mit einstellbarem Vorlauf (Geräteberechtigungen nötig), flexible Vorlagen, wiederkehrende Schichtmuster, geteilte Dienste und Nachtdienste, Plan-/Ist-Zeiten, Stundenkonto, Urlaubskonto, CSV-Export und JSON-Backup. Lokal gespeichert, ohne MIDNOX-Konto und Werbung; Internet nur beim optionalen manuellen oder automatischen PERDIS-Abruf. Kostenlose Beta."}
matches=[i for i,a in enumerate(data["apps"]) if a.get("id")==entry["id"]]
if len(matches)>1:raise SystemExit("Duplicate Store entry")
if matches:
    previous=data["apps"][matches[0]]
    if previous.get("pkg")!=entry["pkg"]:raise SystemExit("Package identity changed")
    if tuple(map(int,previous["version"].split(".")))>tuple(map(int,version.split("."))):raise SystemExit("Refusing downgrade")
    data["apps"][matches[0]]=entry
else:data["apps"].append(entry)
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
