"use strict";
const insights = [
  "Tra due albe passano 176 giorni terrestri.",
  "Qui il Sole sorge a ovest e tramonta a est.",
  "Gli oceani coprono il 71% della superficie.",
  "Il monte Olimpo supera i 20 chilometri di altezza.",
  "La Grande Macchia Rossa è una tempesta larga quanto la Terra.",
  "Ogni frammento di ghiaccio segue una propria orbita.",
  "Ai poli una notte può durare 42 anni terrestri.",
  "I venti più veloci superano i 2.000 chilometri orari.",
];
const tour = { on: false, paused: false, elapsed: 0, duration: 11600, order: [], part: 0 };
let clock = 0,
  visualFrame = 0,
  lastSky = 0,
  skyW = 0,
  skyH = 0,
  skyCanvas,
  skyBrush,
  trackTime = 0;
let warpStars = [],
  skyPoints = [],
  meteors = [],
  shootAt = 2300,
  arrival = -3000,
  flyDir = 1,
  sceneTime = 0;
function fitGlobe() {
  const view = $("#explore");
  if (tour.on || mobile.matches || index !== 5 || current !== "explore") {
    view.style.removeProperty("--radius");
  } else {
    const goal = stage.offsetLeft - $("#tour").getBoundingClientRect().right;
    const px = Math.max(innerWidth * 0.155, (goal - Math.max(27, innerWidth * 0.033)) / 2.25);
    view.style.setProperty("--radius", "min(" + px + "px,19.45vw,30.2dvh)");
  }
  sceneRadius = grab.offsetWidth / 2.2;
}
let satellites = [],
  sceneRadius = 0,
  flyX = 0,
  flyY = 0;
