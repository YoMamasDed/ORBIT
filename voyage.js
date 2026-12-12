"use strict";
// Camera space is right-handed. Distances are compressed for a flyby.
// Each leg uses the same exit and entry velocity at its shared boundary.
const routeRadii = [0.78, 0.98, 1, 0.85, 1.66, 1.41, 1.16, 1.12];
const routeY = [-0.12, 0.36, 0.04, -0.24, 0.17, 0.22, -0.13, 0.05];
const routeX = [1.29, 1.45, 1.23, 1.36, 1.31, 1.87, 1.43, 1.24];
const legLength = 44,
  orbitStart = 40;
// Transverse coordinates of the flight path at each encounter.
// Smooth interpolation keeps the position and tangent continuous between legs.
const waypoints = [
  [0, 0],
  [-5, 4],
  [1, 1],
  [-3, -4],
  [2, 2],
  [-5, -2],
  [1, 3],
  [-4, -3],
];
function course(travel, axis) {
  const u = limit((travel - orbitStart) / legLength, 0, 7);
  const a = Math.floor(u),
    b = Math.min(7, a + 1);
  return waypoints[a][axis] + (waypoints[b][axis] - waypoints[a][axis]) * ease(u - a);
}
const atlasReady = new Set(),
  pending = new Map(),
  plates = new Map();
let journeyEngine,
  photoMode = false,
  lastTravel = 0,
  flightScale = 1,
  avgFrame = 16,
  checkpoint = 0,
  scenery = [],
  lastInfo = "";
