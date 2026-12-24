# MIDNOX Immersion · ABYSS 0.7.1

Android / Fire TV, de.midnox.immersion, versionCode 13. This build combines Station Zero (including Survival and Horror) with the separate Nachtschicht and Die vierte Person stories. The notes below describe earlier versions.

The Station Zero campaign, Survival and Horror share the original save slot. Nachtschicht uses midnox.immersion.night.v1. Die vierte Person keeps midnox.immersion.four.1. On first load, a recognizable Nachtschicht branch from 0.6.1 is copied to the night slot if it is empty. Common scenes before branching cannot be distinguished from the older Station Zero save and remain in its slot. Settings are shared. Switching between pages closes any active LAN room.

Build with bash tools/build_android.sh and the original external signing key. Run npm test with Playwright, CHROMIUM, a JDK, Python and ffprobe. The 94 existing voice files are bundled with 127 new recordings covering 129 additional lines, including all 12 decision-dependent responses. The primary campaign and episodes have separate audio manifests. The episode pack is rebuilt with python3 tools/pack061.py from the supplied OGG files. No API calls are needed for a build. No credential is distributed with this release.

# MIDNOX Immersion · ABYSS

Original independent Android / Fire TV interactive science-fiction experience, in German. Package `de.midnox.immersion`. First playable pilot, not a finished commercial movie. No relation to any existing game or film. The story is fiction and provides no diving or emergency procedure instructions.

## Play
- New mission or resume a locally stored mission. Three fictional crew members and a station AI.
- 15 authored scenes, eight original generated cinematic locations and four original character/AI portraits; gentle animated camera movement. No generated full-motion film footage in this pilot.
- 6 distinct endings. Automated exhaustive walk: 3,230 complete choice paths (many share scenes and endings). Energy, air reserve, team trust and knowledge change with choices.
- Original procedural ambient soundtrack, two loops, sonar/radio sound effects. Separate toggles for music, voice, motion and automatic dialogue.
- German offline Android system TTS if available; speaker-specific pitch/rate, automatic captions. If a German offline voice is absent, text captions and original music remain. No ElevenLabs API key, professional speech files, or internet dependency for the solo story.
- Android touch, TV D-pad, responsive portrait / landscape. Menu has manual replay, settings, save, and optional multiplayer.

## Local multiplayer (experimental)
Open "Gemeinsam spielen" or "Handys koppeln". The Android host starts a temporary local HTTP server on an ephemeral port. The screen displays an IPv4 URL and 6-digit PIN; phones on the same trusted Wi-Fi enter these manually in their browser. One phone per role (captain, technician, science) may join. Each role sees a tailored hint and can cast a vote once a choice is displayed. The TV displays votes and explicitly confirms the final decision. The host can always select a choice, including when a phone disconnects. Roles expire after 60 seconds without polling. Room closes when app exits or pauses. Room uses no external service; not encrypted, not for untrusted Wi-Fi. PIN guards joining; controller hints are not a confidentiality boundary against other authenticated local players. Do not forward the port to the internet. QR pairing and online multiplayer are not included yet.

## Optional Home Assistant
The app accepts a local IPv4 Home Assistant webhook only, as an explicit opt-in in the Smart Home menu. Use a user-generated secret webhook ID and do not publish it. Do not use any actual alarm, lock, camera, or safety device as an action. HTTPS certificates are verified; plain HTTP is permitted only to the configured private IPv4 address. Endpoint is retained in process memory, never logged or published. The webhook receives:
```json
{"episode":"abyss","effect":"calm"}
```
Other effects `mystery` and `alert`. The app shows HTTP response status but cannot guarantee lamp behavior. Set up an automation on your own HA install; choose lights for the game, e.g.:

```yaml
alias: MIDNOX ABYSS Licht
triggers:
  - trigger: webhook
    webhook_id: REPLACE_WITH_YOUR_LONG_RANDOM_ID
    allowed_methods:
      - POST
    local_only: true
conditions:
  - condition: template
    value_template: "{{ trigger.json.episode == 'abyss' and trigger.json.effect in ['calm','mystery','alert'] }}"
actions:
  - action: light.turn_on
    target:
      entity_id: light.REPLACE_WITH_YOUR_LAMP
    data:
      rgb_color: "{{ {'calm': [30,110,180], 'mystery': [80,70,200], 'alert': [210,70,35]}[trigger.json.effect] }}"
      brightness_pct: 45
      transition: 3
mode: restart
```

