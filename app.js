"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
const setIcon = (button, name) => button.querySelector("use").setAttribute("href", "#" + name);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia(
  "(max-width: 1100px) and (orientation: portrait), (max-width: 600px) and (min-height: 520px)",
);
const limit = (n, min, max) => Math.max(min, Math.min(n, max));
const slug = (i) => planets[i].name.toLowerCase();
let index = 5,
  current = "explore",
  activeCompare = [5, 2],
  mapRunning = false;
let canvas = $("#scene");
const poster = $("#poster"),
  world = $("#planet"),
  stage = $("#stage"),
  grab = $("#grab");
const track = $("#track"),
  dialog = $("#facts"),
  about = $("#about");
const app = document.documentElement;

function stars() {
  const sky = $("#stars"),
    ctx = sky.getContext("2d"),
    scale = Math.min(2, devicePixelRatio);
  const w = sky.clientWidth,
    h = sky.clientHeight;
  sky.width = w * scale;
  sky.height = h * scale;
  ctx.scale(scale, scale);
  let seed = 38142;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  if (!document.querySelector(".glimmer")) {
    for (let i = 0; i < 28; i++) {
      const p = el("span", "glimmer");
      p.style.cssText =
        "left:" +
        rand() * 100 +
        "%;top:" +
        rand() * 100 +
        "%;animation-delay:" +
        -rand() * 6 +
        "s;animation-duration:" +
        (3 + rand() * 5) +
        "s";
      sky.after(p);
    }
  }
  for (let i = 0; i < (w * h) / 930; i++) {
    const x = rand() * w,
      y = rand() * h;
    let k = Math.pow(rand(), 5),
      r = 0.23 + k * 0.72;
    const c = rand() < 0.8 ? "208,221,255" : "255,229,198";
    if (k > 0.92) {
      let glow = ctx.createRadialGradient(x, y, 0, x, y, 10 * r);
      glow.addColorStop(0, "rgba(" + c + ",.36)");
      glow.addColorStop(0.21, "rgba(" + c + ",.075)");
      glow.addColorStop(1, "rgba(" + c + ",0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - 11, y - 11, 22, 22);
    }
    ctx.fillStyle = "rgba(" + c + "," + (0.27 + 0.6 * rand()) + ")";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
stars();
let renderer,
  ready = false,
  turn = 0,
  roll = 0,
  pitch = 0,
  velocity = 0,
  down = null;
let parX = 0,
  parY = 0,
  lastPaint = 0,
  lastTime = 0,
  frame = 0,
  needed = true;
let soft = false;
let ticket = 0,
  checkFrame = true;
let easeBack = 0;
poster.addEventListener("error", () => {
  const mini = media("thumb" + index + ".webp");
  if (poster.getAttribute("src") !== mini) poster.src = mini;
});
function bootGL() {
  try {
    renderer = createRenderer(canvas);
    if (!renderer) {
      startCPU();
      return;
    }
    if (renderer) {
      const ctx = canvas.getContext("webgl2");
      const ext = ctx.getExtension("WEBGL_debug_renderer_info");
      soft = ext && /SwiftShader|llvmpipe/i.test(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL));
      prepare();
    }
  } catch (e) {
    startCPU();
  }
}
function startCPU() {
  world.classList.remove("live");
  ready = false;
  const next = el("canvas", "");
  next.id = "scene";
  canvas.replaceWith(next);
  canvas = next;
  renderer = createRasterizer(canvas);
  soft = true;
  if (tour.on) {
    photoMode = true;
    prepareRegion(tour.part);
    renderVoyage(16);
    return;
  }
  if (renderer) prepare();
  else fallback();
}
function fallback() {
  renderer = null;
  ready = false;
  ticket++;
  stage.classList.add("fallback");
  world.classList.remove("live");
}
canvas.addEventListener("webglcontextlost", (ev) => {
  ev.preventDefault();
  if (ev.target === canvas && !renderer?.cpu) startCPU();
});
function prepare() {
  ready = false;
  checkFrame = true;
  const n = index,
    engine = renderer,
    serial = ++ticket;
  if (!engine) return;
  stage.classList.remove("fallback");
  const relevant = () => serial === ticket && n === index && engine === renderer;
  engine
    .prepare(n)
    .then(() => {
      if (!relevant()) return;
      ready = true;
      repaint();
    })
    .catch(() => {
      if (relevant()) {
        if (engine.cpu) {
          world.classList.remove("live");
          stage.classList.add("fallback");
        } else startCPU();
      }
    });
}
function repaint() {
  needed = true;
  if (!frame && current === "explore" && !document.hidden) frame = requestAnimationFrame(paint);
}
function paint(now) {
  frame = 0;
  if (current !== "explore" || document.hidden || tour.on) return;
  const elapsed = Math.min(135, now - lastTime);
  lastTime = now;
  let active = down || Math.abs(velocity) > 0.000005;
  if (!down) {
    if (Math.abs(velocity) > 0.000005) {
      turn += elapsed * velocity;
      velocity *= Math.exp(-elapsed * 0.004);
    } else velocity = 0;
    if (!motion.matches && ready && !renderer.cpu && !(tour.on && tour.paused)) {
      turn += elapsed * (index === 5 ? 0.00001 : 0.000015);
    }
  }
  if (needed || active || now - lastPaint > (soft ? 220 : 40)) {
    if (ready && (!renderer.cpu || stage.classList.contains("moved"))) {
      const w = world.offsetWidth,
        h = world.offsetHeight;
      if (!w || !h) return;
      const r = w / (index === 5 ? 4.955 : 2.12);
      const drift = motion.matches ? 0 : Math.sin(sceneTime / 5300);
      const tilt = angles[index] + roll + parX * 0.015 + drift * 0.016,
        elevation = limit(
          (index === 5 ? 0.31 : 0.14) + pitch + parY * 0.03 + drift * 0.011,
          index === 5 ? 0.046 : -1.5,
          1.51,
        );
      const ext = Math.hypot(Math.sin(tilt), Math.cos(tilt) * Math.sin(elevation));
      let projected = r;
      if (index === 5) {
        projected = Math.min(r, (1.14 * r) / (ext * 2.39));
        // Reserve space for the title when the rings move into its line of sight.
        if (!mobile.matches && stage.classList.contains("moved")) {
          const horizontal = 2.32 * Math.hypot(Math.cos(tilt), Math.sin(tilt) * Math.sin(elevation));
          const clearance =
            stage.offsetLeft - $("#name").getBoundingClientRect().right - innerWidth * 0.035;
          const amount = limit((0.352 - tilt) * 5 + Math.max(0, elevation - 0.34) * 4.5, 0, 1);
          const safe = Math.max(0.56 * r, clearance / horizontal);
          projected = Math.min(projected, r + (safe - r) * amount);
        }
      }
      const height = index === 5 ? Math.max(h, 2.31 * r + 6) : h;
      const density = Math.min(
        Math.max(1.16, devicePixelRatio),
        (renderer.cpu ? 420 : soft ? (down ? 385 : 625) : 1260) / (2 * r),
        3600 / w,
        3200 / height,
      );
      const cw = Math.round(w * density),
        ch = Math.round(height * density);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        canvas.style.height = (100 * height) / h + "%";
        canvas.style.top = 50 - (50 * height) / h + "%";
      }
      try {
        renderer.draw(index, projected * density, tilt, elevation, initialTurn[index] + turn);
        if (renderer.verify && !renderer.verify(projected * density, index, checkFrame)) {
          startCPU();
          return;
        }
        checkFrame = false;
        world.classList.add("live");
      } catch (err) {
        if (renderer?.cpu) fallback();
        else startCPU();
        return;
      }
    } else if (renderer?.cpu) {
      world.classList.remove("live");
    }
    world.style.transform = "translate(" + parX * 8 + "px," + parY * 6 + "px)";
    needed = false;
    lastPaint = now;
  }
  if (
    active ||
    (ready && !renderer.cpu && !motion.matches && !dialog.open && !about.open && !(tour.on && tour.paused))
  )
    frame = requestAnimationFrame(paint);
}
function resetView() {
  cancelAnimationFrame(easeBack);
  down = null;
  turn = 0;
  pitch = 0;
  roll = 0;
  velocity = 0;
  poster.style.transform = "";
  stage.classList.remove("moved");
  repaint();
}
function goHome() {
  if (motion.matches) {
    resetView();
    return;
  }
  cancelAnimationFrame(easeBack);
  const a = roll,
    b = pitch,
    c = turn - Math.round(turn),
    start = performance.now();
  function glide(now) {
    const t = limit((now - start) / 820, 0, 1),
      k = (1 - t) ** 3;
    roll = a * k;
    pitch = b * k;
    turn = c * k;
    velocity = 0;
    repaint();
    if (t < 1) easeBack = requestAnimationFrame(glide);
    else resetView();
  }
  easeBack = requestAnimationFrame(glide);
}
$("#reset-camera").onclick = goHome;
grab.addEventListener("pointerdown", (ev) => {
  cancelAnimationFrame(easeBack);
  if (down) return;
  if (ev.button !== 0) return;
  if (tour.on) pauseTour(true);
  grab.setPointerCapture(ev.pointerId);
  sendPulse(ev.clientX, ev.clientY);
  down = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp };
  velocity = 0;
  repaint();
});
function drag(dx, dy, dt) {
  stage.classList.add("moved");

  const k = grab.offsetWidth,
    move = dx / (k * 2.12);
  turn += move;
  velocity = limit(move / Math.max(8, dt), -0.001, 0.001);
  pitch = limit(pitch + (dy * 2.1) / k, index === 5 ? -0.247 : -1.4, 1.14);
  roll = limit(roll - (dx * 1.63) / k, -1.98, 1.98);
  repaint();
}
grab.addEventListener("pointermove", (ev) => {
  if (down && down.id === ev.pointerId) {
    drag(ev.clientX - down.x, ev.clientY - down.y, ev.timeStamp - down.t);
    down = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, t: ev.timeStamp };
  }
});
grab.addEventListener("lostpointercapture", (ev) => {
  if (down?.id === ev.pointerId) {
    down = null;
    repaint();
  }
});
grab.ondblclick = resetView;
grab.onkeydown = (ev) => {
  const delta = { a: [-16, 0], d: [16, 0], w: [0, -16], s: [0, 16] }[ev.key.toLowerCase()];
  if (delta) {
    cancelAnimationFrame(easeBack);
    ev.preventDefault();
    drag(...delta, 80);
    velocity = 0;
  }
  if (ev.key === "Enter" || ev.key === "Home") goHome();
};
window.addEventListener("pointermove", (ev) => {
  if (
    motion.matches ||
    ev.pointerType !== "mouse" ||
    current !== "explore" ||
    down ||
    dialog.open ||
    about.open
  )
    return;
  parX = (ev.clientX / innerWidth) * 2 - 1;
  parY = (ev.clientY / innerHeight) * 2 - 1;
  $("#stars").style.transform = "translate(" + parX * -4 + "px," + parY * -3 + "px)";
  if (!renderer?.cpu && (!soft || performance.now() - lastPaint > 75)) repaint();
});

