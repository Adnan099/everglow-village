// The walkable village, drawn entirely with canvas shapes (no image files).
(() => {
  const W = 1600, H = 1400;
  const canvas = document.getElementById("world"), ctx = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const THEMES = {
    frost:  { snow: "#cfe0f2", path: "#a9bfda", night: "#0b1a2e", roof: "#b8454f", pine: "#24634a" },
    ember:  { snow: "#eadccd", path: "#c9ab93", night: "#24130f", roof: "#8f3b24", pine: "#3d5c34" },
    aurora: { snow: "#c6e8e0", path: "#96c4c4", night: "#07202a", roof: "#5a4a9c", pine: "#17675c" },
    candy:  { snow: "#f8e3ec", path: "#e5b7cc", night: "#2a1430", roof: "#d0577f", pine: "#3f7f74" }
  };
  // x,y = the middle of the bottom edge of each building
  const PLACES = [
    { id: "tree",  label: "🎄 Great Tree",  x: 800,  y: 690,  w: 130, h: 60 },
    { id: "post",  label: "💌 Post Office", x: 390,  y: 520,  w: 190, h: 110, wall: "#e8c9a0" },
    { id: "clock", label: "🕰 Clock Tower", x: 1190, y: 500,  w: 110, h: 100, wall: "#c9c3d6" },
    { id: "cocoa", label: "☕ Cocoa Stall", x: 420,  y: 1000, w: 150, h: 80,  wall: "#d99a6c" },
    { id: "hall",  label: "🏠 Town Hall",   x: 1190, y: 1010, w: 210, h: 120, wall: "#b9d0c3" },
    { id: "pond",  label: "⛸ Frozen Pond",  x: 800,  y: 1210, w: 0,   h: 0 },
    { id: "special", label: "🏰 Ice Castle", x: 1320, y: 800, w: 160, h: 70 },
    { id: "workshop", label: "✨ Evergreen Studio", x: 800, y: 410, w: 190, h: 100, wall: "#b89bce" }
  ];
  const STARS = [[120,180],[1480,200],[130,1260],[1490,1280],[800,230],[1480,740],[140,760]];
  const pines = [];
  // a ring of forest plus a few clumps
  for (let x = 40; x < W; x += 105) pines.push([x, 90 + (x % 3) * 14], [x + 40, H - 20]);
  for (let y = 200; y < H - 80; y += 120) pines.push([40, y], [W - 40, y + 40]);
  pines.push([590,350],[1010,330],[240,640],[1370,660],[620,930],[990,920],[300,1190],[1320,1200]);
  const lamps = [[650,560],[950,560],[650,850],[950,850],[520,640],[1080,640]];
  const flakes = Array.from({ length: calm ? 0 : 230 }, (_, i) => { const depth = i < 130 ? .6 : i < 205 ? 1 : 1.7; return { x: Math.random(), y: Math.random(), r: (Math.random() * 1.4 + .7) * depth, s: (Math.random() * .0006 + .0007) * depth }; });

  const me = { x: 800, y: 850, vx: 0, vy: 0 };
  const keys = {};
  let target = null, near = null, village = null, found = new Set(), sparks = [], cam = { x: 0, y: 0 }, scale = 1, onNear = () => {}, onStar = () => {}, lastFrame = 0;
  const touchDirs = new Set();

  const door = p => ({ x: p.x, y: p.id === "pond" ? p.y : p.y + 45 });
  const theme = () => THEMES[village?.theme] || THEMES.frost;

  function resize() {
    // Read the canvas's actual layout box. A full-screen dialog can change
    // viewport/layout measurements without reliably firing a window resize.
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(bounds.width || innerWidth));
    const height = Math.max(1, Math.round(bounds.height || innerHeight));
    const d = Math.min(devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * d), pixelHeight = Math.round(height * d);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    scale = Math.max(width / 1500, height / 1250, .6);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener("resize", resize); resize();

  addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey) { for (const k in keys) delete keys[k]; return; } if (village && /^(Arrow|Key[WASD])/.test(e.code) && !document.querySelector("dialog[open]") && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { keys[e.code] = true; target = null; e.preventDefault(); } });
  addEventListener("keyup", e => delete keys[e.code]);
  document.querySelectorAll("#mobilePad [data-dir]").forEach(b => {
    const dir = b.dataset.dir;
    b.addEventListener("pointerdown", e => { e.preventDefault(); touchDirs.add(dir); b.setPointerCapture?.(e.pointerId); });
    const release = e => { e.preventDefault(); touchDirs.delete(dir); };
    ["pointerup","pointercancel","lostpointercapture"].forEach(type => b.addEventListener(type, release));
  });
  addEventListener("blur", () => { for (const k in keys) delete keys[k]; });
  const world = e => ({ x: e.clientX / scale + cam.x, y: e.clientY / scale + cam.y });
  let aiming = false; // a tap on a snowman or a friend throws a snowball instead of walking there
  canvas.addEventListener("pointerdown", e => {
    if (!village) return;
    const p = world(e);
    const on = (o, h) => Math.abs(p.x - o.x) < 30 && p.y < o.y + 8 && p.y > o.y - h;
    const m = !play.rolling() && snow.men().find(m => m.hp && on(m, 125 * snow.SCALE[m.d.size]));
    const f = !m && !play.rolling() && folk.find(f => on(f, 85));
    aiming = !!(m || f);
    if (aiming) throwSnow({ x: (m || f).x, y: (m || f).y, z: Math.max(10, Math.min(100, (m || f).y - p.y)) });
    else target = p;
  });
  canvas.addEventListener("pointermove", e => { if (e.buttons && village && !aiming) target = world(e); });

  const blocked = (x, y) => x < 70 || x > W - 70 || y < 140 || y > H - 50 ||
    PLACES.some(p => p.w && Math.abs(x - p.x) < p.w / 2 + 14 && y > p.y - p.h && y < p.y + 8);

  function move(frameScale = 1) {
    let dx = (keys.ArrowRight || keys.KeyD || touchDirs.has("right") ? 1 : 0) - (keys.ArrowLeft || keys.KeyA || touchDirs.has("left") ? 1 : 0);
    let dy = (keys.ArrowDown || keys.KeyS || touchDirs.has("down") ? 1 : 0) - (keys.ArrowUp || keys.KeyW || touchDirs.has("up") ? 1 : 0);
    if (target) {
      dx = target.x - me.x; dy = target.y - me.y;
      if (Math.hypot(dx, dy) < 8) { target = null; dx = dy = 0; }
    }
    const len = Math.hypot(dx, dy) || 1;
    const ice = ((me.x - 800) / 230) ** 2 + ((me.y - 1180) / 100) ** 2 < 1;
    const grip = ice ? (skating ? .06 : .035) : .3; // low grip = sliding on the pond
    const pace = ice && skating ? 7.5 : 4.6;
    me.vx += (dx / len * pace - me.vx) * Math.min(1, grip * frameScale);
    me.vy += (dy / len * pace - me.vy) * Math.min(1, grip * frameScale);
    if (!blocked(me.x + me.vx * frameScale, me.y)) me.x += me.vx * frameScale; else me.vx = 0;
    if (!blocked(me.x, me.y + me.vy * frameScale)) me.y += me.vy * frameScale; else me.vy = 0;

    const n = PLACES.find(p => Math.hypot(me.x - door(p).x, me.y - door(p).y) < (p.id === "tree" ? 120 : 85)) || null;
    if (n !== near) { near = n; onNear(n); }
    STARS.forEach(([x, y], i) => { if (!found.has(i) && Math.hypot(me.x - x, me.y - y) < 40) { found.add(i); try { const saved = JSON.parse(localStorage.getItem("ev.starIds") || "{}"); saved[village?.slug] = [...found]; localStorage.setItem("ev.starIds", JSON.stringify(saved)); } catch {} onStar(found.size, STARS.length); } });
  }

  const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill(); };
  const oval = (x, y, rx, ry, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
  const rect = (x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); };
  const text = (s, x, y, size, fill = "#fff") => { ctx.font = `600 ${size}px Fredoka, system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = fill; ctx.fillText(s, x, y); };
  const glow = (x, y, r, color) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, "transparent"); oval(x, y, r, r, g); };

  function pine(x, y, s = 1) {
    oval(x, y, 34 * s, 10 * s, "#0003");
    rect(x - 6 * s, y - 16 * s, 12 * s, 16 * s, "#6e482f");
    for (let i = 0; i < 3; i++) {
      const b = y - (14 + i * 27) * s, w = (40 - i * 8) * s;
      poly([[x - w, b], [x, b - 46 * s], [x + w, b]], theme().pine);
      poly([[x - w * .4, b - 28 * s], [x, b - 46 * s], [x + w * .4, b - 28 * s]], "#eef6ff");
      oval(x - w * .34, b - 13 * s, 3.5 * s, 3.5 * s, "#e65e62");
      oval(x + w * .28, b - 20 * s, 3.5 * s, 3.5 * s, "#ffd66b");
    }
  }

  function clockFace(x, y) {
    oval(x, y, 34, 34, "#fffdf2");
    const now = new Date(), a = now.getMinutes() / 60 * 6.283, b = (now.getHours() % 12) / 12 * 6.283;
    ctx.strokeStyle = "#222"; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(x + Math.sin(a) * 26, y - Math.cos(a) * 26); ctx.lineTo(x, y); ctx.lineTo(x + Math.sin(b) * 17, y - Math.cos(b) * 17); ctx.stroke();
  }

  function sign(p, y) {
    ctx.font = "600 17px Fredoka, system-ui";
    const w = ctx.measureText(p.label).width + 22;
    rect(p.x - w / 2, y - 15, w, 30, "#10233dee");
    text(p.label, p.x, y, 17);
  }

  function greatTree(t) {
    const p = PLACES[0];
    glow(p.x, p.y - 160, 260, "#ffd66b33");
    oval(p.x, p.y + 4, 150, 34, "#0003");
    rect(p.x - 22, p.y - 50, 44, 50, "#6e482f");
    for (let i = 0; i < 4; i++) {
      const b = p.y - 40 - i * 68, w = 150 - i * 27;
      poly([[p.x - w, b], [p.x, b - 110], [p.x + w, b]], theme().pine);
    }
    for (let i = 0; i < 26; i++) { // fairy lights
      const row = i % 4, w = 105 - row * 24;
      const x = p.x + Math.sin(i * 2.4) * w, y = p.y - 52 - row * 68 - (i % 3) * 9;
      const on = calm || Math.sin(t / 500 + i) > -.3;
      oval(x, y, 4, 4, on ? ["#ffd66b", "#ff7b7b", "#7fd7ff"][i % 3] : "#ffffff44");
    }
    presents.slice(0, 16).forEach((g, i) => wrapping.draw(ctx, p.x + (i % 2 ? 1 : -1) * (30 + Math.floor(i / 2) % 4 * 34), p.y + 6 + Math.floor(i / 8) * 18, 34, g.wrap));
    text("⭐", p.x, p.y - 362, 46);
    sign(p, p.y - 410);
  }

  // ---------- people, footprints, snowballs ----------
  let skating = false, candy = "", presents = [], onFightTap = () => {}, hero = characters.PLAYERS[0], caught = 0, onFlake = () => {};
  try { hero = characters.PLAYERS.find(p => p.id === localStorage.getItem("ev.hero")) || hero; } catch {}
  const folk = [
    { name: "Santa", kind: "person", home: [670, 770], roam: 100, speed: 1, says: ["Ho ho ho!", "Have you been good?", "Merry Christmas!"], look: { coat: "#cf3438", hat: "#cf3438", pants: "#8f2226", mitts: "#2a2f3d", beard: true, scale: 1.18 } },
    { name: "Pip the elf", kind: "person", home: [520, 600], roam: 120, speed: 1.7, says: ["So many letters!", "Catch me!", "Build a snowman!"], look: { coat: "#2f8f5b", hat: "#cf3438", pants: "#8f2226", mitts: "#cf3438", scarf: "#ffd66b", scale: .85 } },
    { name: "Mimi", kind: "person", home: [620, 900], roam: 130, speed: 1.5, says: ["Snowball fight?", "I love snow!", "Hi there!"], look: { coat: "#c255a8", hat: "#3b6fd4", hatStyle: "beanie", hair: "#5a3420", mitts: "#ffd66b", skin: "#d9a074", scale: .82 } },
    { name: "Grandma Rose", kind: "person", home: [540, 1040], roam: 70, speed: .6, says: ["Cocoa, dear?", "Stay warm!", "Write to someone you love."], look: { coat: "#6e5aa8", hat: "#c62f36", hatStyle: "ears", hair: "#e8e8ee", glasses: true, scarf: "#2f8f5b", mitts: "#c62f36" } },
    { name: "Carol singer", kind: "person", home: [970, 640], roam: 0, speed: 0, says: ["♪ Silent night ♪", "♪ Holy night ♪"], look: { coat: "#2c5c8f", hat: "#2c5c8f", hatStyle: "beanie", scarf: "#e65e62", hair: "#2a1c14", skin: "#c98e62", book: true } },
    { name: "Ruby", kind: "reindeer", home: [1050, 880], roam: 140, speed: .9, says: ["*snort*", "*jingle jingle*"] },
    { name: "Waddles", kind: "penguin", home: [700, 1190], roam: 90, speed: .7, says: ["Honk!", "*slides*"] }
    ,
    { name: "Baker Ben", kind: "person", home: [330, 800], roam: 170, speed: 1.1, says: ["Fresh cookies!", "Smell that?"], look: characters.PLAYERS.find(p => p.id === "baker").look },
    { name: "Postman Tuli", kind: "person", home: [560, 650], roam: 260, speed: 1.9, says: ["Letters for the tree!", "Busy day!"], look: characters.PLAYERS.find(p => p.id === "postman").look },
    { name: "Nova", kind: "person", home: [1330, 780], roam: 150, speed: .9, says: ["Nice planet!", "Is this snow?"], look: characters.PLAYERS.find(p => p.id === "space").look },
    { name: "Isla", kind: "person", home: [980, 1120], roam: 140, speed: 1.3, says: ["Catch a snowflake!", "So sparkly!"], look: characters.PLAYERS.find(p => p.id === "frost").look },
    { name: "Fennel", kind: "fox", home: [260, 700], roam: 190, speed: 1.8, says: ["Yip!"] },
    { name: "Clover", kind: "bunny", home: [720, 330], roam: 200, speed: 1.6, says: ["*boing*"] },
    { name: "Bruno", kind: "bear", home: [1360, 1180], roam: 110, speed: .6, says: ["Big hug?", "Grrr-eetings!"] },
    { name: "Comet", kind: "reindeer", home: [900, 340], roam: 230, speed: 1.3, says: ["*jingle*"] }
  ].map(f => ({ ...f, x: f.home[0], y: f.home[1], to: null, wait: Math.random() * 100, phase: 0, hello: 0, cool: 0, line: 0, dir: 1 }));
  const FIGHTERS = ["Mimi", "Pip the elf", "Santa"];
  let rival = null;
  let prints = [], stepped = 0, throwing = 0, cooldown = 0, facing = { x: 1, y: 0 }, lastNow = 0;

  function say(f, words) { f.words = words || f.says[f.line++ % f.says.length]; f.hello = 150; f.cool = 420; }
  function movePeople(k) {
    for (const f of folk) {
      f.hello -= k; f.cool -= k; f.wait -= k;
      if (f.fighting) continue;
      f.moving = false;
      const close = village && !play.fighting() && Math.hypot(me.x - f.x, me.y - f.y) < 85;
      if (close && f.cool <= 0) say(f);
      if (close || f.hello > 0 || !f.roam || calm) continue;
      if (!f.to && f.wait <= 0) f.to = [f.home[0] + (Math.random() - .5) * 2 * f.roam, f.home[1] + (Math.random() - .5) * f.roam];
      if (!f.to) continue;
      const dx = f.to[0] - f.x, dy = f.to[1] - f.y, d = Math.hypot(dx, dy);
      const nx = f.x + dx / d * f.speed * k, ny = f.y + dy / d * f.speed * k;
      if (d < 5 || blocked(nx, ny) || snow.men().some(m => m.hp && Math.hypot(nx - m.x, ny - m.y) < 36)) { f.to = null; f.wait = 60 + Math.random() * 220; continue; }
      f.x = nx; f.y = ny; f.moving = true; f.phase += f.speed * k * .2; f.dir = dx < 0 ? -1 : 1;
    }
  }
  function drawFolk(f, t) {
    const o = { ...f.look, x: f.x, y: f.y, t, moving: f.moving, phase: f.phase, dir: f.dir, wave: f.hello > 0 };
    characters.draw[f.kind](ctx, o);
    text(f.name, f.x, f.y + 13, 12, "#10233d");
  }
  function bubble(f) {
    ctx.font = "600 14px Fredoka, system-ui";
    const w = ctx.measureText(f.words).width + 20, y = f.y - (f.kind === "person" ? 108 : f.kind === "reindeer" || f.kind === "bear" ? 105 : 70);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect(f.x - w / 2, y - 14, w, 28, 12); ctx.fill();
    poly([[f.x - 6, y + 13], [f.x + 6, y + 13], [f.x, y + 21]], "#fff");
    text(f.words, f.x, y, 14, "#10233d");
  }
  function walker() {
    if (play.hurt()) { ctx.globalAlpha = .65 + Math.sin(lastNow / 60) * .35; }
    characters.draw[hero.kind](ctx, { ...hero.look, x: me.x, y: me.y, t: lastNow, dir: facing.x < 0 ? -1 : 1, moving: Math.hypot(me.vx, me.vy) > .4, phase: me.phase || 0, throwing: throwing > 0 });
    ctx.globalAlpha = 1;
    if (play.hurt()) for (let i = 0; i < 9; i++) oval(me.x + Math.sin(i * 2.4) * 13, me.y - 20 - (i * 7) % 48, 5, 4, "#fff");
    if (candy) text(candy, me.x + 24, me.y - 34, 24);
  }

  // throw at a chosen spot, or else at the nearest snowman, or straight ahead
  function throwSnow(at) {
    if (!village || cooldown > 0) return;
    const enemy = folk.find(f => f.fighting);
    if (!at && enemy) at = { x: enemy.x, y: enemy.y, z: 35 };
    if (!at) {
      const m = snow.men().filter(m => m.hp).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      at = m && Math.hypot(m.x - me.x, m.y - me.y) < 420 ? { x: m.x, y: m.y, z: (m.hp === 1 ? 50 : 75) * snow.SCALE[m.d.size] } : { x: me.x + facing.x * 260, y: me.y + facing.y * 260, z: 0 };
    }
    snow.throwBall(me, at); throwing = 14; cooldown = 16;
  }
  addEventListener("keydown", e => { if (e.code === "KeyF" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector("dialog[open]") && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) throwSnow(); });

  function physics(k) {
    throwing -= k; cooldown -= k;
    const speed = Math.hypot(me.vx, me.vy);
    if (speed > .4) {
      facing = { x: me.vx / speed, y: me.vy / speed }; me.phase = (me.phase || 0) + speed * k * .06; stepped += speed * k;
      if (stepped > 20) { stepped = 0; const side = prints.length % 2 ? 6 : -6; prints.push({ x: me.x - facing.y * side, y: me.y + facing.x * side, life: 420 }); }
    }
    prints.forEach(p => p.life -= k); prints = prints.filter(p => p.life > 0);
    for (const m of snow.men()) { // walking into a snowman knocks bits off it
      const dx = m.x - me.x, dy = m.y - me.y, d = Math.hypot(dx, dy), reach = 30 * snow.SCALE[m.d.size] + 8;
      if (village && !play.rolling() && m.hp && d < reach && speed > 1 && dx * me.vx + dy * me.vy > 0 && snow.hit(m, me.vx * .9, me.vy * .9)) { me.vx *= -.45; me.vy *= -.45; target = null; }
    }
    movePeople(k);
    const got = magic.update(k, me, (x, y) => !blocked(x, y), !!village);
    if (got) {
      caught += got;
      try { const all = JSON.parse(localStorage.getItem("ev.flakes") || "{}"); all[village.slug] = caught; localStorage.setItem("ev.flakes", JSON.stringify(all)); } catch {}
      onFlake(caught);
    }
    const paused = play.fighting() && !!document.querySelector("dialog[open]"); // no hits while a panel is open
    if (!paused) {
      snow.update(k, (x, y) => PLACES.some(p => p.w && Math.abs(x - p.x) < p.w / 2 && y > p.y - p.h && y < p.y), folk, f => { if (f.fighting) play.score("you"); say(f, f.kind === "person" ? "Hey! Ha ha!" : null); }, me, () => play.score("them"));
      if (village) play.update(k, { me, facing, free: (x, y) => !blocked(x, y) });
    }
    const pal = village && !play.fighting() && !play.rolling() && folk.find(f => FIGHTERS.includes(f.name) && Math.hypot(me.x - f.x, me.y - f.y) < 95) || null;
    if (pal !== rival) { rival = pal; onFightTap(pal && pal.name); }
  }

  // ---------- night: darkness with warm pools of light ----------
  let night = false;
  const shade = document.createElement("canvas"), dark = shade.getContext("2d");
  const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * .6, r: Math.random() * 1.3 + .4 }));
  function drawNight(vw, vh, t) {
    const w = Math.ceil(vw / 2), h = Math.ceil(vh / 2);
    if (shade.width !== w || shade.height !== h) { shade.width = w; shade.height = h; }
    dark.globalCompositeOperation = "source-over"; dark.clearRect(0, 0, w, h);
    dark.fillStyle = "rgba(3,9,30,.72)"; dark.fillRect(0, 0, w, h);
    const sp = PLACES.find(p => p.id === "special");
    const lights = [...lamps.map(([x, y]) => [x, y - 60, 150, "255,200,110"]),
      ...PLACES.filter(p => p.wall).map(p => [p.x, p.y - 45, 165, "255,190,100"]),
      [PLACES[0].x, PLACES[0].y - 170, 290, "255,215,120"], [sp.x, sp.y - 50, 170, "255,180,110"],
      ...(village ? [[me.x, me.y - 30, 150, "190,215,255"]] : [])];
    dark.globalCompositeOperation = "destination-out";
    const at = lights.map(([x, y, r, col]) => [(x - cam.x) * scale, (y - cam.y) * scale, r * scale, col]).filter(([x, y, r]) => x + r > 0 && y + r > 0 && x - r < vw && y - r < vh);
    for (const [x, y, r] of at) {
      const g = dark.createRadialGradient(x / 2, y / 2, 0, x / 2, y / 2, r / 2);
      g.addColorStop(0, "rgba(0,0,0,.92)"); g.addColorStop(1, "rgba(0,0,0,0)");
      dark.fillStyle = g; dark.beginPath(); dark.arc(x / 2, y / 2, r / 2, 0, 7); dark.fill();
    }
    ctx.drawImage(shade, 0, 0, vw, vh);
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r, col] of at) glow(x, y, r * .7, `rgba(${col},.16)`);
    for (const s of stars) oval(s.x * vw, s.y * vh, s.r, s.r, `rgba(255,255,255,${calm ? .5 : .35 + Math.sin(t / 700 + s.x * 40) * .25})`);
    ctx.globalCompositeOperation = "source-over";
    glow(vw * .18, 135, 60, "rgba(220,232,255,.35)"); oval(vw * .18, 135, 20, 20, "#f2f4e6"); oval(vw * .18 + 8, 130, 17, 17, "#1a2544");
  }

  function frame(t) {
    const frameScale = lastFrame ? Math.min(2.5, (t - lastFrame) / 16.667) : 1; lastFrame = t;
    lastNow = t;
    if (village) move(frameScale);
    else { me.x = 800; me.y = 800 + (calm ? 0 : Math.sin(t / 6000) * 160); me.vx = me.vy = 0; }
    physics(frameScale);
    const bounds = canvas.getBoundingClientRect();
    const viewWidth = bounds.width || innerWidth, viewHeight = bounds.height || innerHeight;
    const vw = viewWidth / scale, vh = viewHeight / scale;
    cam.x = vw >= W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, me.x - vw / 2));
    cam.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, me.y - vh / 2));
    const c = theme();
    rect(0, 0, viewWidth, viewHeight, c.night);
    ctx.save(); ctx.scale(scale, scale); ctx.translate(-cam.x, -cam.y);
    rect(0, 0, W, H, c.snow);
    ctx.lineCap = "round";
    const style = village?.theme && THEMES[village.theme] ? village.theme : "frost";
    themes.ground(ctx, style, []);
    PLACES.slice(1).forEach(p => {
      ctx.strokeStyle = "#627e9b55"; ctx.lineWidth = 76;
      ctx.beginPath(); ctx.moveTo(800, 760); ctx.quadraticCurveTo(p.x, 760, p.x, door(p).y); ctx.stroke();
      ctx.strokeStyle = c.path; ctx.lineWidth = 62;
      ctx.beginPath(); ctx.moveTo(800, 760); ctx.quadraticCurveTo(p.x, 760, p.x, door(p).y); ctx.stroke();
    });
    oval(800, 710, 250, 120, c.path);
    oval(800, 1180, 240, 108, "#fff"); oval(800, 1180, 225, 96, "#9fd3ec");
    oval(740, 1155, 60, 9, "#ffffff99");
    if (style === "candy") themes.ground(ctx, style, PLACES.slice(1).flatMap((p, i) => [.3, .65].map(u => [(1 - u) * (1 - u) * 800 + 2 * (1 - u) * u * p.x + u * u * p.x + 40, (1 - u) * (1 - u) * 760 + 2 * (1 - u) * u * 760 + u * u * door(p).y])));
    play.drawPatches(ctx);
    sign(PLACES.find(p => p.id === "pond"), 1050);
    prints.forEach(p => oval(p.x, p.y, 4.5, 3, `rgba(90,120,155,${Math.min(.3, p.life / 900)})`));
    if (village) STARS.forEach(([x, y], i) => { if (!found.has(i)) { glow(x, y, 34, "#ffd66baa"); text("✦", x, y + (calm ? 0 : Math.sin(t / 300 + i) * 5), 30, "#d98e00"); } });

    // draw from back to front so you can walk behind things
    const things = pines.map(([x, y]) => ({ y, draw: () => themes.tree(ctx, style, x, y, 1) || pine(x, y) }));
    const sp = PLACES.find(p => p.id === "special");
    things.push({ y: sp.y, draw: () => sign(sp, themes.special(ctx, style, sp, t) - 14) });
    PLACES.filter(p => p.wall).forEach(p => things.push({ y: p.y, draw: () => {
      const tall = p.id === "clock" ? 150 : 0, peak = themes.building(ctx, style, p, t, tall);
      if (tall) clockFace(p.x, p.y - p.h - tall + 50);
      sign(p, peak - 20);
    } }));
    things.push({ y: PLACES[0].y, draw: () => greatTree(t) });
    lamps.forEach(([x, y]) => things.push({ y, draw: () => themes.lamp(ctx, style, x, y) }));
    folk.forEach(f => things.push({ y: f.y, draw: () => drawFolk(f, t) }));
    things.push(...snow.drawables(ctx, t), ...magic.drawFlakes(ctx, t), ...play.drawables(ctx));
    if (village) things.push({ y: me.y, draw: walker });
    things.sort((a, b) => a.y - b.y).forEach(o => o.draw());
    folk.forEach(f => { if (f.hello > 0) bubble(f); });
    magic.drawSky(ctx, t);
    ctx.restore();
    themes.sky(ctx, village?.theme, innerWidth, innerHeight, t);

    rect(0, 0, innerWidth, innerHeight, "#0a173033"); // evening tint
    if (night) drawNight(viewWidth, viewHeight, t);
    flakes.forEach(f => { f.y = (f.y + f.s * frameScale) % 1; oval(((f.x + Math.sin(t / 2000 + f.r * 9) * .01 + 1) % 1) * innerWidth, f.y * innerHeight, f.r, f.r, "#ffffffcc"); });

    if (village?.is_open && !calm) { // Christmas fireworks
      if (Math.random() < .025) {
        const x = Math.random() * innerWidth, y = Math.random() * innerHeight * .5, hue = Math.random() * 360;
        for (let i = 0; i < 30; i++) sparks.push({ x, y, vx: Math.cos(i / 30 * 6.283) * 2.4, vy: Math.sin(i / 30 * 6.283) * 2.4, life: 60, hue });
      }
      sparks = sparks.filter(s => s.life-- > 0);
      sparks.forEach(s => { s.x += s.vx; s.y += s.vy; s.vy += .03; oval(s.x, s.y, 2.4, 2.4, `hsla(${s.hue},95%,65%,${s.life / 60})`); });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.village = {
    places: PLACES,
    night(on) { if (on !== undefined) night = !!on; return night; },
    resize,
    throwSnow: () => throwSnow(),
    hero: () => hero.id,
    setHero(id) { hero = characters.PLAYERS.find(p => p.id === id) || hero; try { localStorage.setItem("ev.hero", hero.id); } catch {} },
    flakes: () => caught,
    onFlake(fn) { onFlake = fn; },
    setSnowmen(list) { snow.setMen([...[
      ["frosty", 1030, 800, "Frosty", "top", "medium", "#d9433f", "twig"], ["jolly", 540, 730, "Jolly", "santa", "big", "#2f8f5b", "mitten"],
      ["pebble", 270, 440, "Pebble", "beanie", "small", "#3b6fd4", "twig"], ["rusty", 1370, 410, "Rusty", "bucket", "medium", "#e8a91f", "twig"],
      ["momo", 290, 880, "Momo", "none", "small", "#c255a8", "mitten"], ["bigben", 1120, 1170, "Big Ben", "top", "big", "#3b6fd4", "mitten"]
    ].map(([id, x, y, name, hat, size, scarf, hands]) => ({ id, x, y, preset: true, design: { name, hat, size, scarf, hands } })), ...list]); },
    // finds free ground beside the player, adds the snowman there and returns where it went
    findSpot() {
      for (let r = 75; r < 400; r += 35) for (let i = 0; i < 12; i++) {
        const a = i / 12 * 6.283, x = Math.round(me.x + Math.cos(a) * r), y = Math.round(me.y + Math.sin(a) * r * .7);
        if (!blocked(x, y) && !blocked(x - 30, y) && !blocked(x + 30, y) && snow.men().every(m => Math.hypot(x - m.x, y - m.y) > 80)) return { x, y };
      }
      return { x: 800, y: 900 };
    },
    addSnowman(n) { const m = snow.add(n, 0); snow.puff(m.x, m.y, 20, 18); },
    set(v) { if (!v || v.slug !== village?.slug) {
      found = new Set();
      if (v?.slug) { try { const saved = JSON.parse(localStorage.getItem("ev.starIds") || "{}"); found = new Set(saved[v.slug] || []); } catch {} }
      me.x = 800; me.y = 850; me.vx = me.vy = 0; target = null; near = null; onNear(null);
      snow.reset(); magic.reset(); play.reset(); prints = []; caught = 0; skating = false; candy = ""; presents = [];
      try { caught = JSON.parse(localStorage.getItem("ev.flakes") || "{}")[v?.slug] || 0; } catch {}
    } village = v; if (v) PLACES.find(p => p.id === "special").label = themes.SPECIAL[v.theme] || themes.SPECIAL.frost; },
    presents(list) { presents = list; },
    skates(on) { if (on !== undefined) skating = on; return skating; },
    hold(item) { candy = item; },
    startRoll() { play.startRoll(me); },
    fight() { const f = folk.find(f => f === rival); if (f) play.startFight(f); },
    onFightTap(fn) { onFightTap = fn; },
    goto(id) { const p = PLACES.find(p => p.id === id); if (!p) return; const d = door(p); me.x = d.x; me.y = d.y; me.vx = me.vy = 0; target = null; },
    on(n, s) { onNear = n; onStar = s; },
    starProgress() { return { found: found.size, total: STARS.length }; }
  };
})();
