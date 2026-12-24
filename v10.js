// V10: visitor names, guestbook, snowman notes, owner dashboard
(() => {
  if (!api.shared) return;
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let token = get("ev.builder");
  if (!token) { token = [...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, "0")).join(""); set("ev.builder", token); }
  const slug = () => new URLSearchParams(location.hash.slice(1)).get("v");
  const key = () => get("ev.keys")?.[slug()]?.key || null;
  const call = api.call;
  const visit = () => slug() && call("ev_visit", { p_slug: slug(), p_token: token, p_name: get("ev.nick"), p_key: key() }).catch(e => console.warn(e.message));
  const nick = async () => {
    let name = get("ev.nick");
    if (!name) {
      const entered = prompt("Choose a nickname to build or post (saved on this browser only):");
      name = entered?.trim();
      if (!name) { await visit(); return null; }
      name = name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 24);
      if (!name) { await visit(); return null; }
      set("ev.nick", name);
    }
    await visit();
    return name;
  };
  api.call = async (fn, args) => {
    if (fn === "ev_snow_build" && !await nick()) throw new Error("Choose a nickname before building a snowman.");
    try { return await call(fn, args); }
    catch (e) { if (e.missing && /^ev_snow_(build|add)$/.test(fn)) throw new Error("Snowman saving is not set up on the server."); throw e; }
  };
  const box = document.createElement("dialog");
  box.style.cssText = "width:min(92vw,440px);max-height:85vh;overflow:auto;border-radius:16px;padding:18px;overflow-wrap:anywhere";
  document.body.append(box);
  const add = (tag, text, onclick) => { const e = document.createElement(tag); e.textContent = text; if (onclick) { e.onclick = onclick; e.className = "wide"; e.type = "button"; } box.append(e); return e; };
  async function panel(action = "list", id = null, text = null) {
    try {
      const d = await call("ev_panel", { p_slug: slug(), p_token: token, p_key: key(), p_action: action, p_id: id, p_text: text });
      box.replaceChildren();
      add("button", "Close", () => box.close());
      add("h2", "Guestbook");
      add("button", "Write a message", async () => { if (!await nick()) return; const m = prompt("Your message (up to 300 characters):"); if (m) panel("post", null, m); });
      for (const g of d.book) { add("p", `${g.by}: ${g.note}`); if (g.mine || d.host) add("button", "Delete message", () => confirm("Delete this message?") && panel("delete", g.id)); }
      add("h2", "Snowmen");
      for (const s of d.snow) {
        add("p", `${s.name || "Snowman"}, built by ${s.by}${s.note ? `: “${s.note}”` : ""}`);
        if (s.mine) add("button", "Edit note", () => { const m = prompt("Note on your snowman:", s.note || ""); if (m !== null) panel("note", s.id, m); });
        if (s.mine || d.host) add("button", "Remove snowman", async () => {
          if (!confirm("Remove this snowman?")) return;
          try { await call("ev_snow_remove", { p_slug: slug(), p_id: s.id, p_owner: d.host ? key() : token }); window.snow.remove(s.id); panel(); } catch (e) { alert(e.message); }
        });
      }
      if (d.host) {
        add("h2", "Owner dashboard");
        add("p", `Visits: ${d.stats.visits} · Unique browsers: ${d.stats.unique} · Online now: ${d.stats.online}`);
        add("p", `Snowmen ever built: ${d.settings?.snow_total || 0} · Messages ever posted: ${d.settings?.gb_total || 0}`);
        add("button", d.settings?.allow_snowmen === false ? "Resume snowmen" : "Pause snowmen", () => panel("pause_snow"));
        add("button", d.settings?.allow_guestbook === false ? "Resume guestbook" : "Pause guestbook", () => panel("pause_book"));
        add("h3", "Recent activity");
        d.activity.forEach(a => add("p", a));
      }
      if (!box.open) box.showModal();
    } catch (e) { alert(e.message); }
  }
  const open = document.createElement("button");
  open.textContent = "📖 Guestbook & Village Dashboard"; open.type = "button"; open.onclick = () => panel();
  // Keep a dedicated guestbook shortcut directly beneath the Christmas menu button.
  const shortcut = document.createElement("button");
  shortcut.id = "guestbookShortcut";
  shortcut.type = "button";
  shortcut.textContent = "📖";
  shortcut.title = "Open guestbook and village dashboard";
  shortcut.setAttribute("aria-label", "Open guestbook and village dashboard");
  shortcut.onclick = () => panel();
  document.getElementById("hud").append(shortcut);
  document.getElementById("places").prepend(open);

  // Persist each hit on the server. The RPC returns the authoritative remaining condition.
  snow.onDamage(async (id) => {
    if (!api.shared || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(String(id))) return;
    try {
      const hp = await call("ev_snow_damage", { p_slug: slug(), p_id: id });
      snow.setHp(id, hp);
    } catch (e) { console.warn("Could not save snowman damage:", e.message); }
  });

  // Refresh shared snowmen periodically so visitors converge on the same saved condition.
  const syncSnowmen = async () => {
    if (document.hidden || !slug()) return;
    try {
      const list = await call("ev_snow_list", { p_slug: slug() });
      if (list && window.village) village.setSnowmen(list);
    } catch (e) { console.warn("Could not refresh shared snowmen:", e.message); }
  };
  setInterval(syncSnowmen, 8000);
  addEventListener("hashchange", () => { box.close(); visit(); });
  setInterval(() => { if (document.hidden) return; visit(); if (box.open) panel(); }, 30000);
  visit();
})();