planets.forEach((p, i) => {
  const button = el("a", "pick");
  button.href = "#" + slug(i);
  button.dataset.index = i;
  button.style.setProperty("--size", p.size / 76);
  button.innerHTML =
    '<span class="orb"><img src="' +
    media("thumb" + i + ".webp") +
    '" alt="" draggable="false"></span><span class="label">' +
    p.name +
    "</span>";
  track.append(button);
});
function centerTrack(animate) {
  const item = track.children[index];
  track.scrollTo({
    left: item.offsetLeft - (track.clientWidth - item.offsetWidth) / 2,
    behavior: animate && !motion.matches ? "smooth" : "instant",
  });
}
function change(step) {
  location.hash = slug((index + step + 8) % 8);
}
$("#prev").onclick = () => change(-1);
$("#next").onclick = () => change(1);
function enterPlanet(n, animate = false) {
  const old = index;
  const delta = (8 + n - index) % 8;
  const dir = delta > 4 ? -1 : 1;
  index = n;
  const data = planets[n];
  app.style.setProperty("--accent", data.color);
  $("#number").textContent = "0" + (n + 1);
  $("#family").textContent = data.type;
  $("#name").textContent = data.name;
  $("#name").classList.toggle("long", n === 0);
  $("#description").textContent = data.description;
  world.classList.toggle("saturn", n === 5);
  world.classList.remove("live");
  poster.src = media("view" + n + ".webp");
  grab.setAttribute(
    "aria-label",
    "Modello 3D di " +
      data.name +
      ". Trascina o usa i tasti W A S D per ruotare. Premi Invio per ripristinare la vista.",
  );
  $$("a.pick").forEach((a, i) =>
    i === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"),
  );
  resetView();
  prepare();
  setMoons();
  scoreChange();
  if (animate) {
    burst(dir);
  }
  if (animate && !motion.matches) {
    world.getAnimations().forEach((a) => a.cancel());
    $$(".departing").forEach((p) => p.remove());
    if (n !== old) {
      const previous = new Image();
      previous.src = media("view" + old + ".webp");
      previous.alt = "";
      previous.className = "departing" + (old === 5 ? " wide" : "");
      stage.prepend(previous);
      const exit = previous.animate(
        [
          { opacity: 0.85, scale: 1, translate: "-50% -50%" },
          { opacity: 0, scale: 0.52, translate: -50 - 14 * dir + "% -54%" },
        ],
        { duration: 420, easing: "ease-in", fill: "forwards" },
      );
      exit.onfinish = () => previous.remove();
    }
    world.animate(
      [
        { opacity: 0.18, translate: -50 + 15 * dir + "% -57%", scale: 0.48, rotate: dir * 5 + "deg" },
        { opacity: 1, offset: 0.49 },
        { opacity: 1, translate: "-50% -50%", scale: 1, rotate: "0deg" },
      ],
      { duration: tour.on ? 1540 : 1050, easing: "cubic-bezier(.16,.71,.2,1)" },
    );
    assembleTitle();
    cascade($$(".content .eyebrow, #description, .actions"), 85);
  }
  centerTrack(animate);
}

