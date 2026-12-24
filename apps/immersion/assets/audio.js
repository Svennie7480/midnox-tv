"use strict";
const Pack = window.AbyssAudioPack || { voices: {}, generatedEffects: [] },
  Director = window.AbyssDirectorPack || { endingVoices: {}, generatedEffects: [] };
let voiceToken = 0,
  autoTimer = 0,
  audioUnlocked = false,
  webVoice = null,
  ctx = null,
  music = new Audio(),
  ambience = new Audio(),
  cue = null,
  recording = null,
  playingKey = "",
  ambienceKey = "";
music.loop = true;
music.preload = "none";
ambience.loop = true;
ambience.preload = "none";
const channels = {
  music: { el: music },
  ambience: { el: ambience },
  cue: { el: new Audio() },
  action: { el: new Audio() },
};
let speakingNow = false,
  lastCueAt = 0,
  sceneMoment = 0,
  audioPaused = false,
  nativeErrors = {},
  epilogueTimer = 0,
  epilogueVoiceKey = "";
function gainFor(ch) {
  const level = Number(settings.musicLevel) || 0.72;
  return ch === "music"
    ? speakingNow
      ? level * 0.78
      : level
    : ch === "ambience"
      ? speakingNow
        ? 0.3
        : 0.46
      : ch === "cue"
        ? 0.86
        : 0.72;
}
function channelStop(ch) {
  const c = channels[ch];
  c.file = "";
  c.el.pause();
  try {
    if (bridge && bridge.audioStop) bridge.audioStop(ch);
  } catch (_ignored) {}
}
function channelGain(ch) {
  const c = channels[ch],
    g = gainFor(ch);
  c.el.volume = g;
  try {
    if (bridge && bridge.audioVolume) bridge.audioVolume(ch, g);
  } catch (_ignored) {}
}
function webTrack(ch, file, loop) {
  const c = channels[ch];
  if (c.el.getAttribute("src") !== "audio/" + file) c.el.src = "audio/" + file;
  c.el.loop = loop;
  c.el.volume = gainFor(ch);
  if (!loop) {
    try {
      c.el.currentTime = 0;
    } catch (_ignored) {}
  }
  let started = c.el.play();
  if (started && started.catch)
    started.catch(() => {
      if (c.file === file && !audioPaused) {
        c.failed = true;
      }
    });
}
function track(ch, file, loop) {
  const c = channels[ch];
  if (!file) return channelStop(ch);
  if (loop && c.file === file) {
    channelGain(ch);
    return;
  }
  c.file = file;
  c.loop = loop;
  c.failed = false;
  try {
    if (!nativeErrors[ch] && bridge && bridge.audioSet && bridge.audioSet(ch, file, loop, gainFor(ch))) {
      c.el.pause();
      return;
    }
  } catch (_ignored) {}
  webTrack(ch, file, loop);
}
window.ImmersionAudioError = (ch, file) => {
  const c = channels[ch];
  if (!c || !c.file || c.file !== file || audioPaused) return;
  nativeErrors[ch] = true;
  webTrack(ch, file, c.loop);
};
function unlock() {
  audioUnlocked = true;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume().catch(() => {});
  } catch (_ignored) {}
  syncMusic();
}
function mix(speaking = false) {
  speakingNow = speaking;
  channelGain("music");
  channelGain("ambience");
}
function stopCue() {
  channelStop("cue");
  channelStop("action");
}
function stopAllAudio() {
  Object.keys(channels).forEach(channelStop);
  clearTimeout(epilogueTimer);
}
function scoreKey() {
  if (screen === "home") return "title";
  if (screen === "horror") return state.horror.finalChoice ? "escape" : "crisis";
  if (screen === "station" && state && state.station)
    return state.station.event || state.station.threat >= 64 ? "crisis" : "mystery";
  if (state && state.ended)
    return state.ending && ["lost", "reserve", "fragile"].includes(state.ending.key) ? "dread" : "resolve";
  if (!state) return "title";
  if (["escape", "emergency", "hold"].includes(state.scene)) return "escape";
  if (A.current(state).tone === "alert" || state.energy < 35) return "crisis";
  return state.scene === "intro" ? "title" : "mystery";
}
function syncMusic() {
  const active = audioUnlocked && !document.hidden && !audioPaused;
  if (active && settings.music) track("music", "score_" + scoreKey() + ".mp3", true);
  else channelStop("music");
  if (active && settings.effects && state && screen !== "home")
    track("ambience", "amb_" + (state.ended ? "surface" : screen === "horror" ? "organism" : screen === "station" ?
      S.ROOMS[state.station.location].img : A.current(state).img) + ".ogg", true);
  else channelStop("ambience");
  if (!settings.effects || !active) stopCue();
}
const sceneCues = {
  hydrophone: "signal",
  surveillance: "radio",
  pressure: "door",
  medbay: "contact",
  archive: "warning",
  blackbox: "contact",
  conflict: "dock",
  intro: "signal",
  signal: "signal",
  blackout: "blackout",
  generator: "warning",
  labor: "contact",
  isolate: "door",
  corridor: "door",
  window: "contact",
  message: "radio",
  choice: "dock",
  scan: "contact",
  stay: "warning",
  hold: "radio",
  escape: "ascent",
  emergency: "warning",
};
function playCue(name) {
  if (!settings.effects || !audioUnlocked || audioPaused || document.hidden || !/^[a-z_]+$/.test(name || ""))
    return;
  lastCueAt = Date.now();
  track("cue", "sfx_" + name + ".ogg", false);
}
function actionFx(name) {
  if (!settings.effects || !audioUnlocked || audioPaused || document.hidden) return;
  let id = "fx_" + name;
  let ext = ["creature", "glass"].includes(name) || Director.generatedEffects.includes(id) ? ".ogg" : ".mp3";
  track("action", id + ext, false);
}
function effect() {
  if (state) {
    sceneMoment = 0;
    playCue(sceneCues[state.scene]);
    if (["blackout", "blackbox"].includes(state.scene) && Director.generatedEffects.includes("fx_disconnect"))
      actionFx("disconnect");
    else if (state.scene === "corridor" && Director.generatedEffects.includes("fx_groan")) actionFx("groan");
    else if (["window", "medbay"].includes(state.scene) && Director.generatedEffects.includes("fx_presence"))
      actionFx("presence");
    else if (
      ["escape", "emergency", "pressure"].includes(state.scene) &&
      Director.generatedEffects.includes("fx_rushing")
    )
      actionFx("rushing");
    else if (A.current(state).tone === "alert") actionFx("impact");
  }
}
function atmosphere() {
  if (
    !state ||
    state.ended ||
    screen !== "mission" ||
    !modal.hidden ||
    audioPaused ||
    document.hidden ||
    !settings.effects ||
    !audioUnlocked ||
    Date.now() - lastCueAt < 11000
  )
    return;
  let alert = A.current(state).tone === "alert";
  let cycle = alert ? ["warning", "door", "radio"] : ["signal", "contact", "radio"];
  playCue(cycle[sceneMoment++ % cycle.length]);
  if (alert) actionFx("pulse");
}
function radioNoise() {
  if (settings.effects && audioUnlocked) actionFx("tick");
}
function clipName() {
  const name = state && !state.ended ? Pack.voices && Pack.voices[state.scene + "_" + state.line] : null;
  return typeof name === "string" && /^voice_[a-z_]+_[0-9]+\.ogg$/.test(name) ? name : null;
}
function stopVoice() {
  clearTimeout(autoTimer);
  clearTimeout(epilogueTimer);
  epilogueVoiceKey = "";
  voiceToken++;
  if (recording) {
    recording.onended = null;
    recording.onerror = null;
    recording.pause();
    recording = null;
  }
  try {
    bridge && bridge.stopVoice && bridge.stopVoice();
  } catch (_ignored) {}
  try {
    speechSynthesis.cancel();
  } catch (_ignored) {}
  mix(false);
}
function voiceAvailable() {
  if (clipName()) return true;
  try {
    if (bridge && bridge.voiceReady && bridge.voiceReady()) return true;
    return !!(
      window.speechSynthesis &&
      window.speechSynthesis.getVoices &&
      window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("de") && v.localService)
    );
  } catch (_ignored) {
    return false;
  }
}
function voiceStatus() {
  return clipName()
    ? "Vorproduzierte Dialogaufnahme"
    : voiceAvailable()
      ? "Deutschsprachige Geräte-Stimme verfügbar"
      : "Untertitelmodus · keine deutsche Offline-Stimme";
}
function speak() {
  stopVoice();
  if (!state || state.ended || screen !== "mission" || document.hidden || !modal.hidden) return;
  if (["escape", "hold", "emergency"].includes(state.scene) && A.pending(state)) return;
  let line = A.current(state).lines[state.line],
    token = voiceToken,
    finished = false;
  if (line.speaker === "control" || line.speaker === "echo") radioNoise();
  const finish = () => {
    if (token !== voiceToken || finished) return;
    finished = true;
    clearTimeout(autoTimer);
    mix(false);
    if (settings.auto && !A.pending(state) && state.line < A.current(state).lines.length - 1)
      autoTimer = setTimeout(nextLine, 1500);
  };
  const readDelay = () => {
    if (settings.auto && !A.pending(state) && state.line < A.current(state).lines.length - 1)
      autoTimer = setTimeout(nextLine, Math.max(3200, line.text.length * 60));
  };
  const fallback = () => {
    if (token !== voiceToken || finished) return;
    clearTimeout(autoTimer);
    let spoken = false;
    if (settings.voice && audioUnlocked) {
      try {
        spoken = !!(bridge && bridge.say && bridge.say(token, line.speaker, line.text));
      } catch (_ignored) {}
      if (!spoken)
        try {
          webVoice = speechSynthesis
            .getVoices()
            .find((v) => v.lang.toLowerCase().startsWith("de") && v.localService);
          if (webVoice) {
            let u = new SpeechSynthesisUtterance(line.text);
            u.voice = webVoice;
            u.lang = "de-DE";
            u.rate = 0.94;
            u.pitch = line.speaker === "jonas" ? 0.85 : line.speaker === "echo" ? 1.05 : 1.12;
            u.onend = finish;
            u.onerror = finish;
            speechSynthesis.speak(u);
            spoken = true;
          }
        } catch (_ignored) {}
    }
    if (spoken) {
      mix(true);
      autoTimer = setTimeout(finish, Math.max(12000, line.text.length * 170));
    } else {
      mix(false);
      readDelay();
    }
  };
  if (settings.voice && audioUnlocked && clipName()) {
    let a = new Audio("audio/" + clipName()),
      failed = false;
    recording = a;
    a.volume = 0.94;
    mix(true);
    let retry = () => {
      if (failed || token !== voiceToken || finished) return;
      failed = true;
      a.pause();
      if (recording === a) recording = null;
      fallback();
    };
    a.onended = finish;
    a.onerror = retry;
    autoTimer = setTimeout(retry, 90000);
    a.play().catch(retry);
    return;
  }
  fallback();
}
window.ImmersionVoiceDone = (token) => {
  if (Number(token) !== voiceToken) return;
  clearTimeout(autoTimer);
  mix(false);
  if (
    settings.auto &&
    state &&
    screen === "mission" &&
    modal.hidden &&
    state.line < A.current(state).lines.length - 1
  )
    autoTimer = setTimeout(nextLine, 1200);
};
function endingVoice(e, page, beat) {
  let key = e.key + "_" + page,
    file = Director.endingVoices[key];
  if (epilogueVoiceKey === key || audioPaused || document.hidden || !modal.hidden) return;
  stopVoice();
  epilogueVoiceKey = key;
  let token = voiceToken,
    finished = false;
  function advanceLater(delay) {
    if (!settings.cinemaAuto) return;
    clearTimeout(epilogueTimer);
    epilogueTimer = setTimeout(() => {
      if (
        screen === "end" &&
        modal.hidden &&
        !document.hidden &&
        !audioPaused &&
        Number(state.endingPage || 0) === page
      ) {
        state.endingPage = page + 1;
        store();
        render(false);
        actionFx("reveal");
        focusFirst();
      }
    }, delay);
  }
  function done() {
    if (token !== voiceToken || finished) return;
    finished = true;
    mix(false);
    advanceLater(1600);
  }
  function fallback() {
    if (token !== voiceToken || finished) return;
    finished = true;
    mix(false);
    advanceLater(Math.max(8000, beat.line.length * 72));
  }
  if (
    settings.voice &&
    audioUnlocked &&
    typeof file === "string" &&
    /^voice_epilogue_[a-z]+_[0-9]+\.ogg$/.test(file)
  ) {
    let a = new Audio("audio/" + file);
    recording = a;
    a.volume = 0.94;
    mix(true);
    a.onended = done;
    a.onerror = fallback;
    let promise = a.play();
    if (promise && promise.catch) promise.catch(fallback);
    epilogueTimer = setTimeout(fallback, 30000);
  } else fallback();
}
