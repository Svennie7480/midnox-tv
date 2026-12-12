# Tiny City – Godot 3D-Technikprototyp
Getrennte Machbarkeitsstudie, keine vollständige Portierung oder neue Store-APK.
Godot 4.7.2, Compatibility-Renderer (OpenGL), originale prozedurale Meshes und eigene synthetisierte Musik/Töne. Keine fremden Game-Assets.
- Orthografische Kamera, echte räumliche Geometrie, Schatten, Bäume, Häuser mit sichtbaren Balken/Fenstern/Dächern, Feld, Brücke, Schafe und eine Fabrik mit animiertem Rauch.
- Werkzeuge über Steuerkreuz/OK, Zurück/Escape zwischen Welt und Menü; per Touch Feld antippen. Kamera drehen/zoomen. C leert das Lager, R dreht die Kamera.
- Eine Fabrik verarbeitet 2 Holz und 2 Metall innerhalb ~8 s zu 4 Waren. Baumfällen und Steinabbau erhöhen Inventar. Kostenlose Häuser auf freien Feldern zum Testen.
- Die 3D-Demo besitzt noch KEINE Epochen-/Genetik-/Speicherlogik aus dem bisherigen Spiel. Das bestehende Spiel bleibt bis zur vollständigen Portierung erhalten.
- Desktop-Test: `godot --path godot-prototype --editor`; danach F6/F5 oder `godot --path godot-prototype`.
- Reproduzierbarer Logiktest: `godot --headless --path godot-prototype --editor --import --quit`, danach `godot --headless --path godot-prototype -- --selftest`.
- Android-Export mit offiziellen Godot-Exportvorlagen ist vorgesehen, aber in diesem Stand nicht eingerichtet/getestet. Reale Fire-TV-Tests mit Steuerkreuz und Leistungsmessung nötig. Alte Fire-OS-Versionen und nicht Android-basierte Amazon-Geräte sind separat zu prüfen.
- Godot ist MIT-lizenziert (https://godotengine.org/license/); bei der späteren Redistribution die erforderlichen Lizenzhinweise aufnehmen.