const TAU = Math.PI * 2;
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * limit(x, 0, 1));
function sizeSky() {
  skyW = innerWidth;
  skyH = innerHeight;
  const factor = Math.min(devicePixelRatio, 1.3, 1880 / skyW);
  skyCanvas.width = Math.round(skyW * factor);
  skyCanvas.height = Math.round(skyH * factor);
  skyBrush.setTransform(factor, 0, 0, factor, 0, 0);
  skyPoints = Array.from({ length: Math.min(690, Math.max(235, Math.floor((skyW * skyH) / 2000))) }, () => {
    const a = TAU * Math.random(),
      r = 0.035 + Math.sqrt(Math.random()) * 0.95;
    return [r * Math.cos(a), r * Math.sin(a), 0.16 + Math.random(), 0.28 + Math.random() * 0.65];
  });
  warpStars = Array.from({ length: Math.min(690, Math.round(skyW * 0.45)) }, () => {
    const angle = Math.random() * TAU;
    return { x: Math.cos(angle), y: Math.sin(angle), depth: Math.random(), glow: Math.random() };
  });
  sceneRadius = grab.offsetWidth / 2.2;
}
function streaks(c, dt) {
  c.clearRect(0, 0, skyW, skyH);
  if (motion.matches) return;
  const t = (clock - arrival) / 1200;
  const burst = t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 2 : 0;
  const drift = tour.on ? 1.8 : 1;
  const rate = drift * 0.000018 + burst * 0.0011;
  const w = Math.max(skyW, skyH),
    cx = skyW * (mobile.matches ? 0.5 : tour.on ? 0.616 : 0.685),
    cy = skyH * (mobile.matches ? 0.29 : 0.44);
  for (const p of skyPoints) {
    p[2] -= dt * rate;
    if (p[2] < 0.16) p[2] += 1.0;
    const z = p[2],
      d = 1 / z,
      dx = p[0] * w * d,
      dy = p[1] * w * d;
    const x = cx + dx + flyX * 6 * d,
      y = cy + dy + flyY * 5 * d;
    if (x < -20 || y < -20 || x > skyW + 20 || y > skyH + 20) continue;
    const b = p[3] * Math.min(1, 0.34 * d);
    c.globalAlpha = limit((1.16 - z) * 0.88 + 0.12 + burst * 0.32, 0, 1);
    c.fillStyle = p[3] > 0.68 ? "#ffebd4" : "#cfeaff";
    if (burst > 0.012) {
      c.strokeStyle = c.fillStyle;
      c.lineWidth = 0.42 + b * 0.97;
      const len = Math.min(0.46, burst * 0.127 * d);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - dx * len, y - dy * len);
      c.stroke();
    } else {
      c.beginPath();
      c.arc(x, y, 0.27 + b, 0, TAU);
      c.fill();
    }
  }
  if (burst > 0.01) {
    const expand = ease(t);
    const tint = planets[index].color;
    for (const star of warpStars) {
      const frac = (star.depth + expand * 0.68) % 1;
      const travel = frac * frac;
      const r = w * (0.04 + travel * 0.95);
      const tail = Math.min(0.36, travel * 0.46) * burst;
      const x = r * star.x,
        y = r * star.y;
      const sx = cx + x,
        sy = cy + y;
      if (sx < -0.25 * w || sx > skyW + 0.25 * w || sy < -0.25 * w || sy > skyH + 0.25 * w) continue;
      c.globalAlpha = burst * (0.18 + star.glow * 0.58) * Math.min(1, (1 - frac) * 7);
      c.strokeStyle = star.glow > 0.8 ? tint : star.glow > 0.45 ? "#dceaff" : "#8fa6cc";
      c.lineWidth = 0.52 + star.glow * travel;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx - x * tail, sy - y * tail);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  if (clock > shootAt && t > 1) {
    const dir = Math.random() > 0.24 ? -1 : 1;
    meteors.push({
      born: clock,
      x: skyW * (0.18 + Math.random() * 0.64),
      y: skyH * (0.07 + Math.random() * 0.35),
      dir,
    });
    shootAt = clock + 4300 + Math.random() * (tour.on ? 2400 : 6500);
  }
  meteors = meteors.filter((m) => {
    const f = (clock - m.born) / 1150;
    if (f >= 1) return false;
    const len = Math.min(560, skyW * 0.64);
    const dx = m.dir * len,
      dy = len * 0.42;
    const x = m.x + (f - 0.4) * dx,
      y = m.y + f * dy;
    const grad = c.createLinearGradient(x, y, x - dx * 0.29, y - dy * 0.29);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(0.15, "#c7e9ffe8");
    grad.addColorStop(1, "#b4d7ff00");
    c.save();
    c.globalAlpha = Math.sin(f * Math.PI) ** 2 * 0.83;
    c.shadowBlur = 8;
    c.shadowColor = "#69b9ff";
    c.strokeStyle = grad;
    c.lineWidth = 1.18;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - dx * 0.29, y - dy * 0.29);
    c.stroke();
    c.fillStyle = "#feffff";
    c.beginPath();
    c.arc(x, y, 1.45, 0, TAU);
    c.fill();
    c.restore();
    return true;
  });
}

