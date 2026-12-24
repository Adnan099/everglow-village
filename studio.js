// Evergreen Studio: a turnable Christmas tree drawn on a canvas. No outside libraries.
(() => {
  const TYPES = { pine: { p: .9, tiers: 6, color: [128, 52, 26], droop: 5 }, fir: { p: 1.15, tiers: 9, color: [150, 48, 28], droop: 2 },
    spruce: { p: .75, tiers: 5, color: [185, 30, 30], droop: 7 }, snowy: { p: .95, tiers: 7, color: [160, 26, 40], droop: 4 } };
  const COLORS = ["#d8323f", "#f4c13d", "#2fa36b", "#3d8fe0", "#c06fe0", "#f27fb0", "#e9eef5", "#c98a4b"];
  const KINDS = [["bauble", "🔴 Bauble"], ["bell", "🔔 Bell"], ["cane", "🍬 Candy cane"], ["bow", "🎀 Bow"], ["star", "⭐ Star"], ["card", "💌 Message"], ["photo", "📷 Photo"]];
  const LIGHTS = { multi: ["#ff5964", "#ffd45e", "#5ee08a", "#62b8ff"], warm: ["#ffdc8a", "#ffc562"], ice: ["#dff6ff", "#8fd4ff"], rose: ["#ff9ec8", "#ffd0e4"], off: [] };
  const H = 300, R = 112, TRUNK = 34;
  const blank = () => ({ name: "My Christmas Tree", message: "", type: "pine", height: 1, width: 1, snow: .2, ornaments: [], tinsel: "#f4c13d", lights: "multi", blink: "twinkle", topper: "star", skirt: "#c9333f" });
  const num = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
  const color = v => /^#[0-9a-f]{6}$/i.test(v) ? v : null;
  // Trees can come from the database, so every value is checked before use.
  function clean(t) {
    const b = blank();
    if (!t || typeof t !== "object") return b;
    return { name: String(t.name ?? b.name).slice(0, 40), message: String(t.message ?? "").slice(0, 120), type: TYPES[t.type] ? t.type : b.type,
      height: num(t.height, .75, 1.3, 1), width: num(t.width, .7, 1.35, 1), snow: num(t.snow, 0, 1, b.snow),
      tinsel: t.tinsel === "none" ? "none" : color(t.tinsel) || b.tinsel, skirt: t.skirt === "none" ? "none" : color(t.skirt) || b.skirt,
      lights: LIGHTS[t.lights] ? t.lights : b.lights, blink: ["steady", "twinkle", "chase"].includes(t.blink) ? t.blink : "twinkle",
      topper: ["star", "angel", "snowflake", "bow", "none"].includes(t.topper) ? t.topper : "star",
      ornaments: (Array.isArray(t.ornaments) ? t.ornaments : []).slice(0, 120).filter(o => o && KINDS.some(k => k[0] === o.kind)).map(o => ({
        kind: o.kind, color: color(o.color) || COLORS[0], size: num(o.size, .6, 1.8, 1), h: num(o.h, 0, .95, .5), a: num(o.a, -100, 100, 0),
        text: String(o.text ?? "").slice(0, 80), photo: /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]{1,60000}$/.test(o.photo) ? o.photo : "" })) };
  }

  // fixed pseudo-random numbers keep the branches still between frames
  const rand = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const tufts = Array.from({ length: 1100 }, (_, i) => ({ h: 1 - Math.sqrt(1 - rand(i) * .985), a: rand(i + 5000) * 6.283, d: .55 + rand(i + 9000) * .45, v: rand(i + 7000) }));

  let tree = blank(), turn = 0, zoom = 1, shape = null, opts = {}, ui = null, running = false;
  let tool = "bauble", paint = COLORS[0], size = 1, selected = null, tab = "Hang", photo = "", cardText = "Joy";
  const images = new Map();
  const image = src => { let i = images.get(src); if (!i) { i = new Image(); i.src = src; images.set(src, i); } return i; };

  const radius = (h, type) => { const k = TYPES[type]; const tier = (h * k.tiers) % 1; return R * tree.width * Math.pow(1 - h, k.p) * (1.08 - tier * .3) + 4; };
  function project(h, a, r) {
    const x = Math.cos(a + turn) * r, z = Math.sin(a + turn) * r;
    return { X: shape.cx + x * shape.s, Y: shape.base - (TRUNK + h * H * tree.height - z * .22) * shape.s, z };
  }
  // turns a tap back into a spot on the front of the tree
  function locate(X, Y) {
    const x = (X - shape.cx) / shape.s; let z = 0, h = 0;
    for (let i = 0; i < 8; i++) {
      h = ((shape.base - Y) / shape.s - TRUNK + z * .22) / (H * tree.height);
      const r = radius(Math.min(.95, Math.max(0, h)), tree.type) * .97;
      if (i === 7 && (Math.abs(x) > r + 8 || h < -.05 || h > .97)) return null;
      z = Math.sqrt(Math.max(0, r * r - x * x));
    }
    const r = radius(Math.min(.95, Math.max(0, h)), tree.type) * .97;
    return { h: Math.min(.93, Math.max(.01, h)), a: Math.atan2(z, Math.max(-r, Math.min(r, x))) - turn };
  }

  function ornament(c, o, X, Y, s, lit) {
    const r = 10 * o.size * s;
    c.save(); c.translate(X, Y);
    c.strokeStyle = "#e8d9a0"; c.lineWidth = Math.max(1, s); c.beginPath(); c.moveTo(0, -r * 1.7); c.lineTo(0, -r * .8); c.stroke();
    c.fillStyle = o.color; c.strokeStyle = o.color;
    if (o.kind === "bauble") { const g = c.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, "#fff"); g.addColorStop(.3, o.color); g.addColorStop(1, "#00000088"); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = g; c.fill(); c.fillStyle = "#e8c96a"; c.fillRect(-r * .25, -r * 1.25, r * .5, r * .35); }
    if (o.kind === "bell") { c.beginPath(); c.moveTo(-r, r * .7); c.quadraticCurveTo(-r * .6, r * .3, -r * .6, -r * .3); c.arc(0, -r * .3, r * .6, Math.PI, 0); c.quadraticCurveTo(r * .6, r * .3, r, r * .7); c.closePath(); c.fill(); c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(0, r * .85, r * .25, 0, 7); c.fill(); }
    if (o.kind === "cane") { c.lineCap = "round"; for (const [col, dash] of [["#fff", []], [o.color, [r * .35, r * .35]]]) { c.strokeStyle = col; c.lineWidth = r * .45; c.setLineDash(dash); c.beginPath(); c.moveTo(r * .35, r * 1.2); c.lineTo(r * .35, -r * .4); c.arc(-r * .15, -r * .4, r * .5, 0, Math.PI, true); c.stroke(); } c.setLineDash([]); }
    if (o.kind === "bow") { for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * r * .65, 0, r * .75, r * .45, k * -.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(k * r * .8, r * 1.3); c.lineTo(k * r * .25, r * 1.15); c.fill(); } c.beginPath(); c.arc(0, 0, r * .32, 0, 7); c.fill(); }
    if (o.kind === "star") star(c, 0, 0, r * 1.25);
    if (o.kind === "card") { c.rotate(Math.sin(o.a * 7) * .15); c.fillStyle = "#fff6dc"; c.fillRect(-r * 1.3, -r * .9, r * 2.6, r * 1.8); c.fillStyle = o.color; c.fillRect(-r * 1.3, -r * .9, r * 2.6, r * .35); c.fillStyle = "#3a2a14"; c.font = `600 ${r * .68}px Fredoka, system-ui`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.text.length > 7 ? o.text.slice(0, 6) + "…" : o.text, 0, r * .2); }
    if (o.kind === "photo") { c.fillStyle = o.color; c.fillRect(-r * 1.45, -r * 1.45, r * 2.9, r * 2.9); if (o.photo) { const im = image(o.photo); if (im.complete && im.naturalWidth) c.drawImage(im, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); } }
    if (o === selected) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.arc(0, 0, r * 1.8, 0, 7); c.stroke(); }
    c.restore();
  }
  function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fill(); }

  function presentSpots() {
    return (opts.presents || []).slice(0, 14).map((g, i) => {
      const ring = i < 7 ? 0 : 1, a = (i % 7) * .897 + ring * .45 + .6, r = R * tree.width * (.78 + ring * .42);
      const x = Math.cos(a + turn) * r, z = Math.sin(a + turn) * r;
      return { g, X: shape.cx + x * shape.s, Y: shape.base + (z * .24) * shape.s, z, size: 34 * shape.s };
    });
  }

  function render(c, w, h, t) {
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#1b3a5e"); sky.addColorStop(1, "#08182b"); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const tall = TRUNK + H * 1.3 + 40;
    const s = Math.min(w / (R * 3.4), h / (tall + 40)) * zoom;
    shape = { s, cx: w / 2, base: h - 34 * Math.max(.6, s) - (h - tall * s) * .25 };
    const floor = shape.base + 4;
    c.fillStyle = "#e6f1fb"; c.beginPath(); c.ellipse(shape.cx, floor + 6, R * 2.1 * s, 46 * s, 0, 0, 7); c.fill();
    if (tree.skirt !== "none") { c.fillStyle = tree.skirt; c.beginPath(); c.ellipse(shape.cx, floor, R * tree.width * 1.05 * s, 30 * s, 0, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 4 * s; c.stroke(); }
    c.fillStyle = "#6b4128"; c.fillRect(shape.cx - 13 * s, shape.base - (TRUNK + 30) * s, 26 * s, (TRUNK + 30) * s);
    const items = [], kind = TYPES[tree.type];
    for (const f of tufts) {
      const r = radius(f.h, tree.type) * f.d, p = project(f.h, f.a, r);
      items.push({ z: p.z - 3, draw: () => {
        const depth = (p.z / (R * tree.width) + 1) / 2, [hue, sat, light] = kind.color, len = (13 + f.v * 10) * s * (1 - f.h * .35);
        const out = Math.cos(f.a + turn);
        c.strokeStyle = `hsl(${hue},${sat}%,${light * .55 + depth * light * .55 + f.v * 6}%)`; c.lineWidth = 3.2 * s; c.lineCap = "round";
        c.beginPath();
        for (const k of [-1, -.35, .35, 1]) { c.moveTo(p.X - out * len * .5, p.Y - len * .35); c.lineTo(p.X + out * len * .35 + k * len * .7, p.Y + (kind.droop + Math.abs(k) * 3) * s); }
        c.stroke();
        if (f.v < tree.snow * .55 && f.d > .8) { c.fillStyle = "#f4f9ff"; c.beginPath(); c.ellipse(p.X, p.Y - len * .2, len * .55, len * .22, 0, 0, 7); c.fill(); }
      } });
    }
    const colors = LIGHTS[tree.lights];
    for (let i = 0; colors.length && i < 90; i++) {
      const lh = (i / 90) * .92 + .02, p = project(lh, i * 1.13, radius(lh, tree.type) * 1.0);
      const on = tree.blink === "steady" || (tree.blink === "chase" ? (Math.floor(t / 160) - i) % 5 < 2 && (Math.floor(t / 160) - i) % 5 > -4 : Math.sin(t / 320 + i * 2.3) > -.35);
      items.push({ z: p.z, draw: () => {
        const col = colors[i % colors.length];
        if (on) { c.fillStyle = col + "44"; c.beginPath(); c.arc(p.X, p.Y, 9 * s, 0, 7); c.fill(); }
        c.fillStyle = on ? col : "#ffffff55"; c.beginPath(); c.arc(p.X, p.Y, 3.2 * s, 0, 7); c.fill();
      } });
    }
    if (tree.tinsel !== "none") for (let i = 0; i < 260; i++) {
      const u = i / 260, th = .88 - u * .84, a = u * 4.6 * 6.283, p = project(th - Math.abs(Math.sin(a * 2)) * .022, a, radius(th, tree.type) * 1.02);
      items.push({ z: p.z + 1, draw: () => { c.strokeStyle = tree.tinsel; c.lineWidth = 2 * s; c.beginPath(); for (let k = 0; k < 3; k++) { const q = k * 2.1 + i; c.moveTo(p.X - Math.cos(q) * 6 * s, p.Y - Math.sin(q) * 6 * s); c.lineTo(p.X + Math.cos(q) * 6 * s, p.Y + Math.sin(q) * 6 * s); } c.stroke(); } });
    }
    for (const o of tree.ornaments) {
      const p = project(o.h, o.a, radius(o.h, tree.type) * 1.03);
      o.screen = p;
      items.push({ z: p.z + 6, draw: () => ornament(c, o, p.X, p.Y, s) });
    }
    for (const p of presentSpots()) items.push({ z: p.z, draw: () => wrapping.draw(c, p.X, p.Y, p.size * 1.3, p.g.wrap) });
    items.sort((a, b) => a.z - b.z).forEach(i => i.draw());
    const top = project(1, 0, 0);
    c.save(); c.translate(shape.cx, top.Y - 8 * s);
    c.shadowColor = "#ffd45e"; c.shadowBlur = 18;
    if (tree.topper === "star") { c.fillStyle = "#ffd45e"; star(c, 0, -6 * s, 24 * s); }
    if (tree.topper === "snowflake") magic.crystal(c, 0, -10 * s, 22 * s, t / 2000);
    if (tree.topper === "angel") { c.fillStyle = "#fff6e8"; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 15 * s, -8 * s, 13 * s, 8 * s, k * -.6, 0, 7); c.fill(); } c.beginPath(); c.moveTo(0, -18 * s); c.lineTo(14 * s, 14 * s); c.lineTo(-14 * s, 14 * s); c.fill(); c.fillStyle = "#f3c9a4"; c.beginPath(); c.arc(0, -23 * s, 8 * s, 0, 7); c.fill(); c.strokeStyle = "#ffd45e"; c.lineWidth = 2.5 * s; c.beginPath(); c.ellipse(0, -34 * s, 9 * s, 3 * s, 0, 0, 7); c.stroke(); }
    if (tree.topper === "bow") { c.fillStyle = "#d8323f"; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 14 * s, -4 * s, 16 * s, 9 * s, k * -.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(k * 17 * s, 30 * s); c.lineTo(k * 6 * s, 27 * s); c.fill(); } c.beginPath(); c.arc(0, -3 * s, 7 * s, 0, 7); c.fill(); }
    c.restore();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "top";
    c.font = "700 22px 'Mountains of Christmas', Georgia"; c.fillText(tree.name, w / 2, 8, w - 24);
    if (tree.message) { c.font = "500 14px Fredoka, system-ui"; c.fillText(tree.message, w / 2, 36, w - 24); }
  }

  // ---------- screen controls ----------
  function el(tag, props = {}, ...kids) { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; }
  const btn = (label, onclick, on) => { const b = el("button", { type: "button", textContent: label, onclick }); if (on !== undefined) b.ariaPressed = on; return b; };
  const row = (...kids) => el("div", { className: "ts-row" }, ...kids);
  const changed = () => { opts.onChange?.(tree); panel(); };
  const swatches = (list, value, set) => row(...list.map(v => { const b = btn(v === "none" ? "Off" : "", () => { set(v); changed(); }, v === value); if (v !== "none") { b.style.background = v; b.ariaLabel = "Colour " + v; b.className = "swatch"; } return b; }));
  const choices = (list, value, set) => row(...list.map(([v, label]) => btn(label, () => { set(v); changed(); }, v === value)));
  const slider = (label, value, lo, hi, set) => el("label", { textContent: label }, el("input", { type: "range", min: lo, max: hi, step: .05, value, oninput: e => { set(+e.target.value); opts.onChange?.(tree); } }));

  function addPhoto(file) {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = el("canvas", { width: 128, height: 128 }), side = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
      photo = c.toDataURL("image/jpeg", .8); URL.revokeObjectURL(url); status("Now tap the tree to hang your photo."); panel();
    };
    img.onerror = () => status("That file is not a picture.");
    img.src = url;
  }
  const status = s => { if (ui) ui.hint.textContent = s; };

  function panel() {
    ui.tools.replaceChildren();
    if (opts.readOnly) {
      ui.tabs.replaceChildren();
      ui.tools.append(row(btn("🎁 Leave a gift", () => opts.onLeaveGift?.()), btn("Walk the village", close)));
      return;
    }
    ui.tabs.replaceChildren(...["Hang", "Tree", "Lights", "Finish"].map(name => btn(name, () => { tab = name; panel(); }, tab === name)));
    const add = (...n) => ui.tools.append(...n.filter(Boolean));
    if (tab === "Hang") {
      add(choices(KINDS, tool, v => { tool = v; selected = null; status(v === "photo" && !photo ? "Choose a picture first." : "Tap the tree to hang it. Drag a decoration to move it."); }),
        swatches(COLORS, selected ? selected.color : paint, v => { paint = v; if (selected) selected.color = v; }),
        choices([[.7, "Small"], [1, "Medium"], [1.5, "Large"]], selected ? selected.size : size, v => { size = v; if (selected) selected.size = v; }),
        tool === "card" && el("label", { textContent: "Words on the card" }, el("input", { maxLength: 80, value: cardText, oninput: e => cardText = e.target.value })),
        tool === "photo" && el("label", { textContent: "Picture" }, el("input", { type: "file", accept: "image/*", onchange: e => e.target.files[0] && addPhoto(e.target.files[0]) })),
        row(selected && btn("🗑 Remove this", () => { tree.ornaments = tree.ornaments.filter(o => o !== selected); selected = null; changed(); }),
          btn("↶ Undo last", () => { tree.ornaments.pop(); selected = null; changed(); }),
          btn("Clear all", () => { if (confirm("Take every decoration off the tree?")) { tree.ornaments = []; selected = null; changed(); } })));
    }
    if (tab === "Tree") add(choices([["pine", "Pine"], ["fir", "Fir"], ["spruce", "Blue spruce"], ["snowy", "Frosted"]], tree.type, v => tree.type = v),
      slider("Height", tree.height, .75, 1.3, v => tree.height = v), slider("Width", tree.width, .7, 1.35, v => tree.width = v), slider("Snow on branches", tree.snow, 0, 1, v => tree.snow = v));
    if (tab === "Lights") add(el("label", { textContent: "Light colour" }), choices([["multi", "Rainbow"], ["warm", "Warm"], ["ice", "Ice"], ["rose", "Rose"], ["off", "Off"]], tree.lights, v => tree.lights = v),
      el("label", { textContent: "Blinking" }), choices([["steady", "Steady"], ["twinkle", "Twinkle"], ["chase", "Chase"]], tree.blink, v => tree.blink = v),
      el("label", { textContent: "Tinsel" }), swatches(["none", ...COLORS], tree.tinsel, v => tree.tinsel = v));
    if (tab === "Finish") add(el("label", { textContent: "Topper" }), choices([["star", "Star"], ["angel", "Angel"], ["snowflake", "Snowflake"], ["bow", "Bow"], ["none", "None"]], tree.topper, v => tree.topper = v),
      el("label", { textContent: "Tree skirt" }), swatches(["none", ...COLORS], tree.skirt, v => tree.skirt = v),
      el("label", { textContent: "Tree name" }, ), el("input", { maxLength: 40, value: tree.name, oninput: e => { tree.name = e.target.value; opts.onChange?.(tree); } }),
      el("label", { textContent: "Tree message" }), el("input", { maxLength: 120, value: tree.message, placeholder: "A little Christmas wish", oninput: e => { tree.message = e.target.value; opts.onChange?.(tree); } }),
      row(btn("💾 Save my tree", () => opts.onSave?.(tree)), btn("🔗 Copy friend link", () => opts.onShare?.()), btn("⬇ Download image", () => { const was = selected; selected = null; render(ui.pen, ui.w, ui.h, performance.now()); el("a", { download: "my-christmas-tree.png", href: ui.canvas.toDataURL("image/png") }).click(); selected = was; })));
  }

  function build() {
    const canvas = el("canvas", { id: "treeCanvas", ariaLabel: "Your Christmas tree. Drag to turn it, tap to decorate." });
    const hint = el("p", { className: "ts-hint" }), tabs = el("div", { className: "ts-tabs" }), tools = el("div", { className: "ts-tools" });
    const shut = btn("✕", close); shut.ariaLabel = "Close studio";
    const stage = el("div", { className: "ts-stage" }, canvas, el("div", { className: "ts-zoom" }, btn("⟲", () => turn -= .6), btn("⟳", () => turn += .6), btn("＋", () => zoom = Math.min(2, zoom * 1.2)), btn("－", () => zoom = Math.max(.7, zoom / 1.2))));
    const box = el("dialog", { id: "treeStudio" }, el("div", { className: "ts-head" }, el("h2", { textContent: "Evergreen Studio" }), shut), stage, el("div", { className: "ts-side" }, hint, tabs, tools));
    box.addEventListener("close", () => running = false);
    document.body.append(box);
    ui = { box, canvas, hint, tabs, tools, pen: canvas.getContext("2d"), w: 0, h: 0 };

    let drag = null;
    const at = e => { const r = canvas.getBoundingClientRect(); return { X: e.clientX - r.left, Y: e.clientY - r.top }; };
    const near = (p, list, get, reach) => list.map(i => [i, Math.hypot(get(i).X - p.X, get(i).Y - p.Y)]).filter(a => a[1] < reach).sort((a, b) => a[1] - b[1])[0]?.[0];
    canvas.addEventListener("pointerdown", e => {
      const p = at(e);
      const hit = !opts.readOnly && near(p, tree.ornaments.filter(o => o.screen?.z > -10), o => o.screen, 22);
      drag = { ...p, last: p.X, moved: false, hit };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", e => {
      if (!drag) return;
      const p = at(e);
      if (Math.hypot(p.X - drag.X, p.Y - drag.Y) > 7) drag.moved = true;
      if (!drag.moved) return;
      if (drag.hit) { const spot = locate(p.X, p.Y); if (spot) Object.assign(drag.hit, spot); }
      else turn -= (p.X - drag.last) * .012;
      drag.last = p.X;
    });
    canvas.addEventListener("pointerup", () => {
      const d = drag; drag = null;
      if (!d) return;
      if (d.moved) { if (d.hit) { selected = d.hit; changed(); } return; }
      const gift = near(d, presentSpots().filter(p => p.z > -20), p => ({ X: p.X, Y: p.Y - p.size * .6 }), 30);
      if (gift) return opts.onGift?.(gift.g.id);
      if (opts.readOnly) { const o = near(d, tree.ornaments.filter(o => o.screen?.z > -10 && o.text), o => o.screen, 24); if (o) status("💌 " + o.text); return; }
      if (d.hit) { selected = d.hit; tab = "Hang"; if (d.hit.text) status("💌 " + d.hit.text); return panel(); }
      if (selected) { selected = null; return panel(); }
      const spot = locate(d.X, d.Y);
      if (!spot) return;
      if (tool === "photo" && !photo) return status("Choose a picture first.");
      if (tree.ornaments.length >= 120) return status("The tree is full.");
      if (tree.ornaments.filter(o => o.kind === "photo").length >= 8 && tool === "photo") return status("The tree can hold 8 photos.");
      tree.ornaments.push({ kind: tool, color: paint, size, ...spot, text: tool === "card" ? cardText.slice(0, 80) : "", photo: tool === "photo" ? photo : "" });
      changed();
    });
    canvas.addEventListener("wheel", e => { e.preventDefault(); zoom = Math.min(2, Math.max(.7, zoom * (e.deltaY < 0 ? 1.1 : .9))); }, { passive: false });
  }

  function loop(t) {
    if (!running) return;
    const c = ui.canvas, d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
    if (w && h) {
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      ui.w = w; ui.h = h; ui.pen.setTransform(d, 0, 0, d, 0, 0); render(ui.pen, w, h, t);
    }
    requestAnimationFrame(loop);
  }
  function open(data, options = {}) {
    if (!ui) build();
    tree = clean(data); opts = options; turn = 0; zoom = 1; selected = null; tab = "Hang";
    status(opts.readOnly ? "Drag to turn the tree. Tap a present or a card." : "Tap the tree to decorate. Drag empty space to turn it.");
    panel();
    if (!ui.box.open) ui.box.showModal();
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function close() {
  running = false;
  if (ui?.box.open) ui.box.close();
  // Restore the village canvas after the full-screen tree dialog leaves.
  requestAnimationFrame(() => window.village?.resize?.());
}
  window.studio = { open, close, clean, blank, isOpen: () => !!ui?.box.open, presents(list) { opts.presents = list; }, get tree() { return tree; } };
})();
