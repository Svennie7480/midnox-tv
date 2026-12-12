# MIDNOX Tiny City — illustrated isometric Godot beta 0.4.0

A separate native Godot 4.7.2 game for Android-based Fire TV and Android tablets.
This updates the previous native 3D beta in place, package `de.midnox.tinycity3d`;
the native save filename and schema remain unchanged. The separate WebView beta `de.midnox.tinycity` and its save remain untouched. No automatic
migration between these two different save formats.

- Illustrated 2D isometric world with original painted sprites, a continuous
  meadow texture, subtle water reflections, lively animals and active factory smoke.
  Smooth camera panning, rotation and zoom. Streamed tiles mean
  creative mode can continue beyond the initially visible map.
- Nine selectable starting eras, Discover and free-build modes, milestones,
  achievements, all fifteen building types, eight independent production loops,
  resource collection, trade, research, clothing and a job.
- Ten animal species including cats, dogs, monkeys, birds, bees, sheep; training
  and same-species breeding. Five plant types with harvesting, growth, inherited
  traits and bee/bird dispersal. Original music and effects, independent toggles.
- Local JSON save (atomic replacement), no network requirement or monetization.
- Godot OpenGL Compatibility renderer; Android min SDK 24, target SDK 36;
  ARM 32/64-bit. Older Fire OS 5 and non-Android models are not supported.

## Controls

Remote/d-pad moves selection, OK opens the action list, d-pad/OK selects an
action. Back swaps action list and map. On tablets, touch a tile and choose an
action. Camera and audio controls in Einstellungen. A factory needs materials
and a free worker in Discover mode. Select it, start production and collect
finished goods from its local inventory.

## Build & test
Use Godot **4.7.2**, official matching export templates, Android build-tools
36.0.0, configured JDK/SDK and Python with Pillow. Desktop run:
`godot --path .`. Import first:
```
godot --headless --path . --editor --import --quit
godot --headless --path . --script res://tests/model_test.gd
godot --headless --path . -- --selftest
```
For a signed sideload APK, run `tools/build_android.sh`; it reads the private
keystore path, alias/password and Android SDK from environment variables. Never
commit signing secrets. The prebuilt-template TV patch adds optional touch,
faketouch and leanback features, Leanback launch intent and a 320×180 banner.
The build fails if the expected Godot manifest structure changes.

Headless game/model tests and APK signature/manifest verification do not replace
real device tests. Frame rate, visual rendering, remote key mapping and installation
on Fire TV Cube/Stick and tablets still require physical device testing. The MIDNOX Store listing is a beta; real device testing remains necessary. For Google Play later,
set up Gradle/AAB and official TV manifest resources with Play Console testing.

## Licenses
The Godot engine uses the MIT license: see LICENSE-GODOT.txt and
COPYRIGHT-GODOT.txt for its bundled third-party materials (also inside the app).
Game artwork and audio were made for MIDNOX Tiny City. See ART_SOURCES.md.