This is a proposed automation example, not tested against a physical Home Assistant system. Test it with a single lamp. No flashing. App currently does not capture/restore the original lamp state. No direct Hue discovery. No secret in source.

## Build and tests
- `node tests/story.test.js`
- JDK: `javac -d /tmp/immersion-lan src/de/midnox/immersion/LocalSession.java tests/LanTest.java tests/LanBrowserHarness.java` and `java -cp /tmp/immersion-lan de.midnox.immersion.LanTest`
- Playwright + Chromium: `npm install --ignore-scripts`, `npx playwright install chromium`, then `node tests/ui.test.js` and `node tests/controller.test.js` (set CHROMIUM to local browser if applicable; controller harness class compiled as above).
- `tools/build_android.sh`: set ANDROID_HOME, IMMERSION_KEYSTORE_PATH, IMMERSION_KEY_ALIAS, IMMERSION_KEY_PASS. APK signing and package checked. No credentials in Git.
- Original artwork created with image generation for this game, existing MIDNOX logo from owner's project; original music generated by `tools/make_audio.py`. Future commercial publication requires review of generation service usage rights. 
- Browser/JVM tests cover story, local server, phone UI, vote path, storage, touch/resizing, D-pad emulation; physical Android/Fire TV and Home Assistant not yet tested.

## Next
Professional pre-rendered German voice recording pack, genuine generated video clips, episode-pack loader, QR join, accessibility refinements, physical-device QA, and only then commercial store publication. This pilot is independent of all other MIDNOX apps and does not change the Store catalog.

## 0.2.0 — Cinematic audio
- Eight original looped location ambiences, eight short scene effects (sonar, power-down, heavy door, ocean contact, radio, docking, ascent and fictional soft warning); separate music/effects/voice toggles. Original procedural assets are generated by `tools/make_sfx.py`.
- Audio mix automatically ducks music/ambience during dialogue, stops when interrupted or backgrounded, and resumes with the corresponding scene. Added sonar preview.
- Pre-recorded dialogue support through `assets/audio_pack.js`; if an individual voice clip is absent/unplayable, the existing German offline-device-voice/subtitle path remains. Story/save format is unchanged.
- `python3 tools/render_elevenlabs.py` is a no-credit dry run: 52 lines, 3,572 text characters, 8 sound effects. `--generate` requires `ELEVENLABS_API_KEY` in the environment. The GitHub Actions workflow uses the owner's repository secret. Optional repository variables ELEVENLABS_MARA_VOICE_ID, ELEVENLABS_JONAS_VOICE_ID, ELEVENLABS_LIA_VOICE_ID, ELEVENLABS_ECHO_VOICE_ID and ELEVENLABS_CONTROL_VOICE_ID select distinct licensed voices. Without IDs, the renderer selects from available preset voices. Generated assets are stored as a workflow artifact, not automatically published; unconfirmed or partial outputs are not represented as a complete pack. To install a verified pack, copy its `assets/audio/voice_*.ogg`, generated `sfx_*.ogg` and `assets/audio_pack.js` into the app's corresponding assets, rebuild and sign with the unchanged key. No API key is bundled in APK or Git. Check license and available credits before generation or commercial publishing.

## 0.2.1 — Full German studio-style dialogue
- All 52 original lines have been generated using Five ElevenLabs Infinity voices: Mara/Elara, Jonas/Darian, Lia/Talia, ECHO/Elowen and control/Eldrin. Multilingual v2, offline Opus, with radio filtering for ECHO and control. Voice IDs follow the published ElevenLabs Infinity voice list. The owner confirmed a paid ElevenLabs subscription.
- The sound-generation endpoint refused the provided restricted key (HTTP 401); eight procedural scene effects and eight original ambiences remain in this build. No generated ElevenLabs sound effect is represented as present. No key is included.
- The voice pack test asserts all 52 recordings match story IDs; UI tests verify the first recording is requested and replay is available. The existing save data and signing identity remain unchanged.

