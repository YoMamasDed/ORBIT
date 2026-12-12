"use strict";
// Only archived measurements are used. No oscillators, artificial reverberation or synthetic noise.
const recordings = [
  [
    "sun",
    "Brillamento solare · 28 ottobre 2003",
    "Cassini · emissioni radio del Sole",
    "https://space-audio.org/typeIII.html",
  ],
  [
    "sun2",
    "Brillamento solare · 4 novembre 2003",
    "Cassini · emissioni radio del Sole",
    "https://space-audio.org/typeIII.html",
  ],
  [
    "earth",
    "Il coro della Terra",
    "Injun 3 · onde di plasma",
    "https://space-audio.org/sounds/EarthChorus/EarthChorus.html",
  ],
  [
    "mars",
    "Vento su Marte · Sol 1",
    "Perseverance · microfono SuperCam",
    "https://science.nasa.gov/resource/first-audio-recording-of-sounds-on-mars/",
  ],
  [
    "jupiter",
    "Il coro di Giove",
    "Voyager 1 · onde di plasma",
    "https://space-audio.org/sounds/JupiterChorus/JovianChorus.html",
  ],
  [
    "saturn",
    "Emissioni radio di Saturno",
    "Cassini · segnali radio convertiti in audio",
    "https://space-audio.org/cassini/SKR1/",
  ],
  [
    "front",
    "Al confine del vento solare",
    "Voyager 1 · oscillazioni del plasma nell’eliosfera",
    "https://space-audio.org/voyager/termination-shock/",
  ],
  [
    "helium",
    "Ai margini dell’eliosfera",
    "Voyager 1 · emissioni radio eliosferiche",
    "https://space-audio.org/vgr-helio.html",
  ],
];
let sound,
  master,
  analyser,
  vuFrame,
  sounding = false,
  silenceTimer,
  currentClip,
  sequence = 0;
const clips = new Map();
function readClip(n) {
  if (!clips.has(n)) {
    const name = recordings[n][0] + ".mp3";
    const path = window.orbitaAssets?.[name] || "audio/" + name;
    const promise = fetch(path)
      .then((res) => {
        if (!res.ok) throw Error("audio");
        return res.arrayBuffer();
      })
      .then((data) => sound.decodeAudioData(data))
      .then((buf) => {
        const ramp = Math.min(Math.floor(buf.sampleRate * 0.14), buf.length >> 2);
        for (let i = 0; i < buf.numberOfChannels; i++) {
          const samples = buf.getChannelData(i);
          for (let k = 0; k < ramp; k++) {
            samples[k] *= k / ramp;
            samples[buf.length - 1 - k] *= k / ramp;
          }
        }
        return buf;
      })
      .catch((e) => {
        clips.delete(n);
        throw e;
      });
    clips.set(n, promise);
  }
  return clips.get(n);
}
function fadeClip() {
  if (!currentClip) return;
  const { src, level } = currentClip,
    t = sound.currentTime;
  level.gain.cancelScheduledValues(t);
  level.gain.setTargetAtTime(0, t, 0.11);
  src.stop(t + 0.6);
  currentClip = null;
}
async function scoreChange(restart = false) {
  const n = index,
    entry = recordings[n],
    id = ++sequence;
  $("#music-title").textContent = entry[1];
  $("#mission").textContent = entry[2];
  $("#source").href = entry[3];
  $("#sound-caption").textContent = entry[1];
  if (!sounding || (!restart && currentClip?.n === n)) return;
  fadeClip();
  try {
    const audio = await readClip(n);
    if (!sounding || id !== sequence) return;
    const src = sound.createBufferSource(),
      level = sound.createGain();
    src.buffer = audio;
    src.loop = true;
    level.gain.value = 0;
    src.connect(level).connect(master);
    src.start();
    level.gain.setTargetAtTime(1, sound.currentTime, 0.13);
    currentClip = { src, level, n };
  } catch {
    if (id === sequence) {
      setAudio(false);
      $("#mission").textContent = "Audio non disponibile. Riprova.";
    }
  }
}
function setAudio(on) {
  if (!sound) {
    sound = new (window.AudioContext || window.webkitAudioContext)();
    master = sound.createGain();
    master.gain.value = 0;
    analyser = sound.createAnalyser();
    analyser.fftSize = 1024;
    master.connect(analyser).connect(sound.destination);
  }
  clearTimeout(silenceTimer);
  sounding = on;
  master.gain.setTargetAtTime(on ? Number($("#music").value) / 100 : 0, sound.currentTime, 0.034);
  if (on) {
    sound.resume().catch(() => setAudio(false));
    scoreChange();
  } else {
    sequence++;
    fadeClip();
    silenceTimer = setTimeout(() => sound.suspend(), 530);
  }
  $("#audio-status").textContent = on ? "on" : "off";
  $("#audio").setAttribute("aria-pressed", String(on));
  $("#audio").title = on ? "Disattiva l’audio" : "Attiva l’audio";
  $("#sound-caption").hidden = !on;
  updateVU();
}
function updateVU() {
  cancelAnimationFrame(vuFrame);
  if ($("#mixer").hidden) return;
  const bars = $$(".visualizer i");
  if (!sounding || motion.matches) {
    bars.forEach((p) => (p.style.transform = "scaleY(.08)"));
    return;
  }
  const values = new Uint8Array(analyser.frequencyBinCount);
  let last = -100;
  const tick = (t) => {
    if (t - last > 53) {
      last = t;
      analyser.getByteFrequencyData(values);
      bars.forEach((p, i) => {
        const k = Math.round(1.128 ** i);
        p.style.transform = "scaleY(" + (0.06 + 0.93 * (values[k] / 255) ** 1.55) + ")";
      });
    }
    vuFrame = requestAnimationFrame(tick);
  };
  vuFrame = requestAnimationFrame(tick);
}
function mixer(show) {
  $("#mixer").hidden = !show;
  $("#mixer-button").setAttribute("aria-expanded", String(show));
  updateVU();
}
function initScore() {
  if (!window.AudioContext && !window.webkitAudioContext) {
    $(".audio-tools").hidden = true;
    return;
  }
  $("#audio").onclick = () => setAudio(!sounding);
  for (let i = 0; i < 46; i++) $(".visualizer").append(el("i", ""));
  $("#mixer-button").onclick = () => {
    toggleMenu(false);
    mixer($("#mixer").hidden);
  };
  $("#mix-close").onclick = () => {
    mixer(false);
    $("#mixer-button").focus();
  };
  window.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".audio-tools") && !$("#mixer").hidden) mixer(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest(".audio-tools") && !$("#mixer").hidden) mixer(false);
  });
  $("#preview-sound").onclick = () => {
    if (!sounding) setAudio(true);
    else scoreChange(true);
  };
  const slider = $("#music");
  slider.oninput = () => {
    $("#volume-output").value = slider.value + "%";
    slider.style.setProperty("--level", slider.value + "%");
    if (!sounding) setAudio(true);
    master.gain.setTargetAtTime(+slider.value / 100, sound.currentTime, 0.035);
  };
}