const num = (n) => n.toLocaleString("it-IT", { maximumFractionDigits: 2 });
const stats = (p) => [
  ["Diametro medio", num(p.diameter) + " km"],
  ["Distanza dal Sole", num(p.distance) + " mln km"],
  ["Periodo orbitale", p.year],
  ["Rotazione", p.spin],
  ["Gravità", p.gravity + " m/s²"],
  ["Tipo", p.type],
];
function openFacts() {
  const data = planets[index];
  $("#facts-name").textContent = data.name;
  $("#facts-type").innerHTML = "0" + (index + 1) + "<i></i>" + data.type;
  $("#numbers").innerHTML = stats(data)
    .slice(0, 4)
    .map(([field, value]) => "<div><dt>" + field + "</dt><dd>" + value + "</dd></div>")
    .join("");
  $("#story").innerHTML = data.facts
    .map(([h, p]) => "<article><h3>" + h + "</h3><p>" + p + "</p></article>")
    .join("");
  dialog.showModal();

  cascade($$("#numbers div,#story article,.end-row"), 60);
  dialog.scrollTop = 0;
}
$("#details").onclick = openFacts;
for (const modal of [dialog, about]) {
  modal.querySelector(".close").onclick = () => modal.close();
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal && ev.clientX > modal.offsetWidth) modal.close();
  });
  modal.addEventListener("close", () => {
    repaint();
  });
}
$$(".about-open").forEach(
  (button) =>
    (button.onclick = () => {
      toggleMenu(false);
      about.showModal();

      about.scrollTop = 0;
    }),
);