## 0.2.2 — ElevenLabs cinematic sound effects
- Eight scene cues have been replaced by real ElevenLabs-generated sound effects: sonar, blackout, watertight door, deep-sea contact, radio squelch, docking, ascent and warning. Eight existing original looped ambiences and two music loops are retained. All 52 prior offline dialogue files are byte-for-byte unchanged.
- `--effects-only` verifies the complete cached recording pack and refuses any speech synthesis or voice-library access. Only the eight missing sound files were requested. The generation reported character-cost headers totaling 320; actual billing is determined by the account. No credentials in the application or repository.
- Full voice and effect manifest checks, offline browser playback, story, LAN controller and signed APK tests. Physical Fire TV playback still requires device QA.

## 0.2.3 — Fire TV and MIDNOX Store
- Fire TV hardware feature detection, D-pad focus and Enter/Select handling, explicit older-WebView-friendly syntax and CSS layout/focus fallbacks. Fire OS 6 and later targeted (min API 23; Fire OS 5/API 22 not supported).
- Same Android package, signature identity, saved games, 52 recorded voices and all eight ElevenLabs effects. No API calls or newly generated assets.
- App is listed in the existing MIDNOX Store catalog in category `midnox`, using the direct APK URL. Browser TV-bridge and keyboard tests supplement the normal story, audio, mobile and LAN tests. Physical Fire TV hardware still untested.

## 0.3.0 — Director's Cut
- Six new original stereo sample-free scores, normalized for small TV speakers, plus eight new action cues. Existing eight ElevenLabs scene sounds, eight atmospheres and 52 recordings are retained. Sound design reacts to decisions and recurring scene events, and music is no longer almost muted during dialog. A music preview and three gain levels are available.
- Native Android MediaPlayer mixer for music/ambience/cues (separate bounded channels), MP3 score, browser fallback on error, pause/resume cleanup. Existing offline recorded speech is unchanged.
- Six scene-specific interactive challenges, including signal memory, fictional energy allocation and final manoeuvres. Optional 35/45-second input countdowns pause in menus/background; the finale auto-advances by default (both switchable). Choices and failed attempts affect resources and lead to seven different outcomes, including a failure ending. Each ending now has three distinct cinematic story beats before the mission report. Old saved games migrate without a package or signature change.
- Real device testing remains necessary; native calls are compiled and browser tests simulate the bridge. With owner consent, `tools/render_director.py` produced 21 new epilogue narration recordings (1,956 input characters) and four extra cinematic sound effects (reported character-cost headers 2,136). Actual account billing is authoritative. All recordings are bundled offline, no credential is stored. Seven endings now play three voiced beats with a separate scoring theme and selectable automatic progression.

## 0.4.0 — Station Zero (2026-12-22)

- 22 original story scenes (7 new, 21 new dialogue lines), including a seeded alternative incident, a hidden archive scene gated on two successful investigations and crew reactions. All 52 original scene voice recordings and all 21 original epilogue recordings remain intact. Newly written scene dialogue uses local German speech synthesis when installed, otherwise visible subtitles; a supplemental recorded voice pack can be added without changing the existing recordings.
- 9 scenario-specific manoeuvres in five types: prior sequence/power challenges plus two-pass sonar contact localization, three-camera timestamp inspection, and adjacent-sector routing with seeded blocked cells. No real diving or safety guidance. New tasks have a 60-second optional countdown, persisted scan/camera/path data, clear feedback, reserve penalties, and accessible D-pad controls. New selection and incident variants use a stored seed; resume never rerolls them.
- Independent Mara/Jonas/Lia loyalty values, explicit feedback, conditional voluntarily offered or refused assistance during the pre-finale conflict, and an unlockable story secret. Legacy saves are migrated with neutral individual loyalty, a fixed seed, and their previous scene/line/ending unchanged. Old story flags and task results are retained.
- Three bundled 8-second H.264 animated scene loops (corridor, organism, dock), rendered from the existing original artwork using mild camera and light movement. Camera feeds also play those loops where available. This is not live-action or generated character animation; static posters remain as fallback. Motion can be disabled. No network required.
- Validation: 24,000 reproducible simulated playthroughs, all 22 scenes / 9 scenario challenges / 5 types / 7 endings / both incidents covered; explicit invalid action, timeout, route solvability (all 8 seed rotations), and old-save tests. Browser test walks through the three station-system interfaces and full story/epilogue, plus prior D-pad, audio, mobile and LAN tests. Media verified with ffprobe. Physical Fire TV playback requires device testing.
- Existing package `de.midnox.immersion`, signing certificate and launcher retained; versionCode 7, name 0.4.0. No new external account, cloud service or API key needed at runtime.

