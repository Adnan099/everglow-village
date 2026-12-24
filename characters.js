// Village people and animals, drawn with canvas shapes. Arms are jointed and end in mittens with thumbs.
(() => {
  const TAU = Math.PI * 2;
  const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
  const line = (c, pts, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const poly = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };

  function mitten(c, x, y, color, side) {
    oval(c, x, y, 4.6, 5.6, color);
    oval(c, x - side * 4.2, y - 2, 2, 3.2, color, side * .7); // thumb points inwards
  }

  // o: {x, y, coat, pants, hat, hatStyle, skin, hair, scarf, mitts, scale, phase, moving, wave, cheer, beard, glasses, book}
  function person(c, o) {
    const t = o.t || 0, s = o.scale || 1;
    const swing = o.moving ? Math.sin(o.phase || 0) : 0;
    const bob = o.moving ? Math.abs(Math.cos(o.phase || 0)) * 2 : Math.sin(t / 600 + o.x) * .7;
    c.save(); c.translate(o.x, o.y); c.scale(s, s);
    oval(c, 0, 0, 19, 7, "#0004");
    for (const side of [-1, 1]) {
      const lift = Math.max(0, swing * side) * 5, fx = side * 6 + swing * side * 3;
      line(c, [[side * 5, -18], [fx, -4 - lift]], o.pants || "#33415c", 7);
      oval(c, fx + side * 2, -3 - lift, 6.5, 4, "#3b2418");
    }
    c.translate(0, -bob);
    if (o.cape) poly(c, [[-12, -41], [12, -41], [24 + Math.sin(t / 350) * 3, -6], [-24 + Math.sin(t / 350) * 3, -6]], o.cape);
    // arms: shoulder > elbow > hand
    const arm = side => {
      let elbow = [side * 19, -28 + swing * side * 3], hand = [side * 20, -17 + swing * side * 8];
      if (o.wave && side === 1) { elbow = [23, -38]; hand = [25 + Math.sin(t / 110) * 6, -54]; }
      if (o.cheer) { elbow = [side * 22, -41]; hand = [side * 19 + Math.sin(t / 90) * 3, -56]; }
      if (o.throwing && side === 1) { elbow = [21, -44]; hand = [27, -56]; }
      if (o.book) { elbow = [side * 17, -27]; hand = [side * 9, -29]; }
      line(c, [[side * 11, -37], elbow, hand], o.coat, 7.5);
      line(c, [[hand[0], hand[1]], [hand[0], hand[1]]], "#fff", 9); // cuff
      mitten(c, hand[0], hand[1] + (hand[1] < -40 ? -3 : 3), o.mitts || "#2f7d5b", side);
    };
    if (!o.book) { arm(-1); arm(1); }
    poly(c, [[-11, -42], [11, -42], [16, -15], [-16, -15]], o.coat);
    line(c, [[-15, -16], [15, -16]], "#fff", 4);
    for (const by of [-32, -24]) oval(c, 0, by, 1.8, 1.8, "#ffd66b");
    if (o.book) { arm(-1); arm(1); poly(c, [[-10, -37], [0, -33], [10, -37], [10, -25], [0, -21], [-10, -25]], "#fff6dc"); line(c, [[0, -33], [0, -21]], "#8a5739", 1.5); }
    if (o.hair) oval(c, 0, -51, 15, 15, o.hair);
    oval(c, 0, -53, 12.5, 12.5, o.skin || "#f3c9a4");
    const blink = Math.sin(t / 900 + o.x) > .985 ? .3 : 2;
    for (const side of [-1, 1]) { oval(c, side * 4.3, -54, 1.8, blink, "#222"); oval(c, side * 7.5, -49.5, 2.6, 1.8, "#f0737355"); }
    if (o.beard) { oval(c, 0, -44, 11, 9, "#fff"); oval(c, -4, -48.5, 5, 2.6, "#fff"); oval(c, 4, -48.5, 5, 2.6, "#fff"); }
    else { c.strokeStyle = "#8a3b32"; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -50, 3.5, .3, Math.PI - .3); c.stroke(); }
    if (o.glasses) { c.strokeStyle = "#5b4a3a"; c.lineWidth = 1.2; for (const side of [-1, 1]) { c.beginPath(); c.arc(side * 4.5, -54, 3.8, 0, TAU); c.stroke(); } }
    if (o.scarf) { line(c, [[-9, -42], [9, -42]], o.scarf, 6); line(c, [[6, -41], [9, -30 + Math.sin(t / 300) * 1.5]], o.scarf, 5); }
    const hat = o.hat || "#2f7d5b";
    if (o.braid) { for (let i = 0; i < 4; i++) oval(c, 12 + i * 1.5, -46 + i * 6, 4.5 - i * .5, 4.5, o.braid); }
    if (o.hatStyle === "crown") { poly(c, [[-10, -63], [-12, -75], [-5, -69], [0, -80], [5, -69], [12, -75], [10, -63]], hat); oval(c, 0, -68, 2, 2.5, "#fff"); }
    else if (o.hatStyle === "chef") { line(c, [[-9, -65], [9, -65]], "#dfe6ef", 7); for (const [hx, r] of [[-8, 7], [8, 7], [0, 9]]) oval(c, hx, -74, r, r, "#fff"); }
    else if (o.hatStyle === "cap") { c.fillStyle = hat; c.beginPath(); c.arc(0, -59, 12.5, Math.PI, TAU); c.fill(); line(c, [[2, -59], [18, -58]], hat, 4); oval(c, 0, -66, 2.5, 2.5, "#ffd66b"); }
    else if (o.hatStyle === "helmet") { c.strokeStyle = "#dfe9f5"; c.lineWidth = 3; c.fillStyle = "#9fd8ff33"; c.beginPath(); c.arc(0, -54, 18, 0, TAU); c.fill(); c.stroke(); oval(c, -8, -63, 3, 5, "#ffffffaa", .7); }
    else if (o.hatStyle === "beanie") { c.fillStyle = hat; c.beginPath(); c.arc(0, -58, 13, Math.PI, TAU); c.fill(); line(c, [[-12, -59], [12, -59]], "#fff", 4); oval(c, 0, -72, 5, 5, "#fff"); }
    else if (o.hatStyle === "ears") { line(c, [[-13, -53], [-11, -65], [0, -68], [11, -65], [13, -53]], hat, 3); oval(c, -13, -53, 4.5, 6, hat); oval(c, 13, -53, 4.5, 6, hat); }
    else { const tip = Math.sin(t / 400 + o.y) * 2; poly(c, [[-13, -61], [3, -83], [13, -61]], hat); poly(c, [[3, -83], [17 + tip, -74], [9, -72]], hat); line(c, [[-13, -61], [13, -61]], "#fff", 5); oval(c, 17 + tip, -73, 4.5, 4.5, "#fff"); }
    c.restore();
  }

  function reindeer(c, o) {
    const t = o.t || 0, step = o.moving ? Math.sin(o.phase) * (o.fly ? 13 : 5) : 0;
    c.save(); c.translate(o.x, o.y); c.scale(o.dir < 0 ? -1 : 1, 1);
    if (!o.fly) oval(c, 0, 0, 30, 8, "#0004");
    [[-18, 1], [-9, -1], [11, -1], [20, 1]].forEach(([lx, d]) => { line(c, [[lx, -24], [lx + step * d, -3]], "#6b452b", 6); oval(c, lx + step * d, -2, 4, 2.6, "#2c1c12"); });
    oval(c, 0, -31, 27, 15, "#9a6a42"); oval(c, 3, -25, 17, 8, "#c79a70"); oval(c, -27, -36, 5, 4, "#f2e3d0");
    line(c, [[18, -36], [27, -53]], "#9a6a42", 13);
    for (const a of [-1, 1]) { const b = 26 + a * 5; line(c, [[b, -64], [b + a * 9, -78], [b + a * 7, -88]], "#d8b98c", 3); line(c, [[b + a * 9, -78], [b + a * 17, -82]], "#d8b98c", 3); }
    oval(c, 30, -57, 13, 10, "#9a6a42", .3); oval(c, 19, -65, 3.5, 7, "#9a6a42", -.8);
    oval(c, 33, -60, 1.8, 1.8, "#222"); oval(c, 42, -55, 4.5, 4.5, "#e8403f");
    line(c, [[20, -42], [30, -45]], "#c62f36", 4); oval(c, 27, -40 + Math.sin(t / 200), 3, 3, "#ffd66b");
    c.restore();
  }

  function penguin(c, o) {
    const rock = o.moving ? Math.sin(o.phase) * .14 : 0;
    c.save(); c.translate(o.x, o.y);
    oval(c, 0, 0, 14, 5, "#0004");
    for (const side of [-1, 1]) oval(c, side * 6, -2, 6, 3, "#ef9b2c");
    c.rotate(rock);
    oval(c, 0, -20, 13, 19, "#24314a"); oval(c, 0, -17, 9, 14, "#fff");
    const flap = o.wave || o.cheer ? Math.sin((o.t || 0) / 90) * .5 - 1.2 : .25;
    for (const side of [-1, 1]) oval(c, side * 14, -22, 4, 11, "#24314a", -side * (flap < 0 ? -flap : flap));
    for (const side of [-1, 1]) { oval(c, side * 4, -30, 3, 3, "#fff"); oval(c, side * 4, -30, 1.6, 1.6, "#111"); }
    poly(c, [[-4, -26], [4, -26], [0, -20]], "#ef9b2c");
    line(c, [[-10, -20], [10, -20]], "#d9433f", 4); line(c, [[7, -20], [10, -11]], "#d9433f", 4);
    c.restore();
  }

  // fox, bunny and polar bear share one body plan with different ears and tails
  function critter(c, o, k) {
    const step = o.moving ? Math.sin(o.phase) * 5 : 0, hop = k.hop && o.moving ? Math.abs(Math.sin(o.phase * .7)) * 12 : 0;
    c.save(); c.translate(o.x, o.y); c.scale((o.dir < 0 ? -1 : 1) * k.size, k.size);
    oval(c, 0, 0, 24, 7, "#0004");
    c.translate(0, -hop);
    [[-13, 1], [-5, -1], [7, -1], [14, 1]].forEach(([lx, d]) => { line(c, [[lx, -15], [lx + step * d, -3]], k.leg, 7); oval(c, lx + step * d + 2, -3, 5, 3, k.leg); });
    if (k.tail === "bushy") { oval(c, -27, -28 + Math.sin((o.t || 0) / 250) * 3, 15, 8, k.fur, -.5); oval(c, -37, -34 + Math.sin((o.t || 0) / 250) * 3, 6, 5, "#fff", -.5); }
    else oval(c, -21, -23, 6, 6, k.belly);
    oval(c, 0, -21, 21, 13, k.fur); oval(c, 4, -16, 13, 7, k.belly);
    for (const [ex, a] of [[11, -.3], [23, .3]]) {
      const long = k.ears === "long", pointy = k.ears === "pointy";
      if (pointy) poly(c, [[ex - 5, -40], [ex, -56], [ex + 5, -40]], k.fur);
      else oval(c, ex, long ? -53 : -44, long ? 3.5 : 5, long ? 13 : 5, k.fur, long ? a * .6 : 0);
      oval(c, ex, long ? -53 : -44, long ? 1.6 : 2.3, long ? 8 : 2.5, "#f2a7ae", long ? a * .6 : 0);
    }
    oval(c, 17, -34, 12, 11, k.fur); oval(c, 25, -30, 8, 5.5, k.belly);
    oval(c, 19, -37, 1.8, 1.8, "#222"); oval(c, 32, -31, 2.8, 2.6, "#222");
    line(c, [[7, -27], [17, -23]], k.scarf, 4.5);
    c.restore();
  }
  const fox = (c, o) => critter(c, o, { fur: "#e8792f", belly: "#fff3e4", leg: "#5a3018", scarf: "#2f8f5b", tail: "bushy", ears: "pointy", size: 1 });
  const bunny = (c, o) => critter(c, o, { fur: "#d9cfc7", belly: "#fff", leg: "#b9aca2", scarf: "#c255a8", ears: "long", size: .8, hop: true });
  const bear = (c, o) => critter(c, o, { fur: "#eef3f8", belly: "#fff", leg: "#d3dde8", scarf: "#3b6fd4", ears: "round", size: 1.45 });

  const draw = { person, reindeer, penguin, fox, bunny, bear };
  const PLAYERS = [
    { id: "explorer", name: "Explorer", look: { coat: "#d9433f", hat: "#2f7d5b", scarf: "#ffd66b" } },
    { id: "frost", name: "Frost Queen", look: { coat: "#5fb8d9", hat: "#e8f8ff", hatStyle: "crown", cape: "#a8e4f5aa", hair: "#4a2c22", braid: "#4a2c22", mitts: "#e8f8ff", pants: "#3d7fa6", skin: "#d9a074" } },
    { id: "santa", name: "Santa", look: { coat: "#cf3438", hat: "#cf3438", pants: "#8f2226", mitts: "#2a2f3d", beard: true, scale: 1.12 } },
    { id: "elf", name: "Elf", look: { coat: "#2f8f5b", hat: "#cf3438", pants: "#8f2226", mitts: "#cf3438", scarf: "#ffd66b", scale: .9 } },
    { id: "baker", name: "Baker", look: { coat: "#f2ede4", hat: "#fff", hatStyle: "chef", scarf: "#d9433f", hair: "#2a1c14", mitts: "#d99a6c", skin: "#a96f4a" } },
    { id: "postman", name: "Postman", look: { coat: "#2f56a8", hat: "#24407d", hatStyle: "cap", scarf: "#ffd66b", mitts: "#8a5739" } },
    { id: "space", name: "Astronaut", look: { coat: "#e4e9f1", hat: "#fff", hatStyle: "helmet", pants: "#b8c2d1", mitts: "#e8842f", skin: "#c98e62" } },
    { id: "snowgirl", name: "Winter Girl", look: { coat: "#c255a8", hat: "#3b6fd4", hatStyle: "beanie", hair: "#5a3420", braid: "#5a3420", mitts: "#ffd66b", scale: .9 } },
    { id: "deer", name: "Reindeer", kind: "reindeer" }, { id: "penguin", name: "Penguin", kind: "penguin" },
    { id: "fox", name: "Fox", kind: "fox" }, { id: "bunny", name: "Bunny", kind: "bunny" }, { id: "bear", name: "Polar Bear", kind: "bear" }
  ].map(p => ({ kind: "person", look: {}, ...p }));

  window.characters = { ...draw, draw, PLAYERS };
})();