function compare() {
  const container = $(".compare-items"),
    scaled = $("#scale").checked;
  const maxD = Math.max(...activeCompare.map((i) => planets[i].diameter));
  const options = planets.map((p, i) => '<option value="' + i + '">' + p.name + "</option>").join("");
  for (let k = 0; k < 2; k++) {
    const i = activeCompare[k];
    if (!container.children[k]) {
      const group = el("div", "compare-group");
      group.innerHTML =
        '<a class="model"><img alt=""></a><label class="picker"><select aria-label="' +
        (k ? "Secondo" : "Primo") +
        ' pianeta">' +
        options +
        '</select><svg><use href="#down"/></svg></label>';
      group.querySelector("select").onchange = (ev) => {
        const target = Number(ev.target.value);
        if (activeCompare[1 - k] === target) activeCompare[1 - k] = activeCompare[k];
        activeCompare[k] = target;

        compare();
      };
      container.append(group);
    }
    const group = container.children[k],
      model = group.querySelector(".model");
    group.querySelector("select").value = i;
    model.href = "#" + slug(i);
    model.setAttribute("aria-label", "Esplora " + planets[i].name);
    const img = model.firstElementChild;
    if (img.dataset.idx !== String(i) && !motion.matches)
      img.animate(
        [
          { opacity: 0.22, scale: 0.59, rotate: "-7deg" },
          { opacity: 1, scale: 1, rotate: "0deg" },
        ],
        { duration: 790, easing: "cubic-bezier(.19,.62,.18,1)" },
      );
    img.dataset.idx = String(i);
    img.src = media("view" + i + ".webp");
    img.style.setProperty(
      "--diameter",
      (scaled ? planets[i].diameter / maxD : 1) * (i === 5 ? 1.126 : 1.06),
    );
    group.style.setProperty("--tint", planets[i].color);
  }
  const [valuesA, valuesB] = activeCompare.map((i) => stats(planets[i]));
  $("#pair tbody").innerHTML = valuesA
    .map(
      ([field, value], i) =>
        "<tr><td>" + value + '</td><th scope="row">' + field + "</th><td>" + valuesB[i][1] + "</td></tr>",
    )
    .join("");
  if (!motion.matches)
    $$("#pair tr").forEach((p, i) =>
      p.animate(
        [
          { opacity: 0.25, transform: "translateY(10px)" },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { delay: i * 40, duration: 450, fill: "backwards" },
      ),
    );
}
$("#scale").onchange = () => {
  compare();
};

const orbitRadii = [0.17, 0.275, 0.382, 0.5, 0.62, 0.75, 0.875, 1];
const orbitNodes = [],
  paths = [];
let days = 0,
  mapFrame,
  lastOrbitTime = 0;
planets.forEach((p, i) => {
  const ellipse = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
  ellipse.setAttribute("cx", "50%");
  ellipse.setAttribute("cy", "50%");
  for (const attr of ["rx", "ry"]) ellipse.setAttribute(attr, orbitRadii[i] * 50 + "%");
  $("#paths").append(ellipse);
  paths.push(ellipse);
  const trail = document.createElementNS("http://www.w3.org/2000/svg", "path");
  trail.setAttribute("stroke", p.color);
  trail.setAttribute("stroke-width", "1.45");
  $("#trails").append(trail);
  const a = el("a", "satellite");
  a.href = "#" + slug(i);
  a.style.setProperty("--d", p.size);
  a.style.setProperty("--tint", p.color);
  a.innerHTML = '<img alt="" src="' + media("thumb" + i + ".webp") + '"><span>' + p.name + "</span>";
  a.onmouseenter = () => ellipse.classList.add("bright");
  a.onmouseleave = () => ellipse.classList.remove("bright");
  $("#objects").append(a);
  orbitNodes.push(a);
});
function drawOrbits() {
  const chart = $("#orrery");
  const w = chart.clientWidth,
    h = chart.clientHeight;
  const portrait = h > w;
  const phase = portrait
    ? [1.6, -1.62, 3.54, 0.29, 2.1, 5.25, 4.12, 0.98]
    : [3.26, 0.66, 5.05, 2.26, 0.19, 3.64, 5.69, 2.89];
  const positions = orbitRadii.map((r, i) => {
    const a = phase[i] - (2 * Math.PI * days) / planets[i].days;
    const x = (1 + r * Math.cos(a)) * 0.5 * w,
      y = (1 + r * Math.sin(a)) * 0.5 * h;
    const end = a + 0.46,
      rx = r * w * 0.5,
      ry = r * h * 0.5;
    const tail =
      "M" +
      x +
      " " +
      y +
      " A" +
      rx +
      " " +
      ry +
      " 0 0 1 " +
      (w * 0.5 + rx * Math.cos(end)) +
      " " +
      (h * 0.5 + ry * Math.sin(end));
    $("#trails").children[i].setAttribute("d", tail);
    return { x, y };
  });
  positions.forEach(({ x, y }, i) => {
    const node = orbitNodes[i];
    node.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    const bump = portrait ? 17 : 24;
    let labelY = y + bump;
    const close = (lx, ly) =>
      positions.some(
        (p, j) =>
          j !== i && Math.abs(p.x - lx) < (portrait ? 40 : 55) && Math.abs(p.y - ly) < (portrait ? 23 : 35),
      );
    const above =
      close(x, labelY) || y > h - bump || (Math.abs(x - 0.5 * w) < 50 && Math.abs(labelY - h * 0.5) < 43);
    if (above) labelY = y - bump;
    node.classList.toggle("above", above);
    node.classList.toggle("dim", close(x, labelY));
  });
}
function orbitTick(t) {
  if (!mapRunning || current !== "map" || document.hidden) return;
  if (!about.open) {
    days += (Number($("#speed").value) * Math.min(50, t - lastOrbitTime)) / 1000;
    drawOrbits();
  }
  lastOrbitTime = t;
  mapFrame = requestAnimationFrame(orbitTick);
}
function setPlaying(on) {
  mapRunning = on;
  const btn = $("#run"),
    label = on ? "Metti in pausa" : "Avvia le orbite";
  btn.setAttribute("aria-label", label);
  btn.title = label;
  setIcon(btn, on ? "pause" : "play");
  cancelAnimationFrame(mapFrame);
  if (on) {
    lastOrbitTime = performance.now();
    mapFrame = requestAnimationFrame(orbitTick);
  }
}
$("#run").onclick = () => {
  setPlaying(!mapRunning);
};

$("#screen").hidden = !document.fullscreenEnabled;
$("#screen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await app.requestFullscreen();
  } catch {
    $("#screen").hidden = true;
  }
};
document.addEventListener("fullscreenchange", () => {
  const btn = $("#screen"),
    full = !!document.fullscreenElement;
  setIcon(btn, full ? "shrink" : "expand");
  btn.title = full ? "Esci da schermo intero" : "Schermo intero";
  btn.setAttribute("aria-label", btn.title);
});