## 0.4.1 — Fully voiced Station Zero

- All 21 additional scene dialogue lines from 0.4.0 generated with the existing cast (Elara, Darian, Talia, Elowen and Eldrin roles; original recordings reused, public Infinity voice IDs). 73 recorded scene lines + 21 recorded epilogue lines = 94 offline German recordings. The remaining 0.4.0 device-voice/subtitle path is a fallback for playback issues only.
- The user approved the additional credit use; generation reports 1,926 character-cost units in API response headers. Account billing is authoritative. All previous audio assets remain byte-for-byte identical. The direct role IDs mean that voice-list permission is not required; no API credential in source, APK or store.
- New recording manifests and all 73 scene clip durations are checked; browser playback verifies the first new scene actually requests its recording; rerun story, TV D-pad, mobile and LAN tests. Physical Fire TV playback requires device verification as before. Same package and signing certificate, versionCode 8 / 0.4.1.

## 0.5.0 — Nachtschicht
- Based on the fully voiced 0.4.1 release. Version code 9. New scenes use the device's offline German voice when available, with captions. All 94 previous recordings are retained.
- The chapter 1 blackout determines the chapter 2 memory (generator, lab or isolation). Each has two investigations with two outcomes each. After the chapter 3 incident, a matching memory comes back. Older saves past the branch continue on their original route. Replay from the start to see all three.
- Twelve Canvas sequences with per-line camera cuts. Disable motion for a still. The scenes run locally and reuse the ambient sound library.
- Run node tests/night.test.js with CHROMIUM set to the browser executable and Playwright installed. The full audio tests cover all pre-recorded 0.4.1 lines. Build using bash tools/build_android.sh with external signing credentials.

## 0.6.0 — Die vierte Person
Episode 02 is a separate solo story. The existing "Nachtschicht" campaign and its co-op mode still use their original save key. Episode 02 uses midnox.immersion.four.1 for one local autosave. Re-entering an unfinished investigation starts on the station map. Completed tasks, conversations, finds and film positions persist. A puzzle in progress can be restarted. Play the second episode via the second title-screen button.
Seven rooms, six puzzles, two difficulties, fourteen finds, three crew interviews, the optional recording "Die erste Boje" and five closing sequences. Some ending choices require the chamber puzzle, crew support and earlier decisions. Animated telemetry, timed cuts, illustrations and the original ambient loops run locally. New dialogue uses German device speech when installed. No embedded voice API, key or remote service. Existing 94 recorded lines remain in the first episode.
Use node tests/four.test.js for the new episode. Set CHROMIUM to the browser executable. To build use bash tools/build_android.sh with Android build tools 36, a JDK and your external signing credentials as above. Version code 10.

## 0.6.1 — Film sequences (staging)
Episode 2 adds three eight-second H.264 sequences rendered with tools/deep.sh. Seven additional scenes use a local particle and lighting layer in tides.js. Test playback using tests/tides.test.js in a browser with H.264 support. Episode 1 retains the original video files.
The build supports recorded dialogue for both episodes. The baseline uses 94 existing voice files and device speech for the remaining lines. tools/render061.py lists the missing recordings without consuming credits. Only run with --generate after approval. Keep the output in abyss061 to resume interrupted sessions, copy verified OGG files to assets/audio and run python3 tools/pack061.py before rebuilding. No signing material or API credentials belong in the repository.
