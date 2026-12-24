// Wrapped presents: the box, paper, colour and ribbon a friend chooses for a letter.
(() => {
  const BOXES = ["square", "tall", "flat", "hat box", "stocking"], WRAPS = ["plain", "stripes", "dots", "snowflakes", "candy cane", "checks"];
  const PAPERS = ["#c9333f", "#2f8f5b", "#3b6fd4", "#e0a82e", "#d86aa0", "#8057b8", "#f1ede6", "#b58a5e"];
  const RIBBONS = ["#ffd45e", "#dfe6ef", "#e0404a", "#ffffff"], TOPS = ["bow", "tag"];
  const pick = (v, list) => list.includes(v) ? v : list[0];
  const clean = w => ({ box: pick(w?.box, BOXES), wrap: pick(w?.wrap, WRAPS), paper: pick(w?.paper, PAPERS), ribbon: pick(w?.ribbon, RIBBONS), top: pick(w?.top, TOPS) });
  // letters sent before wrapping existed get a steady look made from their id
  function fromId(id) {
    let n = 0; for (const ch of String(id)) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
    const at = (list, shift) => list[(n >>> shift) % list.length];
    return { box: at(BOXES.slice(0, 4), 0), wrap: at(WRAPS, 3), paper: at(PAPERS, 6), ribbon: at(RIBBONS, 9), top: "bow" };
  }
  function pattern(c, w, x, y, wd, ht, s) {
    const ink = w.paper === "#f1ede6" ? "#c9333f" : "#ffffffaa";
    c.fillStyle = w.paper; c.fillRect(x, y, wd, ht);
    c.fillStyle = c.strokeStyle = ink;
    const step = s * .24;
    if (w.wrap === "stripes" || w.wrap === "candy cane") {
      c.lineWidth = w.wrap === "stripes" ? step * .4 : step * .55; if (w.wrap === "candy cane") c.strokeStyle = w.paper === "#c9333f" ? "#fff" : "#e0404a";
      for (let i = -ht; i < wd + ht; i += step * (w.wrap === "stripes" ? 1 : 1.3)) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + (w.wrap === "stripes" ? 0 : ht), y + ht); c.stroke(); }
    }
    for (let row = 0; row * step < ht; row++) for (let col = 0; col * step < wd; col++) {
      const px = x + col * step + step / 2 + (row % 2) * step / 3, py = y + row * step + step / 2;
      if (w.wrap === "dots") { c.beginPath(); c.arc(px, py, step * .18, 0, 7); c.fill(); }
      if (w.wrap === "snowflakes" && (row + col) % 2 === 0) { c.lineWidth = Math.max(1, s * .02); c.beginPath(); for (let a = 0; a < 3; a++) { const t = a * 1.047; c.moveTo(px - Math.cos(t) * step * .35, py - Math.sin(t) * step * .35); c.lineTo(px + Math.cos(t) * step * .35, py + Math.sin(t) * step * .35); } c.stroke(); }
      if (w.wrap === "checks" && (row + col) % 2 === 0) { c.fillStyle = "#00000030"; c.fillRect(x + col * step, y + row * step, step, step); }
    }
  }
  // x,y = middle of the bottom edge. open (0..1) lifts the lid.
  function draw(c, x, y, s, wrap, open = 0) {
    const w = clean(wrap);
    c.save(); c.translate(x, y);
    c.fillStyle = "#0004"; c.beginPath(); c.ellipse(0, 0, s * .55, s * .12, 0, 0, 7); c.fill();
    const size = { square: [.85, .72], tall: [.62, 1], flat: [1.08, .46], "hat box": [.88, .66], stocking: [.62, 1] }[w.box];
    const bw = size[0] * s, bh = size[1] * s;
    const outline = () => {
      c.beginPath();
      if (w.box === "stocking") { c.moveTo(-bw * .4, -bh); c.lineTo(bw * .2, -bh); c.lineTo(bw * .2, -bh * .42); c.quadraticCurveTo(bw * .8, -bh * .2, bw * .5, -bh * .02); c.quadraticCurveTo(bw * .1, bh * .04, -bw * .4, -bh * .3); c.closePath(); }
      else if (w.box === "hat box") c.roundRect(-bw / 2, -bh, bw, bh, [2, 2, bw * .25, bw * .25]);
      else c.rect(-bw / 2, -bh, bw, bh);
    };
    c.save(); outline(); c.clip(); pattern(c, w, -bw / 2, -bh, bw * 1.3, bh, s);
    const shade = c.createLinearGradient(-bw / 2, 0, bw / 2, 0); shade.addColorStop(0, "#ffffff22"); shade.addColorStop(1, "#00000044"); c.fillStyle = shade; c.fillRect(-bw, -bh, bw * 2, bh);
    c.restore();
    c.fillStyle = w.ribbon;
    let top = -bh;
    if (w.box === "stocking") { c.fillStyle = "#fff"; c.fillRect(-bw * .46, -bh - s * .03, bw * .72, s * .18); top = -bh - s * .03; }
    else {
      c.fillRect(-s * .055, -bh, s * .11, bh);
      const lid = open * s * .7;
      if (open) { c.fillStyle = "#3a2410"; c.fillRect(-bw / 2, -bh - 1, bw, s * .09); c.fillStyle = "#fff3c4"; for (let i = 0; i < 7; i++) c.fillRect(-bw / 3 + i * bw / 9, -bh - open * s * (.2 + (i % 3) * .18), s * .05, s * .05); }
      c.translate(open * s * .18, -lid); c.rotate(open * .3);
      c.save(); c.beginPath(); c.rect(-bw * .55, -bh - s * .05, bw * 1.1, s * .16); c.clip(); pattern(c, w, -bw * .55, -bh - s * .05, bw * 1.1, s * .16, s); c.restore();
      c.fillStyle = w.ribbon; c.fillRect(-s * .055, -bh - s * .05, s * .11, s * .16);
      top = -bh - s * .05;
    }
    if (w.top === "bow") {
      c.fillStyle = w.ribbon;
      for (const side of [-1, 1]) { c.beginPath(); c.ellipse(side * s * .14, top - s * .07, s * .15, s * .085, side * -.45, 0, 7); c.fill(); }
      c.beginPath(); c.arc(0, top - s * .03, s * .07, 0, 7); c.fill();
    } else {
      c.strokeStyle = w.ribbon; c.lineWidth = s * .03; c.beginPath(); c.moveTo(0, top); c.lineTo(s * .2, top - s * .1); c.stroke();
      c.fillStyle = "#fff6dc"; c.save(); c.translate(s * .26, top - s * .11); c.rotate(.35); c.fillRect(-s * .12, -s * .08, s * .24, s * .16); c.fillStyle = "#e0404a"; c.beginPath(); c.arc(-s * .06, 0, s * .025, 0, 7); c.fill(); c.restore();
    }
    c.restore();
  }
  window.wrapping = { BOXES, WRAPS, PAPERS, RIBBONS, TOPS, clean, fromId, draw };
})();