// Illustrative satellite orbits. A spherical UV projection and a directional
// light are used for each moon. Depth determines occultation by the planet.
const companions = [
  [],
  [],
  [[1.54, 0.166, 3.2, 0.27, "moon"]],
  [[1.5, 0.061, 5.75, -0.24, "rock"]],
  [
    [1.52, 0.083, 3.41, 0.2, "ice"],
    [1.36, 0.063, 0.76, 0.26, "sand"],
  ],
  [
    [1.51, 0.092, 3.18, 0.34, "gold"],
    [1.32, 0.055, 0.24, 0.35, "ice"],
  ],
  [[1.55, 0.069, 2.4, 0.15, "ice"]],
  [[1.44, 0.084, 3.36, 0.46, "ice"]],
];
function setMoons() {
  $("#moons").replaceChildren();
  satellites = companions[index].map(([distance, size, phase, tilt, tint]) => {
    const node = el("img", "moon");
    node.alt = "";
    node.src = media("moon-" + tint + ".webp");
    node.draggable = false;
    $("#moons").append(node);
    return { node, distance, size, phase, tilt, tint, baseSize: 0 };
  });
  fitGlobe();
  sceneTime = 0;
  updateMoons();
}
function updateMoons() {
  for (const [j, p] of satellites.entries()) {
    const angle = p.phase + sceneTime * (j ? 0.000066 : 0.000047);
    const d = p.distance * sceneRadius,
      dx = Math.cos(angle) * d,
      dy = Math.sin(angle) * d * 0.43;
    const x = dx * Math.cos(p.tilt) - dy * Math.sin(p.tilt),
      y = dx * Math.sin(p.tilt) + dy * Math.cos(p.tilt);
    const z = Math.sin(angle);
    const size = p.size * 2 * sceneRadius * (1 + z * 0.16);
    const style = p.node.style;
    if (p.baseSize !== sceneRadius) {
      p.baseSize = sceneRadius;
      style.width = style.height = p.size * 2 * sceneRadius + "px";
    }
    style.transform =
      "translate3d(" +
      (x + flyX * (16 + z * 9)) +
      "px," +
      (y + flyY * (15 + z * 9)) +
      "px,0) scale(" +
      (1 + z * 0.16) +
      ")";
    style.zIndex = z < 0 ? 0 : 2;
  }
}
function drawScene(stamp) {
  visualFrame = 0;
  if (document.hidden || tour.paused) return;
  const dt = lastSky ? Math.min(stamp - lastSky, 160) : 16;
  const gap = tour.on ? (motion.matches ? 75 : 15) : clock - arrival < 1300 ? 16 : soft ? 55 : 33;
  if (dt >= gap || !lastSky) {
    lastSky = stamp;
    if (!dialog.open && !about.open && !document.body.classList.contains("menu")) {
      clock += dt;
      if (tour.on) {
        tour.elapsed += dt;
        if (tour.elapsed >= tour.duration) {
          if (tour.part === 7) {
            endTour();
            return;
          }
          const extra = tour.elapsed - tour.duration;
          selectLeg(tour.part + 1, false);
          tour.elapsed = extra;
        }
        renderVoyage(dt);
      } else if (!motion.matches) {
        flyX += (parX - flyX) * 0.12;
        flyY += (parY - flyY) * 0.12;
        streaks(skyBrush, dt);
        if (current === "explore") {
          sceneTime += dt;
          updateMoons();
        }
      }
    }
  }
  if ((!motion.matches || tour.on) && !tour.paused) startScene();
}
function startScene() {
  if (!visualFrame) visualFrame = requestAnimationFrame(drawScene);
}
function burst(dir = 1) {
  if (motion.matches) return;
  arrival = clock;
  flyDir = dir;
  const glow = $("#sunrise");
  glow.getAnimations().forEach((a) => a.cancel());
  glow.animate(
    [
      { opacity: 0.06, scale: 0.4 },
      { opacity: 1, scale: 1.75, offset: 0.36 },
      { opacity: 0.57, scale: 1 },
    ],
    { duration: 1480, easing: "ease-out" },
  );
  $("#nebula").animate([{ opacity: 0.5 }, { opacity: 0.95, offset: 0.4 }, { opacity: 0.5 }], {
    duration: 1330,
  });
}
function assembleTitle() {
  if (motion.matches) return;
  const h = $("#name");
  h.replaceChildren();
  const word = planets[index].name;
  h.setAttribute("aria-label", word);
  Array.from(word).forEach((ch, j) => {
    const col = el("span", "letter");
    col.textContent = ch;
    col.setAttribute("aria-hidden", "true");
    h.append(col);
    col.animate(
      [
        { opacity: 0.22, transform: "translateY(.32em) rotateX(-63deg)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 630, delay: 36 * j, easing: "cubic-bezier(.16,.76,.25,1)", fill: "backwards" },
    );
  });
}
function cascade(nodes, stagger = 55) {
  if (motion.matches) return;
  nodes.forEach((element, i) => {
    element.animate(
      [
        { opacity: 0, translate: "0 15px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 510, delay: 35 + stagger * i, easing: "cubic-bezier(.15,.64,.17,1)", fill: "backwards" },
    );
  });
}
function tourCopy() {
  $("#chapter").textContent = "0" + (tour.part + 1) + " / 08";
  $("#tour-type").textContent = planets[index].type;
  $("#destination").textContent = planets[index].name;
  $("#insight").textContent = insights[index];
  $$("#chapters button").forEach((btn, i) => {
    btn.firstChild.style.transform = "scaleX(" + (i < tour.part ? 1 : 0) + ")";
    if (i === tour.part) btn.setAttribute("aria-current", "step");
    else btn.removeAttribute("aria-current");
  });
  cascade($$(".cinema-copy > *"), 90);
}
function tourSeek(part) {
  if (tour.on) selectLeg((part + 8) % 8, true);
}
function pauseTour(pause) {
  tour.paused = pause;
  const btn = $("#tour-toggle");
  setIcon(btn, pause ? "play" : "pause");
  btn.setAttribute("aria-label", pause ? "Riprendi" : "Pausa");
  btn.title = btn.getAttribute("aria-label");
  if (!pause) {
    lastSky = 0;
    startScene();
    repaint();
  }
}
function startTour() {
  enterVoyage();
}
function endTour() {
  leaveVoyage();
}
function sendPulse(x, y) {
  if (motion.matches) return;
  const pulse = el("div", "ripple");
  pulse.style.left = x + "px";
  pulse.style.top = y + "px";
  pulse.setAttribute("aria-hidden", "true");
  $("#explore").append(pulse);
  pulse.animate(
    [
      { scale: 0.06, opacity: 0.8 },
      { scale: 1, opacity: 0 },
    ],
    { duration: 860, easing: "cubic-bezier(.15,.55,.3,1)", fill: "forwards" },
  ).onfinish = () => pulse.remove();
  for (let i = 0; i < 14; i++) {
    const spark = el("span", "spark");
    const angle = (i * TAU) / 14 + (Math.random() - 0.5) * 0.24;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const spread = 35 + Math.random() * 65;
    spark.style.left = x + "px";
    spark.style.top = y + "px";
    $("#explore").append(spark);
    spark.animate(
      [
        { opacity: 0.95, translate: "0px 0px", scale: 0.35 },
        { opacity: 0.8, scale: 1, offset: 0.21 },
        { opacity: 0, translate: dx * spread + "px " + dy * spread + "px", scale: 0.25 },
      ],
      { duration: 430 + Math.random() * 440, easing: "ease-out", fill: "forwards" },
    ).onfinish = () => spark.remove();
  }
}
function initFlight() {
  document.fonts.ready.then(() => {
    fitGlobe();
    repaint();
  });
  skyCanvas = $("#dust");
  skyBrush = skyCanvas.getContext("2d");
  sizeSky();

  startScene();
  $("#tour").onclick = startTour;
  $("#leave-tour").onclick = endTour;
  $("#tour-toggle").onclick = () => {
    pauseTour(!tour.paused);
  };
  $("#tour-prev").onclick = () => tourSeek(tour.part - 1);
  $("#tour-next").onclick = () => tourSeek(tour.part + 1);
  window.addEventListener("resize", () => {
    sizeSky();
    fitGlobe();
    if (tour.on) renderVoyage(16);
    else updateMoons();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      lastSky = 0;
      startScene();
    }
  });
  motion.addEventListener("change", () => {
    if (motion.matches) {
      skyBrush.clearRect(0, 0, skyW, skyH);
      stage.style.transform = "";
    }
    startScene();
  });
  $(".wordmark").addEventListener("click", endTour);
}
