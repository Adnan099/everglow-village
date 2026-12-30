// Flying reindeer and the snowflakes you can collect.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2, W = 1600;
  const fliers = [
    { y: 430, speed: 2.1, x: 200, dir: 1, sleigh: true },
    { y: 820, speed: 1.5, x: 1300, dir: -1 },
    { y: 1180, speed: 1.8, x: 600, dir: 1 }
  ];
  let flakes = [], trail = [], next = 0;

  function crystal(c, x, y, r, angle) {
    const g = c.createRadialGradient(x, y, 0, x, y, r * 1.9);
    g.addColorStop(0, "#7fdcffcc"); g.addColorStop(1, "#7fdcff00");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.9, 0, TAU); c.fill();
    c.lineCap = "round";
    for (const [color, width] of [["#1f6fb5", r * .3], ["#eafaff", r * .13]]) { // dark edge so it shows on snow
      c.strokeStyle = color; c.lineWidth = width; c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = angle + i * TAU / 6, at = d => [x + Math.cos(a) * d, y + Math.sin(a) * d];
        c.moveTo(x, y); c.lineTo(...at(r));
        for (const side of [-1, 1]) { const [bx, by] = at(r * .55); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + side * .8) * r * .38, by + Math.sin(a + side * .8) * r * .38); }
      }
      c.stroke();
    }
  }

  // k = frames elapsed. free(x,y) says whether someone can stand there. Returns how many flakes were picked up.
  function update(k, me, free, playing) {
    for (const f of fliers) {
      if (calm) continue;
      f.x += f.speed * f.dir * k;
      if (f.x > W + 350) f.dir = -1; else if (f.x < -350) f.dir = 1;
      if (Math.random() < .35 * k) trail.push({ x: f.x - f.dir * (f.sleigh ? 120 : 30) + Math.random() * 14, y: f.y - 30 + Math.random() * 14, life: 55 });
    }
    trail.forEach(p => { p.life -= k; p.y += .5 * k; }); trail = trail.filter(p => p.life > 0);
    let got = 0;
    next -= k;
    if (next <= 0 && flakes.length < 14) { // half appear near the player, half anywhere in the village
      const near = Math.random() < .5;
      const x = near ? me.x + (Math.random() - .5) * 600 : 90 + Math.random() * 1420;
      const y = near ? me.y + (Math.random() - .5) * 420 : 160 + Math.random() * 1170;
      if (free(x, y) && Math.hypot(x - me.x, y - me.y) > 70) { flakes.push({ x, y, age: 0, life: 1500 }); next = 25 + Math.random() * 45; }
    }
    flakes = flakes.filter(f => {
      f.age += k; f.life -= k;
      if (playing && Math.hypot(f.x - me.x, f.y - me.y) < 36) { got++; for (let i = 0; i < 12; i++) trail.push({ x: f.x + Math.cos(i / 12 * TAU) * 24, y: f.y - 24 + Math.sin(i / 12 * TAU) * 24, life: 35 }); return false; }
      return f.life > 0;
    });
    return got;
  }

  const drawFlakes = (c, t) => flakes.map(f => ({ y: f.y, draw: () => {
    const pop = Math.min(1, f.age / 18), size = 13 * pop * (1 + Math.sin(pop * Math.PI) * .6); // springs into view
    if (f.life < 180 && Math.floor(f.life / 12) % 2) return; // blinks before melting
    c.fillStyle = "#0002"; c.beginPath(); c.ellipse(f.x, f.y, 10, 4, 0, 0, TAU); c.fill();
    crystal(c, f.x, f.y - 26 - Math.sin(t / 350 + f.x) * 4, size, t / 1400 + f.x);
  } }));

  function drawSky(c, t) {
    for (const p of trail) { c.fillStyle = `rgba(255,226,130,${Math.min(1, p.life / 35)})`; c.beginPath(); c.arc(p.x, p.y, 2.6, 0, TAU); c.fill(); }
    for (const f of fliers) {
      const y = f.y + Math.sin(t / 500 + f.speed * 9) * 18;
      c.fillStyle = "#0a173022"; c.beginPath(); c.ellipse(f.x, y + 150, 30, 8, 0, 0, TAU); c.fill(); // shadow on the ground far below
      const deer = x => characters.reindeer(c, { x, y, t, dir: f.dir, moving: true, fly: true, phase: t / 120 + x });
      if (f.sleigh) {
        const sx = f.x - f.dir * 105;
        c.strokeStyle = "#8a5739"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(sx, y - 24); c.lineTo(f.x + f.dir * 18, y - 40); c.stroke();
        characters.person(c, { x: sx - f.dir * 4, y: y - 2, t, coat: "#cf3438", hat: "#cf3438", beard: true, mitts: "#2a2f3d", wave: true, scale: .8 });
        c.fillStyle = "#b02a30"; c.beginPath(); c.roundRect(sx - 34, y - 30, 68, 28, [4, 4, 18, 18]); c.fill();
        c.strokeStyle = "#ffd66b"; c.lineWidth = 4; c.beginPath(); c.moveTo(sx - 38, y + 6); c.lineTo(sx + 38, y + 6); c.quadraticCurveTo(sx + f.dir * 54, y + 2, sx + f.dir * 44, y - 10); c.stroke();
        deer(f.x - f.dir * 36);
      }
      deer(f.x + f.dir * (f.sleigh ? 28 : 0));
    }
  }

  window.magic = { fliers, update, drawFlakes, drawSky, crystal, reset() { flakes = []; trail = []; next = 0; }, count: () => flakes.length, list: () => flakes };
})();
