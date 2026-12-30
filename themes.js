// What makes each of the four village styles its own place.
(() => {
  const poly = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
  const rect = (c, x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
  const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "transparent"); oval(c, x, y, r, r, g); };
  const SPECIAL = {
    frost: "🏰 Ice Castle", ember: "🔥 Campfire", aurora: "🔭 Stargazing", candy: "🍭 Candy Stall"
  };
  function windows(c, p, y, color) { for (const s of [-1, 1]) { const x = p.x + s * p.w * .3; glow(c, x, y, 34, "#ffd66b55"); oval(c, x, y, 14, 16, color); rect(c, x - 1.5, y - 16, 3, 32, "#6b5030"); rect(c, x - 14, y - 1.5, 28, 3, "#6b5030"); } }
  function door(c, p, frame, fill) { oval(c, p.x, p.y - 38, 24, 24, frame); rect(c, p.x - 24, p.y - 38, 48, 38, frame); oval(c, p.x, p.y - 36, 18, 18, fill); rect(c, p.x - 18, p.y - 36, 36, 36, fill); oval(c, p.x + 10, p.y - 22, 3, 3, "#ffd66b"); }

  // returns the height of the roof top, so the sign can sit above it
  function building(c, theme, p, t, extra) {
    const l = p.x - p.w / 2, top = p.y - p.h - extra;
    oval(c, p.x, p.y, p.w * .65, 16, "#0003");
    if (theme === "frost") { // blocks of ice with spires and icicles
      const g = c.createLinearGradient(l, top, l + p.w, p.y); g.addColorStop(0, "#d9f4ff"); g.addColorStop(1, "#7fbfe6"); rect(c, l, top, p.w, p.y - top, g);
      c.strokeStyle = "#ffffff88"; c.lineWidth = 2; for (let y = p.y - 24; y > top; y -= 24) { c.beginPath(); c.moveTo(l, y); c.lineTo(l + p.w, y); c.stroke(); }
      for (const [dx, hgt] of [[0, 62], [p.w / 2, 96], [p.w, 62]]) poly(c, [[l + dx - 24, top], [l + dx, top - hgt], [l + dx + 24, top]], "#5da7dd");
      for (let x = l + 4; x < l + p.w; x += 13) poly(c, [[x, top], [x + 8, top], [x + 4, top + 10 + (x % 3) * 6]], "#eafaff");
      windows(c, p, p.y - 50, "#bff0ff"); door(c, p, "#eafaff", "#3f7fb0");
      return top - 96;
    }
    if (theme === "ember") { // log cabins with smoking chimneys
      for (let y = p.y; y > top + 4; y -= 17) { c.fillStyle = "#8a5433"; c.beginPath(); c.roundRect(l - 8, y - 17, p.w + 16, 17, 8); c.fill(); for (const x of [l - 1, l + p.w + 1]) { oval(c, x, y - 8.5, 7, 7, "#d9a873"); oval(c, x, y - 8.5, 3, 3, "#a8764a"); } }
      const cx = l + p.w * .74;
      rect(c, cx, top - 78, 20, 56, "#8d5b50");
      for (let i = 0; i < 4; i++) { const u = (t / 2400 + i / 4) % 1; oval(c, cx + 10 + Math.sin(u * 6 + p.x) * 10 + u * 22, top - 84 - u * 80, 7 + u * 13, 6 + u * 10, `rgba(235,235,240,${.6 * (1 - u)})`); }
      poly(c, [[l - 30, top + 6], [p.x, top - 78], [l + p.w + 30, top + 6]], "#5e2f22");
      poly(c, [[l - 30, top + 6], [p.x, top - 78], [l + p.w + 30, top + 6], [l + p.w + 14, top + 8], [p.x, top - 62], [l - 14, top + 8]], "#f6efe6");
      windows(c, p, p.y - 46, "#ffbf5c"); door(c, p, "#5e2f22", "#a86a3f");
      return top - 80;
    }
    if (theme === "aurora") { // igloos
      const rx = p.w * .62, ry = p.y - top + 22;
      c.fillStyle = "#e4f6fb"; c.beginPath(); c.ellipse(p.x, p.y, rx, ry, 0, Math.PI, 0); c.fill();
      c.strokeStyle = "#9cc7da"; c.lineWidth = 2;
      for (let i = 1; i < 5; i++) { const k = i / 5, half = rx * Math.sqrt(1 - k * k); c.beginPath(); c.moveTo(p.x - half, p.y - ry * k); c.lineTo(p.x + half, p.y - ry * k); c.stroke(); for (let x = p.x - half + 14 + (i % 2) * 12; x < p.x + half; x += 30) { c.beginPath(); c.moveTo(x, p.y - ry * k); c.lineTo(x, p.y - ry * (k - .2)); c.stroke(); } }
      windows(c, p, p.y - 44, "#8ff0d0"); door(c, p, "#bfe3ef", "#1d4655");
      return p.y - ry;
    }
    // candy: gingerbread with icing
    rect(c, l, top, p.w, p.y - top, "#b8733c");
    poly(c, [[l - 24, top], [p.x, top - 80], [l + p.w + 24, top]], "#9c5a2b");
    c.strokeStyle = "#fff"; c.lineWidth = 7; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(l - 24, top); c.lineTo(p.x, top - 80); c.lineTo(l + p.w + 24, top); c.stroke();
    for (let x = l - 12; x <= l + p.w + 8; x += 18) oval(c, x + 4, top + 3, 10, 9, "#fff");
    ["#ff5d73", "#5ed39a", "#ffd45e", "#6fc4ff"].forEach((col, i) => oval(c, p.x - 33 + i * 22, top - 26, 7, 7, col));
    for (const x of [l + 7, l + p.w - 7]) { rect(c, x - 6, top + 8, 12, p.y - top - 8, "#fff"); for (let y = top + 14; y < p.y - 8; y += 16) poly(c, [[x - 6, y], [x + 6, y - 6], [x + 6, y + 2], [x - 6, y + 8]], "#e8435a"); }
    windows(c, p, p.y - 46, "#ffe3f0"); door(c, p, "#fff", "#e8658a");
    return top - 80;
  }

  function tree(c, theme, x, y, s, pine) {
    if (theme === "candy" && (x + y) % 2 < 1) { // lollipop
      oval(c, x, y, 26 * s, 8 * s, "#0003"); rect(c, x - 4, y - 66, 8, 66, "#fff");
      const col = ["#ff6f91", "#6fc4ff", "#8edc7a", "#c58ae8"][Math.floor(x + y) % 4];
      oval(c, x, y - 86, 32, 32, col);
      c.strokeStyle = "#ffffffcc"; c.lineWidth = 6; c.beginPath(); for (let i = 0; i < 70; i++) { const a = i * .22, d = i * .4; c.lineTo(x + Math.cos(a) * d, y - 86 + Math.sin(a) * d); } c.stroke();
      return true;
    }
    return false;
  }

  function lamp(c, theme, x, y) {
    if (theme === "candy") { rect(c, x - 4, y - 70, 8, 70, "#fff"); for (let i = 0; i < 5; i++) rect(c, x - 4, y - 66 + i * 14, 8, 6, "#e8435a"); }
    else rect(c, x - 3, y - 70, 6, 70, theme === "ember" ? "#5a3a28" : "#33415c");
    const col = { frost: ["#9fe4ff", "#e6f9ff"], ember: ["#ff9a3c", "#ffd08a"], aurora: ["#7dffc4", "#d6ffee"], candy: ["#ff9ec8", "#ffe0ee"] }[theme];
    glow(c, x, y - 76, 46, col[0] + "88"); oval(c, x, y - 76, 9, 11, col[1]);
  }

  // flat things on the ground, drawn under everyone
  function ground(c, theme, paths) {
    if (theme === "frost") for (const [x, y] of [[260, 380], [1420, 620], [520, 1270], [1120, 1270]]) { oval(c, x, y, 90, 34, "#a9dcf4"); oval(c, x - 20, y - 6, 34, 6, "#ffffffaa"); }
    if (theme === "ember") for (let i = 0; i < 26; i++) { const x = 120 + (i * 397) % 1360, y = 240 + (i * 263) % 1050; oval(c, x, y, 13, 7, "#8a5433"); oval(c, x, y - 3, 9, 5, "#d9a873"); }
    if (theme === "aurora") for (const [x, y] of [[200, 560], [1420, 900], [500, 250], [1080, 240]]) { poly(c, [[x - 130, y + 30], [x - 20, y - 55], [x + 40, y - 10], [x + 70, y - 40], [x + 150, y + 30]], "#b6dcd8"); poly(c, [[x - 48, y - 34], [x - 20, y - 55], [x + 6, y - 36]], "#fff"); }
    if (theme === "candy") paths.forEach(([x, y], i) => { const col = ["#ff5d73", "#5ed39a", "#ffd45e", "#6fc4ff", "#c58ae8"][i % 5]; oval(c, x, y, 10, 6, col); oval(c, x, y - 4, 7, 6, col); oval(c, x - 2, y - 7, 2, 2, "#ffffffaa"); });
  }

  // the one thing only this village has. p.x,p.y = bottom middle
  function special(c, theme, p, t) {
    oval(c, p.x, p.y, 95, 18, "#0003");
    if (theme === "frost") {
      for (const [dx, w, h] of [[-58, 34, 88], [58, 34, 88], [-24, 30, 118], [24, 30, 118], [0, 36, 150]]) { rect(c, p.x + dx - w / 2, p.y - h, w, h, "#9bd4f2"); rect(c, p.x + dx - w / 2, p.y - h, 8, h, "#d9f4ff"); poly(c, [[p.x + dx - w / 2 - 4, p.y - h], [p.x + dx, p.y - h - 46], [p.x + dx + w / 2 + 4, p.y - h]], "#4f97d4"); oval(c, p.x + dx, p.y - h + 22, 6, 10, "#fff7c8"); }
      door(c, p, "#eafaff", "#2f6c9e");
      return p.y - 200;
    }
    if (theme === "ember") {
      for (const dx of [-70, 70]) { c.fillStyle = "#8a5433"; c.beginPath(); c.roundRect(p.x + dx - 26, p.y - 22, 52, 18, 9); c.fill(); }
      glow(c, p.x, p.y - 34, 110, "#ff9a3c66");
      c.strokeStyle = "#5e3a22"; c.lineWidth = 11; c.lineCap = "round"; c.beginPath(); c.moveTo(p.x - 30, p.y - 4); c.lineTo(p.x + 22, p.y - 18); c.moveTo(p.x + 30, p.y - 4); c.lineTo(p.x - 22, p.y - 18); c.stroke();
      for (const [col, k] of [["#ff5b2e", 1], ["#ff9a2e", .7], ["#ffe066", .42]]) { const f = Math.sin(t / 90 + k * 9) * 7; poly(c, [[p.x - 24 * k, p.y - 12], [p.x - 10 * k, p.y - 46 * k], [p.x + f * k, p.y - 14 - 72 * k], [p.x + 12 * k, p.y - 40 * k], [p.x + 24 * k, p.y - 12]], col); }
      return p.y - 100;
    }
    if (theme === "aurora") {
      oval(c, p.x, p.y - 8, 70, 18, "#31566a");
      c.strokeStyle = "#3a2c22"; c.lineWidth = 5; for (const dx of [-24, 0, 24]) { c.beginPath(); c.moveTo(p.x, p.y - 56); c.lineTo(p.x + dx, p.y - 8); c.stroke(); }
      c.save(); c.translate(p.x, p.y - 62); c.rotate(-.55); rect(c, -36, -10, 66, 20, "#c9a04a"); rect(c, 28, -14, 16, 28, "#8a6a2a"); oval(c, 44, 0, 4, 13, "#bfe9ff"); c.restore();
      return p.y - 110;
    }
    rect(c, p.x - 68, p.y - 52, 136, 52, "#fff");
    for (let i = 0; i < 6; i++) { poly(c, [[p.x - 78 + i * 26, p.y - 108], [p.x - 52 + i * 26, p.y - 108], [p.x - 56 + i * 26, p.y - 88], [p.x - 74 + i * 26, p.y - 88]], i % 2 ? "#fff" : "#ff6f91"); }
    for (const dx of [-70, 70]) rect(c, p.x + dx - 4, p.y - 92, 8, 92, "#e8435a");
    ["#ff5d73", "#5ed39a", "#ffd45e", "#6fc4ff", "#c58ae8"].forEach((col, i) => { rect(c, p.x - 47 + i * 23, p.y - 66, 3, 16, "#fff6"); oval(c, p.x - 45 + i * 23, p.y - 68, 9, 9, col); });
    return p.y - 112;
  }

  // drawn over the screen: northern lights
  function sky(c, theme, w, h, t) {
    if (theme !== "aurora") return;
    [["#4dffb0", .12], ["#5cd0ff", .2], ["#b98cff", .27]].forEach(([col, base], i) => {
      const g = c.createLinearGradient(0, h * (base - .12), 0, h * (base + .14)); g.addColorStop(0, col + "00"); g.addColorStop(.5, col + "55"); g.addColorStop(1, col + "00");
      c.fillStyle = g; c.beginPath();
      for (let x = 0; x <= w + 40; x += 40) c.lineTo(x, h * (base - .1) + Math.sin(x / 190 + t / 1900 + i * 2) * 36);
      for (let x = w + 40; x >= 0; x -= 40) c.lineTo(x, h * (base + .1) + Math.sin(x / 140 + t / 1500 + i) * 30);
      c.fill();
    });
  }
  window.themes = { SPECIAL, building, tree, lamp, ground, special, sky };
})();
