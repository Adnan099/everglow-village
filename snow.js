// Snowmen and snow physics. Each thing has a ground position (x, y) and a height z, with gravity.
(() => {
  const TAU = Math.PI * 2, G = .42;
  const HATS = ["top", "santa", "beanie", "bucket", "none"], SCARVES = ["#d9433f", "#2f8f5b", "#3b6fd4", "#e8a91f", "#c255a8"];
  const HANDS = ["twig", "mitten"], SIZES = ["small", "medium", "big"], SCALE = { small: .75, medium: 1, big: 1.3 };
  const pick = (v, list, d) => list.includes(v) ? v : d;
  // Saved designs come from other players, so every value is checked.
  const clean = d => ({ hat: pick(d?.hat, HATS, "top"), scarf: pick(d?.scarf, SCARVES, SCARVES[0]), hands: pick(d?.hands, HANDS, "twig"),
    size: pick(d?.size, SIZES, "medium"), name: String(d?.name ?? "").slice(0, 16) });

  const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
  const line = (c, pts, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  function ball(c, x, y, r, angle = 0) {
    const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.1);
    g.addColorStop(0, "#fff"); g.addColorStop(.65, "#eef5ff"); g.addColorStop(1, "#b7cde6");
    oval(c, x, y, r, r * .96, g);
    for (let i = 0; i < 3; i++) oval(c, x + Math.cos(angle + i * 2.1) * r * .55, y + Math.sin(angle + i * 2.1) * r * .55, r * .08, r * .06, "#bfd3ea");
  }
  function hat(c, kind, x, y, r) { // x,y = where the hat sits
    if (kind === "top") { c.fillStyle = "#222b3d"; c.fillRect(x - r * 1.1, y - 3, r * 2.2, 6); c.fillRect(x - r * .7, y - r * 1.3, r * 1.4, r * 1.3); c.fillStyle = "#d9433f"; c.fillRect(x - r * .7, y - r * .45, r * 1.4, r * .3); }
    if (kind === "santa") { c.fillStyle = "#d9433f"; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y - r * 2.1, x + r * 1.35, y - r * .5); c.lineTo(x + r, y); c.fill(); line(c, [[x - r, y], [x + r, y]], "#fff", r * .42); oval(c, x + r * 1.35, y - r * .5, r * .28, r * .28, "#fff"); }
    if (kind === "beanie") { c.fillStyle = "#3b6fd4"; c.beginPath(); c.arc(x, y + 1, r * .95, Math.PI, TAU); c.fill(); line(c, [[x - r * .9, y], [x + r * .9, y]], "#cfe0ff", r * .3); oval(c, x, y - r, r * .3, r * .3, "#fff"); }
    if (kind === "bucket") { c.fillStyle = "#8e9bab"; c.beginPath(); c.moveTo(x - r, y + 2); c.lineTo(x - r * .65, y - r * 1.1); c.lineTo(x + r * .65, y - r * 1.1); c.lineTo(x + r, y + 2); c.fill(); line(c, [[x - r, y], [x + r, y]], "#5f6b7a", 3); }
  }
  function hand(c, kind, x, y, side, s, color) {
    if (kind === "mitten") { oval(c, x + side * 3 * s, y - 2 * s, 7 * s, 8 * s, color); oval(c, x - side * 3 * s, y - 6 * s, 3 * s, 5 * s, color, -side * .5); line(c, [[x - side * 4 * s, y + 2 * s], [x, y + 6 * s]], "#fff", 5 * s); return; }
    for (const [dx, dy] of [[10, -9], [13, -1], [9, 7], [1, -11]]) line(c, [[x, y], [x + side * dx * s, y + dy * s]], "#6b452b", 2.4 * s); // four twig fingers
  }
  function arm(c, d, x, y, side, s, lift) {
    const hx = x + side * 46 * s, hy = y - (14 + lift) * s;
    line(c, [[x + side * 18 * s, y], [x + side * 33 * s, y - 2 * s - lift * s * .4], [hx, hy]], "#6b452b", 4 * s);
    hand(c, d.hands, hx, hy, side, s, d.scarf);
  }

  // hp: 3 whole, 2 lost hat and arms, 1 lost head, 0 rubble
  function drawSnowman(c, m, t = 0) {
    const d = m.d, s = SCALE[d.size] * (m.grow ?? 1), x = m.x, y = m.y;
    if (s < .02) return;
    oval(c, x, y, 36 * s, 11 * s, "#0003");
    if (m.hp === 0) { for (const [dx, r] of [[-19, 13], [16, 15], [0, 20]]) oval(c, x + dx * s, y - r * s * .35, r * s, r * s * .55, "#eef5ff"); return; }
    const lean = Math.sin(t / 45) * (m.wobble || 0), baseY = y - 27 * s, midY = y - 65 * s, headY = y - 97 * s;
    ball(c, x, baseY, 29 * s);
    if (m.hp === 1) { ball(c, x + lean, midY, 21 * s); return; }
    if (m.hp === 3) { const wave = m.wave ? 18 + Math.sin(t / 130) * 9 : 0; arm(c, d, x + lean, midY, -1, s, 0); arm(c, d, x + lean, midY, 1, s, wave); }
    ball(c, x + lean, midY, 21 * s);
    for (const dy of [-7, 2, 11]) oval(c, x + lean, midY + dy * s, 2.6 * s, 2.6 * s, "#2a3040");
    const hx = x + lean * 1.8;
    ball(c, hx, headY, 16 * s);
    line(c, [[hx - 13 * s, headY + 13 * s], [hx + 13 * s, headY + 13 * s]], d.scarf, 7 * s);
    line(c, [[hx + 9 * s, headY + 13 * s], [hx + 13 * s + Math.sin(t / 300) * 2, headY + 31 * s]], d.scarf, 6 * s);
    for (const side of [-1, 1]) oval(c, hx + side * 5.5 * s, headY - 4 * s, 2.4 * s, 2.4 * s, "#222");
    c.fillStyle = "#ef8b2c"; c.beginPath(); c.moveTo(hx, headY - s); c.lineTo(hx + 21 * s, headY + 4 * s); c.lineTo(hx, headY + 4 * s); c.fill();
    for (let i = -2; i <= 2; i++) oval(c, hx + i * 3 * s, headY + (8.5 - Math.abs(i)) * s, 1.3 * s, 1.3 * s, "#333");
    if (m.hp === 3) hat(c, d.hat, hx, headY - 12 * s, 14 * s);
  }

  let men = [], bits = [], balls = [], damageListener = () => {};
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function bit(o) { bits.push(Object.assign({ vx: 0, vy: 0, vz: 0, a: 0, va: (Math.random() - .5) * .3, life: 600, bounce: .35 }, o)); if (bits.length > 320) bits.splice(0, bits.length - 320); }
  function puff(x, y, z, n, vx = 0, vy = 0) {
    for (let i = 0; i < (calm ? n / 3 : n); i++) bit({ kind: "chunk", x, y, z, r: 2 + Math.random() * 4.5, vx: vx * .5 + (Math.random() - .5) * 4, vy: vy * .5 + (Math.random() - .5) * 2.5, vz: Math.random() * 4.5, life: 160 + Math.random() * 200 });
  }

  // (vx, vy) is the direction and strength of the blow
  function hit(m, vx, vy) {
    if (m.hp === 0 || m.cool > 0) return false;
    const s = SCALE[m.d.size], y = m.y;
    m.hp--; m.cool = 30; m.wobble = 7;
    if (m.persistent) damageListener(m.id, m.hp);
    else m.timer = 1100; // local-only and preset snowmen keep their temporary repair effect
    const toss = (o) => bit({ x: m.x, y: y + 1, vx: vx * .7 + (Math.random() - .5) * 3, vy: vy * .5 + (Math.random() - .5) * 2, ...o });
    if (m.hp === 2) {
      if (m.d.hat !== "none") toss({ kind: "hat", hat: m.d.hat, z: 112 * s, vz: 4, r: 14 * s });
      for (const side of [-1, 1]) toss({ kind: "stick", hands: m.d.hands, color: m.d.scarf, side, s, z: 68 * s, vz: 2.5, r: 4, vx: vx * .5 + side * 2 });
      puff(m.x, y, 75 * s, 12, vx, vy);
    } else if (m.hp === 1) {
      toss({ kind: "ball", z: 97 * s, r: 16 * s, vz: 3, hardness: 7.5 });
      toss({ kind: "stick", carrot: true, s, z: 97 * s, vz: 3, r: 3, side: 1 });
      puff(m.x, y, 85 * s, 14, vx, vy);
    } else {
      toss({ kind: "ball", z: 65 * s, r: 21 * s, vz: 2, hardness: 6 });
      toss({ kind: "ball", z: 27 * s, r: 24 * s, vz: 1, hardness: 9, vx: vx * .9, vy: vy * .7 });
      puff(m.x, y, 40 * s, 40, vx, vy);
    }
    return true;
  }

  function throwBall(from, to, foe = false) {
    const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy), n = Math.max(12, Math.min(45, dist / 11));
    const z0 = 45, z1 = to.z ?? 45;
    balls.push({ foe, x: from.x, y: from.y, z: z0, vx: dx / n, vy: dy / n, vz: (z1 - z0) / n + G * (n - 1) / 2 });
  }

  // k = frames elapsed (1 = 60fps). walls(x,y) says whether a building is there.
  function update(k, walls, targets, onHit, player, onPlayerHit) {
    const steps = Math.max(1, Math.round(k)), h = k / steps;
    for (let n = 0; n < steps; n++) {
      for (const b of balls) {
        b.vz -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
        if (b.foe && player && Math.abs(b.x - player.x) < 17 && Math.abs(b.y - player.y) < 15 && b.z < 70) { onPlayerHit(); b.dead = true; }
        const m = !b.foe && men.find(m => m.hp > 0 && Math.abs(b.x - m.x) < 27 * SCALE[m.d.size] && Math.abs(b.y - m.y) < 22 && b.z < (m.hp === 1 ? 90 : 118) * SCALE[m.d.size]);
        const who = !b.foe && !m && targets.find(p => Math.abs(b.x - p.x) < 18 && Math.abs(b.y - p.y) < 16 && b.z < 70);
        if (m) { hit(m, b.vx * .45, b.vy * .45); b.dead = true; }
        if (who) { onHit(who); b.dead = true; }
        if (b.z <= 0 || walls(b.x, b.y)) b.dead = true;
        if (b.dead) puff(b.x, b.y, Math.max(2, b.z), 9, b.vx * .3, b.vy * .3);
      }
      balls = balls.filter(b => !b.dead);
      for (const p of bits) {
        p.life -= h;
        p.vz -= G * h;
        const nx = p.x + p.vx * h, ny = p.y + p.vy * h;
        if (walls(nx, p.y)) p.vx *= -.4; else p.x = nx;
        if (walls(p.x, ny)) p.vy *= -.4; else p.y = ny;
        p.z += p.vz * h;
        const floor = p.kind === "ball" ? p.r : p.kind === "chunk" ? p.r * .5 : 3;
        if (p.z <= floor) {
          p.z = floor;
          if (p.kind === "ball" && -p.vz > p.hardness) { puff(p.x, p.y, floor, 16, p.vx, p.vy); p.r *= .62; p.hardness += 2; } // a hard landing splits it
          p.vz = -p.vz > 1.2 ? -p.vz * p.bounce : 0;
          const friction = Math.pow(p.kind === "ball" ? .965 : .84, h); // round things keep rolling
          p.vx *= friction; p.vy *= friction; p.va *= friction;
        }
        p.a += (p.kind === "ball" ? p.vx / Math.max(6, p.r) : p.va) * h;
      }
      bits = bits.filter(p => p.life > 0);
    }
    for (const m of men) {
      m.cool = Math.max(0, (m.cool || 0) - k); m.wobble = (m.wobble || 0) * Math.pow(.92, k);
      if (m.hp < 3 && !m.persistent) { m.timer -= k; if (m.timer <= 0) { m.hp = 3; m.grow = 0; puff(m.x, m.y, 20, 10); } }
      if (m.grow !== undefined && m.grow < 1) m.grow = Math.min(1, m.grow + .025 * k);
    }
  }

  function drawBit(c, p) {
    c.save(); c.globalAlpha = Math.min(1, p.life / 60);
    const y = p.y - p.z;
    oval(c, p.x, p.y, p.r, p.r * .35, "#0002");
    if (p.kind === "chunk") oval(c, p.x, y, p.r, p.r * .85, "#f6faff");
    else if (p.kind === "ball") ball(c, p.x, y, p.r, p.a);
    else {
      c.translate(p.x, y); c.rotate(p.a);
      if (p.kind === "hat") hat(c, p.hat, 0, p.r * .5, p.r);
      else if (p.carrot) { c.fillStyle = "#ef8b2c"; c.beginPath(); c.moveTo(-10, -4); c.lineTo(12, 0); c.lineTo(-10, 4); c.fill(); }
      else { line(c, [[-14 * p.side * p.s, 0], [14 * p.side * p.s, 0]], "#6b452b", 4 * p.s); hand(c, p.hands, 14 * p.side * p.s, 0, p.side, p.s, p.color); }
    }
    c.restore();
  }

  window.snow = {
    HATS, SCARVES, HANDS, SIZES, SCALE, clean, drawSnowman, throwBall, update, hit, puff,
    // things to add to the back-to-front drawing list
    drawables: (c, t) => [
      ...men.map(m => ({ y: m.y, draw: () => { drawSnowman(c, m, t); if (m.d.name && m.hp === 3) { c.font = "600 13px Fredoka, system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#10233d"; c.fillText(m.d.name, m.x, m.y + 17); } } })),
      ...bits.map(p => ({ y: p.y, draw: () => drawBit(c, p) })),
      ...balls.map(b => ({ y: b.y, draw: () => { oval(c, b.x, b.y, 6, 2.5, "#0003"); ball(c, b.x, b.y - b.z, 7); } }))
    ],
    men: () => men, ball,
    remove(id) { const m = men.find(m => m.id === id); if (m) { puff(m.x, m.y, 40, 30); men = men.filter(x => x !== m); } },
    reset() { men = []; bits = []; balls = []; },
    // keeps the state of snowmen already standing, so a refresh does not repair them mid-fall
    setMen(list) { men = list.map(n => {
      const old = men.find(m => m.id === n.id);
      if (old) {
        old.x = n.x; old.y = n.y; old.d = clean(n.design);
        if (n.hp !== undefined && n.hp !== null) { old.hp = Math.max(0, Math.min(3, Number(n.hp) || 0)); old.persistent = true; old.timer = 0; }
        return old;
      }
      return { id: n.id, x: n.x, y: n.y, d: clean(n.design), hp: Math.max(0, Math.min(3, Number(n.hp ?? 3))), persistent: n.hp !== undefined && n.hp !== null };
    }); },
    setHp(id, hp) { const m = men.find(m => m.id === id); if (m) { m.hp = Math.max(0, Math.min(3, Number(hp) || 0)); m.persistent = true; m.timer = 0; } },
    onDamage(fn) { damageListener = typeof fn === "function" ? fn : () => {}; },
    add(n, grow) { const m = { id: n.id, x: n.x, y: n.y, d: clean(n.design), hp: Math.max(0, Math.min(3, Number(n.hp ?? 3))), persistent: n.hp !== undefined || /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(String(n.id)), grow }; men.push(m); return m; }
  };
})();