function legDepth(part, f) {
  const r = routeRadii[part];
  const stops = [
    [0, 40, -110],
    [0.22, 8 * r, -29 * r],
    [0.46, 4.65 * r, -7 * r],
    [0.7, 3.1 * r, -8 * r],
    [0.85, 1.65 * r, -14 * r],
    [1, -4, -110],
  ];
  let k = 0;
  while (k < 4 && f > stops[k + 1][0]) k++;
  const [a, p, m] = stops[k],
    [b, q, n] = stops[k + 1],
    h = b - a,
    t = (f - a) / h;
  return p + (q - p) * t * t * (3 - 2 * t) + h * t * (1 - t) * ((1 - t) * m - t * n);
}
function getPlate(id) {
  if (plates.has(id)) return plates.get(id);
  const img = new Image();
  img.src = media(
    id < 8 ? "view" + id + ".webp" : "moon-" + ["moon", "gold", "rock", "sand", "ice"][id - 8] + ".webp",
  );
  img.onload = () => {
    if (tour.on && tour.paused) renderVoyage(16);
  };
  plates.set(id, img);
  return img;
}
function prepareRegion(first) {
  const engine = renderer;
  if (engine !== journeyEngine) {
    pending.clear();
    atlasReady.clear();
    journeyEngine = engine;
  }
  if (!engine?.fly) photoMode = true;
  if (photoMode) {
    for (const n of [first, first + 1])
      for (const entry of companions[n] || [])
        getPlate({ moon: 8, gold: 9, rock: 10, sand: 11, ice: 12 }[entry[4]]);
  }
  const ids = [first, first + 1, first + 2, 8];
  for (const n of ids) {
    if (n > 8) continue;
    if (n < 8 && (photoMode || n === first)) getPlate(n);
    if (photoMode || pending.has(n)) continue;
    pending.set(
      n,
      engine
        .prepare(n)
        .then(() => {
          if (engine === journeyEngine) {
            atlasReady.add(n);
            if (tour.on && tour.paused) renderVoyage(16);
          }
        })
        .catch(() => {
          if (engine === journeyEngine) photoMode = true;
        }),
    );
  }
}
function makeSpace() {
  let seed = 81295;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (scenery.length) return;
  // Distant dust, plus a denser belt of rocky fragments between Mars and Jupiter.
  for (let i = 0; i < 3200; i++) {
    const belt = i >= 2200;
    const theta = TAU * next(),
      d = (belt ? 1.7 : 1.1) + (belt ? 18 : 22) * Math.sqrt(next());
    const rock = {
      x: d * Math.cos(theta),
      y: d * Math.sin(theta) * (belt ? 0.24 : 1),
      z: belt ? 179 + next() * 24 : next() * 384,
      s: belt ? 0.026 + next() ** 4 * 0.21 : 0.005 + next() * 0.016,
      belt,
    };
    if (belt) {
      rock.y += rock.x * 0.22;
      rock.form = Array.from({ length: 8 }, (_, j) => {
        const a = (TAU * j) / 8,
          k = 0.65 + next() * 0.42;
        return [Math.cos(a) * k, Math.sin(a) * k];
      });
    }
    rock.x += course(rock.z, 0);
    rock.y += course(rock.z, 1);
    scenery.push(rock);
  }
  scenery.sort((a, b) => b.z - a.z);
}
function paintSpace(view, travel, camX, camY, speed) {
  const c = skyBrush;
  c.clearRect(0, 0, skyW, skyH);
  c.save();
  const baseY = skyH - view.cy;
  const near = travel + 53;
  // Skip the distant sectors of the sorted particle field.
  let lo = 0,
    hi = scenery.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (scenery[mid].z > near) lo = mid + 1;
    else hi = mid;
  }
  if (travel < 19) {
    const glow = c.createRadialGradient(-skyW * 0.05, baseY, 0, -skyW * 0.05, baseY, skyW * 0.62);
    glow.addColorStop(0, "#ffe7ac");
    glow.addColorStop(0.21, "#fdab533d");
    glow.addColorStop(1, "#e17d2300");
    c.globalAlpha = 1 - ease(travel / 19);
    c.fillStyle = glow;
    c.fillRect(0, 0, skyW, skyH);
  }
  for (let i = lo; i < scenery.length; i++) {
    const s = scenery[i],
      z = s.z - travel;
    if (z < 0.22) break;
    const x = ((s.x - camX) * view.f) / z,
      y = (-(s.y - camY) * view.f) / z;
    const sx = view.cx + x,
      sy = baseY + y,
      r = (s.s * view.f) / z;
    if (sx < -r || sy < -r || sx > skyW + r || sy > skyH + r) continue;
    const alpha = limit((53 - z) / 24, 0, 1);
    if (s.belt) {
      c.globalAlpha = alpha;
      c.beginPath();
      for (const [a, b] of s.form) c.lineTo(sx + a * r, sy + b * r);
      c.closePath();
      const grad = c.createLinearGradient(sx - r * 0.7, sy - r * 0.7, sx + r * 0.5, sy + r * 0.5);
      grad.addColorStop(0, "#d7c6a9");
      grad.addColorStop(0.42, "#625952");
      grad.addColorStop(0.68, "#292632");
      grad.addColorStop(1, "#070910");
      c.fillStyle = grad;
      c.fill();
    } else {
      const k = Math.min(0.33, (speed * 0.08) / z);
      c.globalAlpha = alpha * (0.63 + 0.021 * speed);
      c.strokeStyle = "#e2edff";
      c.lineWidth = limit(r, 0.65, 2.4);
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx - x * k + 0.44, sy - y * k);
      c.stroke();
    }
  }
  c.restore();
}
function computeBodies(travel, time, camX, camY, portrait) {
  const bodies = [];
  for (let id = 0; id < 8; id++) {
    const z = orbitStart + id * legLength - travel;
    const r = routeRadii[id];
    if (z < -r * 2.7 || z > legLength * 1.82) continue;
    const opacity = 1 - ease((z / legLength - 1.28) / 0.54);
    const x = waypoints[id][0] + (portrait ? routeY[id] * 0.58 : routeX[id]) * r - camX,
      y = waypoints[id][1] + (portrait ? (id === 5 ? 1.57 : routeX[id]) : routeY[id]) * r - camY;
    const rot = initialTurn[id] + (time - id) * 0.162 - 0.059;
    const tilt = id === 5 ? (portrait ? 0.26 : 0.48) : angles[id];
    bodies.push({ id, r, x, y, z, rot, tilt, opacity, elev: id === 5 ? 0.46 : 0.15 });
    if (z / r > 22) continue;
    for (const [j, [distance, size, phase, incl, tint]] of companions[id].entries()) {
      const a = phase + (time - id - 0.4) * (j ? 2.45 : 1.98);
      const d = (id === 5 ? 2.6 : distance) * r;
      const u = Math.cos(a) * d,
        v = Math.sin(a) * d * 0.43;
      const m = { moon: 8, gold: 9, rock: 10, sand: 11, ice: 12 }[tint];
      bodies.push({
        id: m,
        opacity: 1 - ease((z / r - 16) / 6),
        x: x + u * Math.cos(incl) + v * Math.sin(incl),
        y: y - u * Math.sin(incl) + v * Math.cos(incl),
        z: z - d * Math.sin(a) * 0.903,
        r: r * size,
        rot: 0.03 * time,
        tilt: incl,
        elev: 0,
      });
    }
  }
  return bodies.filter((p) => p.z > 0).sort((a, b) => b.z - a.z);
}
function projectPlates(view, bodies) {
  // Low power path: reuse the same positions and camera projection with
  // pre-rendered surfaces, avoiding costly software emulation of GPU shaders.
  const c = skyBrush;
  for (const b of bodies) {
    if (b.z < 0.05) continue;
    const img = getPlate(b.id);
    if (!img.complete || !img.naturalWidth) continue;
    const d = view.f / b.z,
      rad = d * b.r;
    const x = view.cx + b.x * d,
      y = skyH - view.cy - b.y * d;
    const w = rad * (b.id === 5 ? 4.955 : b.id < 8 ? 2.12 : 2),
      h = rad * (b.id === 5 ? 2.252 : b.id < 8 ? 2.12 : 2);
    if (x - w / 2 > skyW || x + w / 2 < 0 || y + h / 2 < 0 || y - h / 2 > skyH) continue;
    c.globalAlpha = b.opacity;
    c.drawImage(img, x - w / 2, y - h / 2, w, h);
  }
  c.globalAlpha = 1;
}
function renderVoyage(dt) {
  const part = tour.part,
    f = limit(tour.elapsed / tour.duration, 0, 1),
    t = part + f;
  const portrait = skyH > skyW;
  const final = part === 7;
  const phase = motion.matches
    ? 0.52
    : final && f > 0.53
      ? 0.53 + 0.125 * (1 - Math.exp(-8 * (f - 0.53)))
      : f;
  const progress = part + phase;
  const travel = orbitStart + legLength * part - legDepth(part, phase);
  const speed = limit(((travel - lastTravel) * 1000) / Math.max(1, dt), 0, 13);
  lastTravel = travel;
  // Pass outside the edge of the rings, then bank back towards Uranus.
  const skirt = ease((12 - Math.abs(orbitStart + 5 * legLength - travel)) / 12);
  const camX = course(travel, 0) + 0.17 * Math.sin(progress * TAU + 0.48) - (portrait ? 0 : 1.13 * skirt);
  const camY = course(travel, 1) + 0.125 * Math.cos(progress * TAU - 0.46) - (portrait ? 0.55 * skirt : 0);
  const view = {
    cx: skyW * (portrait ? 0.465 : 0.476),
    cy: skyH * (portrait ? 0.49 : 0.566),
    f: portrait ? Math.min(skyW * 1.17, skyH * 0.57) : Math.min(skyH * 1.055, skyW * 0.76),
  };
  paintSpace(view, travel, camX, camY, motion.matches ? 0 : speed);
  const bodies = computeBodies(travel, motion.matches ? progress : t, camX, camY, portrait);
  if (!renderer?.fly || renderer !== journeyEngine) photoMode = true;
  let live = false;
  if (!photoMode && bodies.every((b) => atlasReady.has(Math.min(b.id, 8)))) {
    if (dt > 0) avgFrame = 0.91 * avgFrame + 0.09 * dt;
    if (clock - checkpoint > 2100) {
      if (avgFrame > 31) flightScale = Math.max(0.65, flightScale - 0.115);
      else if (avgFrame < 19) flightScale = Math.min(1.14, flightScale + 0.055);
      checkpoint = clock;
    }
    const density =
      Math.min(Math.max(1, devicePixelRatio), Math.sqrt(2350000 / (skyW * skyH))) * flightScale;
    const w = Math.round(skyW * density),
      h = Math.round(skyH * density);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    try {
      live = renderer.fly(bodies, {
        cx: view.cx * density,
        cy: view.cy * density,
        f: view.f * density,
        probe: phase > 0.28 && phase < 0.66 ? part : -1,
      });
      if (!live) photoMode = true;
    } catch {
      photoMode = true;
    }
  }
  if (!live && photoMode && !plates.has(part)) prepareRegion(part);
  document.body.classList.toggle("gpu-flight", live);
  if (!live) projectPlates(view, bodies);
  const label = $(".cinema-copy");
  label.style.opacity = motion.matches
    ? 1
    : Math.min(ease(f / 0.16), final ? 1 : 1 - ease((f - 0.77) / 0.22));
  const target = part < 7 && phase > 0.83 ? part + 1 : part;
  const heading =
    travel > 179 && travel < 203
      ? "Fascia degli asteroidi"
      : final && phase > 0.6
        ? "Arrivo a Nettuno"
        : (phase < 0.26 || target !== part ? "Verso " : "Sorvolo di ") + planets[target].name;
  if (lastInfo !== heading) {
    lastInfo = heading;
    $("#leg-label").textContent = heading;
    $("#journey-range").textContent =
      heading === "Fascia degli asteroidi"
        ? "Tra Marte e Giove"
        : "Orbita a " + planets[target].distance.toLocaleString("it-IT") + " mln km dal Sole";
  }
  $("#chapters").children[part].firstChild.style.transform = "scaleX(" + f + ")";
}
function selectLeg(n, manual) {
  tour.part = n;
  tour.elapsed = manual ? tour.duration * 0.42 : 0;
  index = n;
  app.style.setProperty("--accent", planets[n].color);
  prepareRegion(n);
  scoreChange();
  if (sounding && n < 7) readClip(n + 1).catch(() => {});
  tourCopy();
  document.title = planets[n].name + " · Viaggio dal Sole a Nettuno";
  lastInfo = "";
  if (manual) renderVoyage(16);
}
function enterVoyage() {
  if (tour.on || current !== "explore") return;
  stage.getAnimations().forEach((a) => a.cancel());
  tour.on = true;
  tour.paused = false;
  tour.order = [0, 1, 2, 3, 4, 5, 6, 7];
  world.getAnimations().forEach((a) => a.cancel());
  $$(".departing").forEach((p) => p.remove());
  cancelAnimationFrame(easeBack);
  down = null;
  velocity = 0;
  // Software WebGL on a number of laptops is slower than the cached path.
  photoMode = !!soft || !renderer?.fly;
  lastTravel = 0;
  avgFrame = 16;
  flightScale = 1;
  checkpoint = clock;
  document.body.classList.add("cinema");
  $("#journey").hidden = false;
  $("#leave-tour").hidden = false;
  const strip = $("#chapters");
  strip.replaceChildren();
  tour.order.forEach((n) => {
    const btn = el("button", "slice");
    btn.title = planets[n].name;
    btn.setAttribute("aria-label", btn.title);
    btn.append(el("span", ""));
    btn.onclick = () => tourSeek(n);
    strip.append(btn);
  });
  makeSpace();
  selectLeg(0, false);
  $("#tour-toggle").focus({ preventScroll: true });
  pauseTour(false);
  renderVoyage(16);
}
function leaveVoyage(redirect = false) {
  if (!tour.on) return;
  tour.on = false;
  tour.paused = false;
  document.body.classList.remove("cinema", "gpu-flight");
  $("#journey").hidden = true;
  $("#leave-tour").hidden = true;
  skyBrush.clearRect(0, 0, skyW, skyH);
  stage.style.transform = "";
  canvas.style.height = "";
  canvas.style.top = "";
  checkFrame = true;
  if (!redirect)
    try {
      history.replaceState(null, "", "#" + slug(index));
    } catch {}
  enterPlanet(index, false);
  if (!motion.matches && !redirect)
    stage.animate(
      [
        { opacity: 0.18, scale: 1.035 },
        { opacity: 1, scale: 1 },
      ],
      { duration: 540, easing: "ease-out" },
    );
  $("#tour").focus({ preventScroll: true });
  document.title = planets[index].name + " · Orbita";
  startScene();
  cascade($$(".content > *"));
}
