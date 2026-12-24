(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  let V = null, slug = null, offset = 0, nearId = null, timer, gameTimer = null, flipTimer = null;
  const sessionKeys = Object.create(null);

  // Builds elements with textContent only, so a guest's text can never run as code.
  function el(tag, props = {}, ...kids) {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids.filter(k => k !== null && k !== false));
    return n;
  }
  const button = (label, onclick, cls = "") => el("button", { type: "button", textContent: label, onclick, className: cls });
  const toast = msg => { const layer = $("dialog").open ? $("dialog") : document.querySelector("#treeStudio[open]") || document.body; layer.append($("toast")); $("toast").textContent = msg; $("toast").classList.add("show"); clearTimeout(timer); timer = setTimeout(() => $("toast").classList.remove("show"), 3000); };
  const show = (...nodes) => { $("body").replaceChildren(...nodes); if (!$("dialog").open) $("dialog").showModal(); };
  const close = () => { clearInterval(gameTimer); clearTimeout(flipTimer); gameTimer = flipTimer = null; $("dialog").close(); };
  $("dialog").querySelector(".close").onclick = close;
  $("dialog").addEventListener("close", () => { clearInterval(gameTimer); clearTimeout(flipTimer); gameTimer = flipTimer = null; });

  const myKey = () => sessionKeys[slug] || store.get("ev.keys", {})[slug]?.key || null;
  const guestLink = () => `${location.href.split("#")[0]}#v=${slug}`;
  const hostLink = () => `${guestLink()}&key=${myKey()}`;
  const copy = async text => {
    try { await navigator.clipboard.writeText(text); toast("Link copied"); }
    catch { prompt("Copy this link:", text); }
  };

  const left = () => Math.max(0, Date.parse(V.reveal_at) - (Date.now() + offset)); // server's clock, not the phone's
  function countdown() {
    const s = Math.floor(left() / 1000);
    return `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h ${Math.floor(s % 3600 / 60)}m ${s % 60}s`;
  }

  async function load() {
    const wanted = slug;
    const data = await api.call("ev_get", { p_slug: wanted, p_key: myKey() });
    if (wanted !== slug) return;
    if (!data) throw new Error(api.shared ? "That village does not exist." : "This village was made in practice mode, so it only exists on the device that built it.");
    let wraps = {};
    try { wraps = await api.call("ev_gift_wraps", { p_slug: wanted }) || {}; } catch {}
    if (wanted !== slug) return;
    V = data; offset = Date.parse(V.server_now) - Date.now();
    V.gifts.forEach(g => g.wrap = wrapping.clean(wraps[g.id] || wrapping.fromId(g.id)));
    village.set(V); village.presents(V.gifts);
    if (studio.isOpen()) studio.presents(V.gifts);
    const special = $("places").querySelector("[data-place=special]"); if (special) special.textContent = themes.SPECIAL[V.theme] || themes.SPECIAL.frost;
    flakeText(village.flakes());
    loadSnowmen().catch(() => {});
    const starState = village.starProgress();
    $("stars").textContent = `✦ ${starState.found} / ${starState.total} stars`;
    $("vName").textContent = V.name;
    tick();
  }
  function tick() {
    if (!V) return;
    $("vClock").textContent = V.is_open ? "🎉 Merry Christmas! Letters are open" : `Letters open in ${countdown()}`;
    const c = $("count"); if (c) c.textContent = countdown();
    if (!V.is_open && left() === 0 && !tick.busy) { // it just turned the 25th
      tick.busy = true;
      load().then(() => V.is_open && toast("Merry Christmas! Go to the Great Tree 🎄")).catch(() => {}).finally(() => setTimeout(() => tick.busy = false, 3000));
    }
  }
  setInterval(tick, 1000);

  // ---------- places ----------
  const places = {
    tree() {
      const n = V.gifts.length;
      const readable = V.gifts.filter(g => g.message !== null);
      const nodes = [el("h2", { textContent: "The Great Tree" }), el("p", { textContent: `${n} present${n === 1 ? "" : "s"} under the tree.` })];
      if (!V.is_open) nodes.push(el("p", { textContent: "Every letter is sealed until 25 December, even for the host. 🔒" }));
      else if (!readable.length && n) nodes.push(el("p", { textContent: `Only ${V.host} can read these letters.` }));
      nodes.push(el("div", { className: "gifts" }, ...V.gifts.map(g => {
        const b = button("", () => openGift(g.id), "present");
        b.append(giftPicture(g.wrap, 64));
        b.ariaLabel = "Wrapped present";
        return b;
      })), button("Leave a Christmas message 🎁", () => places.post(), "primary wide"),
        button("🎄 See the village tree", () => showTree(), "wide"));
      show(...nodes);
    },
    post(starter = "") {
      if (!V.accepting) return show(el("h2", { textContent: "Post Office" }), el("p", { textContent: "The host has closed the post office." }));
      const wrap = wrapping.clean({});
      const preview = el("canvas", { width: 240, height: 220, className: "gift-preview", ariaLabel: "Your wrapped present" }), pen = preview.getContext("2d");
      pen.scale(2, 2);
      const paint = () => { pen.clearRect(0, 0, 120, 110); wrapping.draw(pen, 60, 100, 74, wrap); };
      const group = (title, key, list, colour) => {
        const row = el("div", { className: "choices" }, ...list.map(v => {
          const b = button(colour ? "" : v, () => { wrap[key] = v; [...row.children].forEach((x, i) => x.ariaPressed = list[i] === v); paint(); });
          if (colour) { b.style.background = v; b.ariaLabel = title + " " + v; }
          b.ariaPressed = wrap[key] === v; return b;
        }));
        return el("div", { className: "wrap-group" }, el("label", { textContent: title }), row);
      };
      const picks = el("div", {}, preview, group("Box", "box", wrapping.BOXES), group("Wrapping", "wrap", wrapping.WRAPS),
        group("Paper colour", "paper", wrapping.PAPERS, true), group("Ribbon", "ribbon", wrapping.RIBBONS, true), group("On top", "top", wrapping.TOPS));
      paint();
      const who = el("input", { maxLength: 40, placeholder: "Leave empty to stay secret" });
      const msg = el("textarea", { maxLength: 500, rows: 5, required: true, value: starter });
      const send = el("button", { className: "primary", textContent: "Wrap and send 🎁" });
      const error = el("p", { className: "error" });
      const form = el("form", {}, el("label", {}, "Your name", who), el("label", {}, "Your letter", msg), picks, send, error);
      form.onsubmit = async e => {
        e.preventDefault();
        if (!msg.value.trim()) return error.textContent = "Write something first.";
        send.disabled = true; error.textContent = "";
        try {
          const gift = { p_slug: slug, p_sender: who.value.trim(), p_message: msg.value.trim() };
          try { await api.call("ev_send_gift", { ...gift, p_wrap: wrap }); }
          catch (err) { if (!err.missing) throw err; await api.call("ev_send", { ...gift, p_emoji: "🎁" }); }
          close(); toast("Your present is under the Great Tree 🎁");
          load().catch(() => {});
        } catch (err) { error.textContent = err.message; send.disabled = false; }
      };
      show(el("h2", { textContent: "Post Office" }), el("p", { textContent: `Write to ${V.host}.` }), form);
    },
    clock() {
      show(el("h2", { textContent: "Clock Tower" }), V.is_open
        ? el("p", { className: "big", textContent: "It is Christmas! 🎉" })
        : el("p", { className: "big", id: "count", textContent: countdown() }),
        el("p", { textContent: `Letters open: ${new Date(V.reveal_at).toLocaleString()} (your time).` }));
    },
    cocoa() {
      const ideas = ["A memory of us I will always keep is ", "One thing I wish for you is ", "My favourite moment with you this year was ", "Something I never said is ", "You make my days better when you "];
      show(el("h2", { textContent: "Cocoa Stall" }), el("p", { textContent: "Sit with a warm cup. Stuck on what to write? Pick a beginning." }),
        ...ideas.map(i => button(i + "…", () => places.post(i), "wide")));
    },
    hall() {
      const nodes = [el("h2", { textContent: V.name }), el("p", { textContent: V.greeting || `Welcome to ${V.host}'s village.` }),
        button("Copy invite link for friends ↗", () => copy(guestLink()), "primary wide"),
        el("p", { className: "hint", textContent: "Send this link to friends. They can visit your village and leave you a sealed Christmas message at the Great Tree." })];
      if (V.is_host) nodes.push(
        el("p", { textContent: "Your private host link is the key to managing this village from another device. Save it somewhere safe. Anyone with this link can control your village, so never post it publicly." }),
        el("div", { className: "row" },
          button("Copy my host link", () => copy(hostLink())),
          button("Clear all snowmen", () => confirm("Remove every snowman friends built?") && clearSnowmen()),
          button(V.accepting ? "Close post office" : "Open post office", () => host(V.accepting ? "close" : "open")),
          button("Delete village", () => confirm("Delete this village and all letters for ever?") && host("delete_village"), "danger")));
      show(...nodes);
    },
    pond() { show(el("h2", { textContent: "Frozen Pond" }), el("p", { textContent: "Walk onto the ice and see how far you slide. ⛸" })); },
    workshop() { showTree(); },
    special() { ({ frost: castle, ember: campfire, aurora: stargaze, candy: candyStall }[V.theme] || castle)(); }
  };

  // ---------- pick a character ----------
  function picker() {
    const cards = characters.PLAYERS.map(p => {
      const pic = el("canvas", { width: 200, height: 220 }), pen = pic.getContext("2d");
      pen.scale(2, 2);
      characters.draw[p.kind](pen, { ...p.look, x: p.kind === "person" ? 50 : 46, y: 100, t: 0, dir: 1 });
      const b = button("", () => { village.setHero(p.id); close(); toast(`You are now the ${p.name}`); }, "hero");
      b.append(pic, el("span", { textContent: p.name }));
      b.ariaPressed = village.hero() === p.id;
      return b;
    });
    show(el("h2", { textContent: "Pick your character" }), el("div", { className: "heroes" }, ...cards));
  }
  const flakeText = n => $("flakes").textContent = `❄ ${n} snowflake${n === 1 ? "" : "s"}`;
  village.onFlake(n => {
    flakeText(n);
    if (n % 10 === 0) toast(`${n} snowflakes collected! ❄`);
  });

  // ---------- wrapped presents ----------
  function giftPicture(wrap, size) {
    const c = el("canvas", { width: size * 2, height: size * 2 }), pen = c.getContext("2d");
    pen.scale(2, 2); wrapping.draw(pen, size / 2, size * .92, size * .68, wrap);
    c.style.width = c.style.height = size + "px";
    return c;
  }
  function openGift(id) {
    const g = V.gifts.find(x => x.id === id);
    if (!g) return;
    if (g.message === null) return toast(V.is_open ? "Only the host can open this" : "No peeking! Unwrap it on the 25th 🎁");
    const c = el("canvas", { width: 360, height: 360, className: "unwrap" }), pen = c.getContext("2d");
    pen.scale(2, 2);
    const letter = el("div", { className: "letter", hidden: true }, el("b", { textContent: `From ${g.sender || "a secret friend"}` }), g.message);
    let open = 0;
    const step = () => { open = Math.min(1, open + .025); pen.clearRect(0, 0, 180, 180); wrapping.draw(pen, 90, 168, 90, g.wrap, open); if (open < 1 && c.isConnected) requestAnimationFrame(step); else letter.hidden = false; };
    show(el("h2", { textContent: "Unwrapping…" }), c, letter,
      V.is_host ? button("Delete this present", () => confirm("Delete this present?") && host("delete_gift", g.id), "danger wide") : "");
    requestAnimationFrame(step);
  }

  // ---------- the village tree ----------
  const localTrees = () => store.get("ev.personalTrees", {});
  const stable = v => JSON.stringify(v, (_, x) => x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x);
  const stamp = tree => { let n = 0; for (const ch of stable(tree ?? null)) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n; };
  async function showTree(visit = false) {
    if (!V) return;
    close();
    let saved = null;
    try { saved = await api.call("ev_tree_view", { p_slug: slug }); } catch {}
    const host = !!myKey(), readOnly = visit && !host;
    let base = stamp(saved);
    const stale = host && saved && store.get("ev.treeBase", {})[slug] !== base;
    const mine = stale ? null : localTrees()[slug];
    const here = slug;
    const keep = tree => {
      const all = localTrees(); all[here] = tree; store.set("ev.personalTrees", all);
      const bases = store.get("ev.treeBase", {}); bases[here] = base; store.set("ev.treeBase", bases);
    };
    let shared = !!saved;
    const save = async (tree, quiet) => {
      try { await api.call("ev_tree_save", { p_slug: slug, p_owner_key: myKey(), p_tree: tree }); shared = true; base = stamp(tree); keep(tree); toast("Tree saved. Friends can see it now 🎄"); return true; }
      catch (err) { toast(err.missing ? "Saved on this device. Run the new SQL file to share it." : err.message); return false; }
    };
    let timer2;
    studio.open(readOnly ? saved : mine || saved, {
      readOnly, presents: V.gifts,
      onChange: tree => { clearTimeout(timer2); timer2 = setTimeout(() => keep(tree), 300); },
      onSave: tree => { clearTimeout(timer2); keep(tree); return host ? save(tree) : toast("Saved on this device. Only the host's tree is shared."); },
      onShare: async () => {
        if (host && !await save(studio.tree)) return;
        if (!host && !shared) return toast("The host has not saved a tree yet.");
        copy(`${guestLink()}&tree=1`);
      },
      onGift: openGift,
      onLeaveGift: () => { studio.close(); places.post(); }
    });
  }

  // ---------- one special thing per village ----------
  function castle() {
    const on = village.skates();
    show(el("h2", { textContent: "Ice Castle 🏰" }), el("p", { textContent: "Borrow a pair of skates and fly across the frozen pond." }),
      button(on ? "Take the skates off" : "Put on skates ⛸", () => { village.skates(!on); close(); if (!on) village.goto("pond"); toast(on ? "Skates returned" : "Skates on! Glide around the pond ⛸"); }, "primary wide"));
  }
  function campfire() {
    const marsh = el("div", { className: "marsh" }), note = el("p", { className: "big", textContent: "Hold it over the fire" });
    let cooked = 0;
    const stop = button("Take it out!", () => {
      clearInterval(gameTimer);
      note.textContent = cooked < 45 ? "Still cold in the middle!" : cooked < 75 ? "Golden and perfect! 🤎" : "Oh no, burnt!";
      if (cooked >= 45 && cooked < 75) { village.hold("🍡"); toast("You're carrying a toasty marshmallow"); }
      stop.disabled = true;
    }, "primary wide");
    show(el("h2", { textContent: "Campfire 🔥" }), el("p", { textContent: "Roast a marshmallow and pull it out when it is golden." }), marsh, note, stop, button("Try another", campfire, "wide"));
    clearInterval(gameTimer);
    gameTimer = setInterval(() => { cooked++; marsh.style.background = `hsl(${38 - cooked * .2}, ${Math.max(20, 90 - cooked * .4)}%, ${Math.max(10, 96 - cooked * .8)}%)`; note.textContent = cooked < 45 ? "Toasting…" : cooked < 75 ? "Looking golden!" : "Smoke!"; if (cooked > 100) clearInterval(gameTimer); }, 70);
  }
  function stargaze() {
    const c = el("canvas", { width: 600, height: 460, className: "stars-canvas", ariaLabel: "Night sky. Tap the numbered stars in order." }), pen = c.getContext("2d");
    pen.scale(2, 2);
    const stars = [[150, 30], [185, 100], [260, 90], [200, 140], [235, 205], [150, 170], [65, 205], [100, 140], [40, 90], [115, 100]];
    let at = 0;
    const paint = () => {
      pen.fillStyle = "#07152a"; pen.fillRect(0, 0, 300, 230);
      pen.strokeStyle = "#9fe4ff"; pen.lineWidth = 2; pen.beginPath(); stars.slice(0, at).forEach(([x, y]) => pen.lineTo(x, y)); if (at === stars.length) pen.closePath(); pen.stroke();
      stars.forEach(([x, y], i) => { pen.fillStyle = i < at ? "#ffd66b" : "#fff"; pen.beginPath(); pen.arc(x, y, i === at ? 6 : 4, 0, 7); pen.fill(); pen.font = "11px sans-serif"; pen.fillText(i + 1, x + 7, y - 5); });
    };
    const note = el("p", { textContent: "Tap the stars in order to find the hidden shape." });
    c.onpointerdown = e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) * 300 / r.width, y = (e.clientY - r.top) * 230 / r.height;
      if (at < stars.length && Math.hypot(x - stars[at][0], y - stars[at][1]) < 20) { at++; paint(); if (at === stars.length) note.textContent = "You found the Christmas Star! ⭐"; }
    };
    show(el("h2", { textContent: "Stargazing 🔭" }), note, c);
    paint();
  }
  function candyStall() {
    show(el("h2", { textContent: "Candy Stall 🍭" }), el("p", { textContent: "Pick a treat to carry around the village." }),
      el("div", { className: "choices candy" }, ...["🍭", "🍬", "🍫", "🧁", "🍩", "🍪"].map(x => button(x, () => { village.hold(x); close(); toast(`Enjoy your treat ${x}`); }))));
  }

  // ---------- snowball fight ----------
  village.onFightTap(name => { $("fight").hidden = !name; if (name) $("fight").textContent = `❄ Snowball fight with ${name}`; });
  $("fight").onclick = () => { village.fight(); $("fight").hidden = true; toast("First to 5 hits wins. Tap Throw, and keep moving!"); };

  // ---------- build a snowman ----------
  let localOnly = false; // true when the database does not have the snowman functions yet
  const localMen = () => store.get("ev.snowmen", {})[slug] || [];
  async function loadSnowmen() {
    const wanted = slug;
    let list = [];
    try { list = await api.call("ev_snow_list", { p_slug: wanted }); localOnly = false; }
    catch (err) {
      if (!err.missing) { // a network hiccup: keep what is already on screen
        if (wanted === slug && V && !snow.men().length) village.setSnowmen(localMen());
        return;
      }
      localOnly = true;
    }
    if (localOnly) list = localMen();
    if (wanted === slug && V) village.setSnowmen(list || []);
  }

  const design = { hat: "top", scarf: snow.SCARVES[0], hands: "twig", size: "medium", name: "" };
  const builderKey = () => { let k = store.get("ev.builder", null); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, "0")).join(""); store.set("ev.builder", k); } return k; };
  const myMen = () => store.get("ev.mymen", {})[slug] || [];
  const setMyMen = list => { const all = store.get("ev.mymen", {}); all[slug] = list; store.set("ev.mymen", all); };
  async function removeMan(id) {
    try {
      if (String(id).startsWith("local-")) { const all = store.get("ev.snowmen", {}); all[slug] = localMen().filter(m => m.id !== id); store.set("ev.snowmen", all); }
      else await api.call("ev_snow_remove", { p_slug: slug, p_id: id, p_owner: myKey() || builderKey() });
      setMyMen(myMen().filter(m => m.id !== id)); snow.remove(id); close(); toast("Snowman removed");
    } catch (err) { toast(err.message); }
  }
  function snowMenu() {
    if (!V) return;
    const mine = myMen();
    show(el("h2", { textContent: "Snowman yard ⛄" }),
      button("❄ Roll one in the snow", () => { close(); village.startRoll(); toast("Walk to roll the ball. White drifts make it grow fast."); }, "primary wide"),
      button("Quick build", () => { rolledSpot = null; builder(); }, "wide"),
      ...(mine.length ? [el("label", { textContent: "Your snowmen" }), ...mine.map(m => button(`🗑 Remove ${m.name || "snowman"}`, () => removeMan(m.id), "wide danger"))] : []));
  }
  let rolledSpot = null;
  const rollBar = text => { $("rolling").hidden = !text; $("rollText").textContent = text || ""; };
  $("stopPlay").onclick = () => { play.stopRoll(); play.stopFight(); rollBar(""); };
  play.on({
    roll: (n, part) => rollBar(`Ball ${n + 1} of 3: ${Math.round(Math.max(0, part) * 100)}%`),
    rolled: spot => { rollBar(""); rolledSpot = spot; builder(); },
    fight: (you, them, name) => rollBar(`You ${you} : ${them} ${name}`),
    over: (won, name) => { rollBar(""); toast(won ? `You won the snowball fight! 🏆` : `${name} wins this one. Rematch?`); }
  });
  function builder() {
    if (!V) return;
    const preview = el("canvas", { width: 440, height: 400, className: "preview", ariaLabel: "Preview of your snowman" });
    const pen = preview.getContext("2d");
    pen.scale(2, 2);
    const paint = () => { pen.clearRect(0, 0, 220, 200); snow.drawSnowman(pen, { x: 110, y: 178, hp: 3, d: design, wave: true }, performance.now()); };
    clearInterval(gameTimer); gameTimer = setInterval(paint, 40);
    const group = (title, key, options) => {
      const row = el("div", { className: "choices" }, ...options.map(([value, label]) => {
        const b = button(label, () => { design[key] = value; [...row.children].forEach((x, i) => x.ariaPressed = options[i][0] === value); paint(); });
        b.ariaPressed = design[key] === value;
        if (key === "scarf") { b.style.background = value; b.ariaLabel = "Scarf colour " + label; b.textContent = ""; }
        return b;
      }));
      return el("div", {}, el("label", { textContent: title }), row);
    };
    const name = el("input", { maxLength: 16, value: design.name, placeholder: "Snowy", oninput: () => design.name = name.value });
    const make = button("Put it in the village ⛄", async () => {
      make.disabled = true;
      const spot = rolledSpot || village.findSpot(), d = snow.clean({ ...design, name: design.name.trim() });
      let id = null;
      if (!localOnly) {
        try {
          const args = { p_slug: slug, p_x: spot.x, p_y: spot.y, p_design: d };
          try { id = await api.call("ev_snow_build", { ...args, p_owner: builderKey() }); }
          catch (err) { if (!err.missing) throw err; id = await api.call("ev_snow_add", args); }
        }
        catch (err) {
          if (!err.missing) { make.disabled = false; return toast(err.message); }
          localOnly = true;
        }
      }
      if (!id) {
        id = "local-" + Date.now();
        const all = store.get("ev.snowmen", {}); all[slug] = [...localMen(), { id, ...spot, design: d }].slice(-30); store.set("ev.snowmen", all);
      }
      close(); rolledSpot = null;
      setMyMen([...myMen(), { id, name: d.name }].slice(-30));
      village.addSnowman({ id, ...spot, design: d });
      toast(localOnly && api.shared ? "Snowman built! Only you can see it until the host updates the database." : "Your snowman is standing next to you ⛄");
    }, "primary wide");
    show(el("h2", { textContent: "Build a Snowman ⛄" }), preview,
      group("Size", "size", [["small", "Small"], ["medium", "Medium"], ["big", "Big"]]),
      group("Hat", "hat", [["top", "Top hat"], ["santa", "Santa"], ["beanie", "Beanie"], ["bucket", "Bucket"], ["none", "None"]]),
      group("Hands", "hands", [["twig", "Twig fingers"], ["mitten", "Mittens"]]),
      group("Scarf", "scarf", snow.SCARVES.map((c, i) => [c, ["red", "green", "blue", "gold", "pink"][i]])),
      el("label", {}, "Name", name), make);
    paint();
  }
  $("throw").onclick = () => village.throwSnow();

  // ---------- tiny winter games ----------
  function games() {
    const progress = village.starProgress();
    show(el("h2", { textContent: "The Winter Arcade ✨" }),
      el("p", { textContent: "Take a tiny break from exploring. Both games are quick, free, and work on your phone." }),
      el("section", { className: "game-card" },
        el("h2", { textContent: "⭐ Great Star Hunt" }),
        el("p", { textContent: "Seven lost stars are scattered around the village. Explore and walk close to each one to collect it." }),
        el("p", { className: "big", textContent: `${progress.found} / ${progress.total} stars found` }),
        button("Explore the village", () => close(), "primary wide")),
      el("section", { className: "game-card" },
        el("h2", { textContent: "🎁 Gift Match" }),
        el("p", { textContent: "Find all four matching pairs before the 45-second timer runs out." }),
        button("Play Gift Match", giftMatch, "primary wide")),
      button("Back to village", close, "wide"));
  }

  function giftMatch() {
    clearInterval(gameTimer); clearTimeout(flipTimer);
    const icons = ["🎁", "⭐", "🍪", "🧸", "🎁", "⭐", "🍪", "🧸"];
    for (let i = icons.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [icons[i], icons[j]] = [icons[j], icons[i]]; }
    let opened = [], matched = new Set(), moves = 0, seconds = 45, locked = false, finished = false;
    const grid = el("div", { className: "game-grid", "aria-label": "Gift matching cards" });
    const status = el("p", { className: "game-meta" });
    const message = el("p", { role: "status", className: "hint", textContent: "Find the matching pairs. You have 45 seconds!" });
    const renderStatus = () => { status.replaceChildren(el("span", { textContent: `⏱ ${seconds}s` }), el("span", { textContent: `Moves: ${moves}` }), el("span", { textContent: `${matched.size / 2}/4 pairs` })); };
    const finish = won => { finished = true; clearInterval(gameTimer); message.textContent = won ? `You matched every gift in ${moves} moves. Christmas magic restored! 🎄` : "Time's up! Give it another try — you can do it."; };
    const draw = () => {
      grid.replaceChildren(...icons.map((icon, i) => {
        const visible = matched.has(i) || opened.includes(i);
        const b = button(visible ? icon : "❄️", () => {
          if (locked || finished || visible || opened.includes(i)) return;
          opened.push(i); b.textContent = icon; b.classList.toggle("matched", matched.has(i));
          if (opened.length === 2) {
            moves++; renderStatus();
            const [a, c] = opened;
            if (icons[a] === icons[c]) { matched.add(a); matched.add(c); opened = []; draw(); if (matched.size === icons.length) finish(true); }
            else { locked = true; flipTimer = setTimeout(() => { opened = []; locked = false; draw(); }, 720); }
          }
        }, "game-tile");
        b.setAttribute("aria-label", visible ? `Gift ${icon}` : "Hidden gift");
        if (matched.has(i)) b.classList.add("matched");
        return b;
      }));
    };
    show(el("h2", { textContent: "🎁 Gift Match" }), el("p", { textContent: "Remember where each gift is hiding. Match all four pairs before the clock reaches zero." }), status, grid, message,
      el("div", { className: "row" }, button("Restart", giftMatch), button("Back to games", games)));
    renderStatus(); draw();
    gameTimer = setInterval(() => { if (finished) return; seconds--; renderStatus(); if (seconds <= 0) finish(false); }, 1000);
  }

  async function clearSnowmen() {
    try {
      if (!localOnly) await api.call("ev_snow_clear", { p_slug: slug, p_key: myKey() });
      const all = store.get("ev.snowmen", {}); delete all[slug]; store.set("ev.snowmen", all);
      close(); village.setSnowmen([]); toast("Snowmen cleared");
    } catch (err) { toast(err.message); }
  }

  async function host(action, gift = null) {
    try {
      await api.call("ev_host", { p_slug: slug, p_key: myKey(), p_action: action, p_gift: gift });
      close();
      if (action === "delete_village") { const k = store.get("ev.keys", {}); delete k[slug]; store.set("ev.keys", k); location.hash = ""; }
      else await load();
      toast("Done");
    } catch (err) { toast(err.message); }
  }

  async function open(id) {
    if (!V) return;
    try { await load(); } catch (err) { toast(err.message); }
    if (V) places[id]();
  }

  village.places.forEach(p => { const b = button(p.label, () => { village.goto(p.id); open(p.id); }); b.dataset.place = p.id; $("places").append(b); });
  $("places").prepend(button("⛄ Build Snowman", snowMenu, "build"));
  $("places").prepend(button("🧑 Characters", picker));
  $("places").append(button("🎮 Mini Games", games));
  village.on(p => {
    nearId = p?.id || null;
    $("enter").hidden = !p;
    if (p) $("enter").textContent = `Visit ${p.label}`;
  }, (n, total) => {
    $("stars").textContent = `✦ ${n} / ${total} stars`;
    try { const all = store.get("ev.starProgress", {}); all[slug] = n; store.set("ev.starProgress", all); } catch {}
    toast(n === total ? "All seven stars found! The Great Tree is glowing ✨" : "A lost star is yours! ✦");
  });
  $("enter").onclick = () => nearId && open(nearId);
  addEventListener("keydown", e => { if (e.code === "KeyE" && !e.ctrlKey && !e.metaKey && !e.altKey && nearId && !$("dialog").open && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); open(nearId); } });

  // Share is also available in the top bar, so the invite is easier to find.
  $("share").onclick = () => { if (slug) copy(guestLink()); };

  // ---------- home & routing ----------
  $("createForm").onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("button");
    const key = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, "0")).join("");
    btn.disabled = true; $("createError").textContent = "";
    try {
      const made = await api.call("ev_create", {
        p_name: f.elements.name.value.trim(), p_host: f.elements.host.value.trim(), p_greeting: f.elements.greeting.value.trim(),
        p_theme: f.elements.theme.value, p_audience: f.elements.audience.value,
        p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, p_key: key
      });
      sessionKeys[made] = key;
      const keys = store.get("ev.keys", {}); keys[made] = { key, name: f.elements.name.value.trim() }; store.set("ev.keys", keys);
      f.reset(); location.hash = `v=${made}`;
      setTimeout(() => toast("Village built! Visit the Town Hall to invite friends"), 500);
    } catch (err) { $("createError").textContent = err.message; }
    btn.disabled = false;
  };

  async function route() {
    const q = new URLSearchParams(location.hash.slice(1));
    slug = q.get("v"); V = null; close(); studio.close(); rolledSpot = null; village.set(null);
    $("rolling").hidden = true; $("fight").hidden = true;
    $("home").hidden = !!slug; $("hud").hidden = !slug;
    $("banner").hidden = api.shared;
    $("banner").textContent = "Practice mode: links will not work on other phones until Supabase is set up (see README).";
    $("stars").textContent = "✦ 0 / 7 stars";
    flakeText(0);
    if (!slug) {
      const list = Object.entries(store.get("ev.keys", {}));
      $("mine").replaceChildren(...(list.length ? [el("label", { textContent: "Your villages" }), ...list.map(([s, v]) => el("a", { href: `#v=${s}`, textContent: `🏘 ${v.name}` }))] : []));
      return;
    }
    $("vName").textContent = "Walking to the village…"; $("vClock").textContent = "";
    try {
      const wanted = slug, offered = q.get("key");
      let badKey = false;
      if (offered) { // private host link: check it before replacing any saved key
        const data = await api.call("ev_get", { p_slug: wanted, p_key: offered });
        if (wanted !== slug) return;
        if (data?.is_host) {
          sessionKeys[wanted] = offered;
          const keys = store.get("ev.keys", {}); keys[wanted] = { key: offered, name: data.name }; store.set("ev.keys", keys);
        } else badKey = !!data;
        history.replaceState(null, "", `#v=${wanted}`);
      }
      await load();
      if (badKey) toast("That host link is not valid. Your saved key was kept.");
      if (q.get("tree")) await showTree(true);
    }
    catch (err) { show(el("h2", { textContent: "Lost in the snow" }), el("p", { textContent: err.message }), button("Go home", () => { location.hash = ""; close(); }, "primary wide")); }
  }
  addEventListener("hashchange", route);
  setInterval(() => { if (V && !document.hidden && !$("dialog").open) load().catch(() => {}); }, 30000);

  // ---------- Christmas music: our own MP3 files, sound only ----------
  const tracks = [
    { file: "jingle-bells", name: "Jingle Bells", by: "Nastelbom" },
    { file: "we-wish-you", name: "We Wish You a Merry Christmas", by: "Nastelbom" },
    { file: "deck-the-halls", name: "Deck the Halls", by: "TataMusic" },
    { file: "joy-to-the-world", name: "Joy to the World", by: "BodleAsons" },
    { file: "o-christmas-tree", name: "O Christmas Tree", by: "Maksym Dudchyk" }
  ];
  const song = $("song");
  let current = -1;
  const failed = () => toast("That song could not be played. Tap play to try again.");
  function playTrack(i) {
    current = i;
    song.src = `music/${tracks[i].file}.mp3`;
    $("songName").textContent = `♫ ${tracks[i].name}`;
    $("player").hidden = false;
    song.play().catch(err => { if (err.name !== "AbortError") failed(); });
  }
  function stopMusic() {
    current = -1;
    song.pause(); song.removeAttribute("src"); song.load();
    $("player").hidden = true;
    $("music").ariaPressed = false;
  }
  const showState = () => {
    $("songPause").textContent = song.paused ? "▶" : "⏸";
    $("songPause").ariaLabel = song.paused ? "Play music" : "Pause music";
    $("music").ariaPressed = !song.paused;
  };
  song.onplay = song.onpause = showState;
  song.onended = () => playTrack((current + 1) % tracks.length);
  $("songPause").onclick = () => { if (song.paused) song.play().catch(failed); else song.pause(); };
  $("songNext").onclick = () => playTrack((current + 1) % tracks.length);
  $("songStop").onclick = stopMusic;
  function musicMenu() {
    const nodes = [el("h2", { textContent: "🎄 Christmas Music" }), el("p", { textContent: "Pick a song. The next one plays by itself." })];
    tracks.forEach((track, i) => {
      const b = button(`${current === i ? "▶" : "♫"} ${track.name}`, () => { playTrack(i); close(); }, "wide");
      b.ariaPressed = current === i;
      nodes.push(b);
    });
    nodes.push(button("■ Stop music", () => { stopMusic(); close(); toast("Music stopped"); }, "wide"),
      el("p", { className: "hint", textContent: `Music from Pixabay by ${[...new Set(tracks.map(t => t.by))].join(", ")}.` }));
    show(...nodes);
  }
  $("music").onclick = musicMenu;

  // ---------- night mode ----------
  const setNight = on => {
    village.night(on);
    $("night").textContent = on ? "☀️" : "🌙";
    $("night").ariaPressed = on;
    $("night").title = on ? "Switch to day" : "Switch to night";
  };
  const hour = new Date().getHours();
  setNight(store.get("ev.night", hour >= 18 || hour < 6));
  $("night").onclick = () => { const on = !village.night(); store.set("ev.night", on); setNight(on); };

  // ---------- the Christmas menu (same on phone and PC) ----------
  const navToggle = $("navToggle"), placeNav = $("places");
  const setNavOpen = open => {
    placeNav.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    if (open) placeNav.querySelector("button").focus({ preventScroll: true });
  };
  placeNav.append(button("⌂ All villages", () => { location.hash = ""; }));
  placeNav.prepend(button("✕ Close menu", () => navToggle.focus(), "nav-close"));
  navToggle.onclick = e => { e.stopPropagation(); setNavOpen(!placeNav.classList.contains("nav-open")); };
  placeNav.addEventListener("click", e => { if (e.target.closest("button")) setNavOpen(false); });
  addEventListener("pointerdown", e => { if (!placeNav.contains(e.target) && e.target !== navToggle) setNavOpen(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && placeNav.classList.contains("nav-open")) { setNavOpen(false); navToggle.focus(); } });
  // a plain "#places" link would be read as a route and leave the village
  document.querySelector(".skip").onclick = e => { e.preventDefault(); if (!$("hud").hidden) setNavOpen(true); else $("createForm").elements.host.focus(); };

  route();
})();