const menu = $("#menu");
function toggleMenu(on) {
  document.body.classList.toggle("menu", on);
  menu.setAttribute("aria-expanded", String(on));
  menu.setAttribute("aria-label", on ? "Chiudi menu" : "Apri menu");
  $("main").inert = on;
  setIcon(menu, on ? "cross" : "burger");
}
menu.onclick = () => toggleMenu(!document.body.classList.contains("menu"));
$$("header a").forEach((a) => a.addEventListener("click", () => toggleMenu(false)));
document.addEventListener("keydown", (ev) => {
  if (about.open || dialog.open) return;
  if (!$("#mixer").hidden) {
    if (ev.key === "Escape") {
      mixer(false);
      $("#mixer-button").focus();
    }
    return;
  }
  if (tour.on) {
    if (ev.key === "Escape") endTour();
    else if (ev.code === "Space") {
      ev.preventDefault();
      pauseTour(!tour.paused);
    } else if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
      ev.preventDefault();
      tourSeek(tour.part + (ev.key === "ArrowRight" ? 1 : -1));
    }
    return;
  }
  if (ev.key === "Escape") {
    toggleMenu(false);
    return;
  }
  if (
    current !== "explore" ||
    document.body.classList.contains("menu") ||
    ev.altKey ||
    ev.ctrlKey ||
    ev.metaKey
  )
    return;
  if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
    ev.preventDefault();
    change(ev.key === "ArrowRight" ? 1 : -1);
  }
});
function route(first = false) {
  if (first) scoreChange();
  if (tour.on) leaveVoyage(true);
  const hash = location.hash.slice(1).toLowerCase();
  const next = hash === "confronta" ? "compare" : hash === "mappa" ? "map" : "explore";
  const n = planets.findIndex((p, i) => slug(i) === hash);
  if (dialog.open) dialog.close();
  if (about.open) about.close();
  toggleMenu(false);
  const switching = next !== current;
  if (current === "map" && switching) setPlaying(false);
  current = next;
  $$(".page").forEach((section) => {
    section.hidden = section.id !== next;
  });
  $$("[data-route]").forEach((a) =>
    a.dataset.route === next ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"),
  );
  if (next === "explore") {
    if (n === index && !switching && !first) resetView();
    else enterPlanet(n >= 0 ? n : index, !first && !switching);
  } else {
    app.style.setProperty("--accent", "#ffca8a");
    if (next === "compare") {
      activeCompare = [index, index === 2 ? 3 : 2];
      compare();
    } else {
      drawOrbits();
      setPlaying(false);
    }
  }
  if (switching) {
    if (!first) {
      burst();
    }
    if (!motion.matches)
      $("#" + current).animate(
        [
          { opacity: 0.12, scale: 0.97 },
          { opacity: 1, scale: 1 },
        ],
        { duration: 625, easing: "ease-out" },
      );
    if (next === "map") {
      cascade($$("#objects img"), 52);
      if (!motion.matches)
        paths.forEach((p, i) => {
          p.setAttribute("pathLength", "1");
          p.animate(
            [
              { strokeDasharray: "1 1", strokeDashoffset: 1 },
              { strokeDasharray: "1 1", strokeDashoffset: 0 },
            ],
            { duration: 1250, delay: i * 40, easing: "ease-out", fill: "backwards" },
          );
        });
    }
  }
  document.title =
    (next === "explore" ? planets[index].name : next === "map" ? "Mappa orbitale" : "Confronta i pianeti") +
    " · Orbita";
}
window.addEventListener("hashchange", () => route());
window.addEventListener("resize", () => {
  checkFrame = true;
  stars();
  if (!mobile.matches) toggleMenu(false);
  if (current === "explore") {
    centerTrack(false);
    repaint();
  }
  if (current === "map") drawOrbits();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && sounding) sound.suspend();
  else if (!document.hidden) {
    checkFrame = true;
    if (sounding) sound.resume();
    repaint();
    if (mapRunning) setPlaying(true);
  }
});
motion.addEventListener("change", repaint);
initScore();
initFlight();
route(true);
requestAnimationFrame(() => requestAnimationFrame(bootGL));
