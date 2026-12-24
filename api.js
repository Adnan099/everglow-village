// Talks to Supabase. With an empty config it uses this device's storage ("practice mode").
(() => {
  const { SUPABASE_URL: url, SUPABASE_KEY: key } = window.EVERGLOW || {};
  const shared = !!(url && key);

  async function rpc(fn, args) {
    const res = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify(args)
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw Object.assign(new Error(data?.message || "The village post is unreachable. Try again."), { missing: data?.code === "PGRST202" });
    return data;
  }

  const read = () => { try { return JSON.parse(localStorage.getItem("ev.practice")) || {}; } catch { return {}; } };
  const write = d => localStorage.setItem("ev.practice", JSON.stringify(d));

  // Practice mode copies the database rules so you can try everything offline. It is NOT secure.
  const local = {
    ev_create(a) {
      const all = read(), slug = Math.random().toString(36).slice(2, 12), now = new Date();
      const year = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
      all[slug] = { slug, name: a.p_name, host: a.p_host, greeting: a.p_greeting, theme: a.p_theme, audience: a.p_audience,
        key: a.p_key, reveal_at: new Date(year, 11, 25).toISOString(), accepting: true, gifts: [] };
      write(all); return slug;
    },
    ev_get({ p_slug, p_key }) {
      const v = read()[p_slug]; if (!v) return null;
      const is_host = v.key === p_key, is_open = Date.now() >= Date.parse(v.reveal_at);
      const can = is_open && (v.audience === "everyone" || is_host);
      const { key: _, ...pub } = v;
      return { ...pub, is_host, is_open, server_now: new Date().toISOString(),
        gifts: v.gifts.map(g => ({ id: g.id, emoji: g.emoji, sender: can ? g.sender : null, message: can ? g.message : null })) };
    },
    ev_send(a) {
      const all = read(), v = all[a.p_slug];
      if (!v) throw new Error("That village does not exist.");
      if (!v.accepting) throw new Error("The post office of this village is closed.");
      v.gifts.push({ id: String(Date.now()) + Math.random(), sender: a.p_sender, message: a.p_message, emoji: a.p_emoji });
      write(all); return true;
    },
    ev_snow_list({ p_slug }) { return (read()[p_slug]?.snowmen || []).map(({ owner, ...s }) => s); },
    ev_snow_add({ p_slug, p_x, p_y, p_design }) {
      const all = read(), v = all[p_slug];
      if (!v) throw new Error("That village does not exist.");
      const id = "s" + Date.now();
      v.snowmen = [...(v.snowmen || []), { id, x: p_x, y: p_y, design: p_design }].slice(-30);
      write(all); return id;
    },
    ev_snow_clear({ p_slug, p_key }) {
      const all = read(), v = all[p_slug];
      if (!v || v.key !== p_key) throw new Error("Only the host can do that.");
      v.snowmen = []; write(all); return true;
    },
    ev_send_gift(a) {
      local.ev_send({ ...a, p_emoji: "🎁" });
      const all = read(), gifts = all[a.p_slug].gifts; gifts[gifts.length - 1].wrap = a.p_wrap; write(all); return true;
    },
    ev_gift_wraps({ p_slug }) { return Object.fromEntries((read()[p_slug]?.gifts || []).filter(g => g.wrap).map(g => [g.id, g.wrap])); },
    ev_tree_save({ p_slug, p_owner_key, p_tree }) {
      const all = read(), v = all[p_slug];
      if (!v || v.key !== p_owner_key) throw new Error("Only the host can save the village tree.");
      v.tree = p_tree; write(all); return "saved";
    },
    ev_tree_view({ p_slug }) { return read()[p_slug]?.tree || null; },
    ev_snow_build(a) { const id = local.ev_snow_add(a); const all = read(); all[a.p_slug].snowmen.find(s => s.id === id).owner = a.p_owner; write(all); return id; },
    ev_snow_remove({ p_slug, p_id, p_owner }) {
      const all = read(), v = all[p_slug], m = v?.snowmen?.find(s => s.id === p_id);
      if (!m || (m.owner !== p_owner && v.key !== p_owner)) throw new Error("Only the builder or the host can remove that snowman.");
      v.snowmen = v.snowmen.filter(s => s !== m); write(all); return true;
    },
    ev_host({ p_slug, p_key, p_action, p_gift }) {
      const all = read(), v = all[p_slug];
      if (!v || v.key !== p_key) throw new Error("Only the host can do that.");
      if (p_action === "delete_village") delete all[p_slug];
      else if (p_action === "delete_gift") v.gifts = v.gifts.filter(g => g.id !== p_gift);
      else v.accepting = p_action === "open";
      write(all); return true;
    }
  };

  window.api = { shared, call: async (fn, args) => shared ? rpc(fn, args) : local[fn](args) };
})();
