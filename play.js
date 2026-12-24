// Rolling your own snowman and snowball fights.
(() => {
  const oval = (c, x, y, rx, ry, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const NEED = [24, 19, 14]; // radius of the bottom, middle and head balls
  let patches = [], next = 0, roll = null, fight = null;
  let on = { roll() {}, rolled() {}, fight() {}, over() {} };

  // k = frames. api: {me, facing, free(x,y)}
  function update(k, api) {
    const { me, facing } = api, speed = Math.hypot(me.vx, me.vy);
    next -= k;
    if (next <= 0 && patches.length < (roll ? 14 : 7)) { // falling snow settles into drifts
      const close = roll && Math.random() < .7;
      const x = close ? me.x + (Math.random() - .5) * 480 : 100 + Math.random() * 1400, y = close ? me.y + (Math.random() - .5) * 340 : 180 + Math.random() * 1150;
      if (api.free(x, y) && Math.hypot(x - me.x, y - me.y) > 60) patches.push({ x, y, r: 6, max: 24 + Math.random() * 14 });
      next = roll ? 12 : 90;
    }
    for (const p of patches) p.r = Math.min(p.max, p.r + .12 * k);
    if (roll) {
      const b = roll.ball, want = NEED[roll.stack.length];
      b.x = me.x + facing.x * (18 + b.r); b.y = me.y + facing.y * (12 + b.r * .5);
      if (speed > 1 && b.r < want) {
        const drift = patches.find(p => Math.hypot(p.x - b.x, p.y - b.y) < p.r + b.r);
        if (drift) drift.r -= .5 * k;
        b.r = Math.min(want, b.r + (drift ? .22 : .035) * k); b.spin += speed * k / b.r;
        patches = patches.filter(p => p.r > 4);
        on.roll(roll.stack.length, (b.r - 7) / (want - 7));
      }
      if (b.r >= want) {
        roll.stack.push(want); snow.puff(b.x, b.y, 10, 14);
        if (roll.stack.length === 3) { const spot = { x: Math.round(Math.min(1530, Math.max(70, b.x))), y: Math.round(Math.min(1350, Math.max(140, b.y))) }; roll = null; on.rolled(spot); }
        else { if (!roll.base) roll.base = { x: b.x, y: b.y }; roll.ball = { r: 7, spin: 0, x: b.x, y: b.y }; on.roll(roll.stack.length, 0); }
      }
    }
    if (fight) updateFight(k, api);
  }

  function updateFight(k, { me, free }) {
    const f = fight.foe;
    fight.think -= k; fight.shot -= k; fight.hurt -= k;
    if (fight.think <= 0) { // pick a new place to run to, at throwing distance
      const a = Math.random() * 6.283, d = 160 + Math.random() * 130;
      const x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d * .7;
      if (free(x, y)) fight.to = { x, y };
      fight.think = 45 + Math.random() * 50;
    }
    if (fight.to) {
      const dx = fight.to.x - f.x, dy = fight.to.y - f.y, d = Math.hypot(dx, dy);
      const nx = f.x + dx / (d || 1) * 2.4 * k, ny = f.y + dy / (d || 1) * 2.4 * k;
      f.moving = d > 6 && free(nx, ny);
      if (f.moving) { f.x = nx; f.y = ny; f.phase += .45 * k; } else fight.to = null;
    }
    if (fight.shot <= 0) {
      fight.shot = 80 + Math.random() * 50; f.hello = 14;
      snow.throwBall(f, { x: me.x + (Math.random() - .5) * 40, y: me.y + (Math.random() - .5) * 30, z: 35 }, true);
    }
  }
  function score(who) {
    if (!fight) return;
    fight[who]++;
    if (who === "them") fight.hurt = 40;
    on.fight(fight.you, fight.them, fight.foe.name);
    if (fight.you >= 5 || fight.them >= 5) { const result = fight.you >= 5, name = fight.foe.name; stopFight(); on.over(result, name); }
  }
  function startFight(foe) {
    roll = null;
    fight = { foe, you: 0, them: 0, think: 0, shot: 90, hurt: 0, to: null };
    foe.fighting = true; foe.words = "Catch this!"; foe.hello = 90;
    on.fight(0, 0, foe.name);
  }
  function stopFight() { if (fight) { fight.foe.fighting = false; fight.foe.to = null; fight.foe.hello = 0; fight = null; } }

  const drawPatches = c => patches.forEach(p => { oval(c, p.x, p.y + 3, p.r * 1.25, p.r * .55, "#8fadcc55"); oval(c, p.x, p.y, p.r * 1.15, p.r * .5, "#fbfdff"); oval(c, p.x - p.r * .3, p.y - p.r * .12, p.r * .55, p.r * .24, "#fff"); });
  function drawables(c) {
    if (!roll) return [];
    const list = [{ y: roll.ball.y, draw: () => { oval(c, roll.ball.x, roll.ball.y, roll.ball.r * 1.1, roll.ball.r * .35, "#0003"); snow.ball(c, roll.ball.x, roll.ball.y - roll.ball.r * .85, roll.ball.r, roll.ball.spin); } }];
    if (roll.base) list.push({ y: roll.base.y, draw: () => { let y = roll.base.y; oval(c, roll.base.x, y, 30, 9, "#0003"); roll.stack.forEach(r => { snow.ball(c, roll.base.x, y - r * .9, r); y -= r * 1.55; }); } });
    return list;
  }
  window.play = {
    update, drawPatches, drawables, score, startFight, stopFight,
    on(h) { on = h; },
    startRoll(me) { stopFight(); roll = { ball: { r: 7, spin: 0, x: me.x, y: me.y }, stack: [], base: null }; next = 0; on.roll(0, 0); },
    stopRoll() { roll = null; },
    rolling: () => !!roll, fighting: () => !!fight, hurt: () => fight && fight.hurt > 0, patches: () => patches,
    reset() { stopFight(); roll = null; patches = []; next = 0; }
  };
})();
