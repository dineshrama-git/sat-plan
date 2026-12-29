// Keeps progress on this device and syncs it through the Google script in config.js.
// Each item has its own time stamp; the newest change to an item wins.
(() => {
  const URL_ = window.SAT_SYNC_URL || "", KEY = "sat-plan-data", CODE = "sat-plan-code";
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const data = read(KEY, {});            // "checks/w1-app": { v: value or null, t: time, d: 1 if not sent yet }
  let code = read(CODE, ""), busy = false, again = false, timer, bad = false;
  const listeners = [];

  // A link ending in #connect=CODE connects this device, then removes the code from the address.
  const m = location.hash.match(/^#connect=([\w-]+)$/);
  if (m) { code = m[1]; write(CODE, code); history.replaceState(null, "", location.pathname); }

  const say = (t, warn) => { $("save").textContent = t; $("save").className = warn ? "warn" : ""; };
  const buttons = () => { $("signin").hidden = !URL_ || !!code; $("signout").hidden = !code; if (code) $("codef").hidden = true; };
  const emit = () => listeners.forEach(([c, f]) => f({
    metadata: { fromCache: false },
    docs: Object.keys(data).filter(k => k.startsWith(c + "/") && data[k].v !== null).map(k => ({ id: k.slice(c.length + 1), exists: true, data: () => data[k].v }))
  }));
  const unsent = () => Object.keys(data).filter(k => data[k].d);

  async function sync() {
    clearTimeout(timer);
    if (!URL_ || !code) { say("Saved on this device"); return; }
    if (busy) { again = true; return; }
    busy = true;
    const sent = unsent().map(k => ({ k, v: data[k].v, t: data[k].t }));
    if (sent.length) say("Saving");
    try {
      const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ code, ops: sent }) });
      const j = await r.json();
      if (!j.ok) { bad = j.error === "code"; throw new Error(j.error); }
      bad = false;
      sent.forEach(o => { if (data[o.k].t === o.t) delete data[o.k].d; });
      let changed = false;
      for (const [k, v, t] of j.rows) if (!data[k] || t > data[k].t) { data[k] = { v, t }; changed = true; }
      write(KEY, data);
      if (changed) emit();
      say(unsent().length ? "Saving" : "Saved online");
    } catch (e) {
      if (bad) { code = ""; write(CODE, ""); buttons(); say("That code didn't work. Your progress is still on this device.", 1); }
      else { say("Saved on this device. Will sync when online.", 1); timer = setTimeout(sync, 20000); }
    }
    busy = false;
    if (again) { again = false; sync(); }
  }
  async function put(k, v) {
    data[k] = { v, t: Math.max(Date.now(), (data[k] ? data[k].t : 0) + 1), d: 1 };
    if (!write(KEY, data)) say("This browser can't save", 1);
    emit(); clearTimeout(timer); timer = setTimeout(sync, 700);
  }

  addEventListener("DOMContentLoaded", () => {
    buttons();
    $("signin").onclick = () => { $("codef").hidden = false; $("code").focus(); };
    $("codef").onsubmit = e => { e.preventDefault(); const c = $("code").value.trim(); if (!c) return; code = c; write(CODE, c); $("code").value = ""; buttons(); sync(); };
    $("signout").onclick = () => { code = ""; write(CODE, ""); buttons(); say("Saved on this device"); };
    sync();
  });
  addEventListener("online", sync);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
  addEventListener("pagehide", () => { const o = unsent(); if (URL_ && code && o.length) navigator.sendBeacon(URL_, new Blob([JSON.stringify({ code, ops: o.map(k => ({ k, v: data[k].v, t: data[k].t })) })], { type: "text/plain;charset=utf-8" })); });
  setInterval(() => { if (!document.hidden && code) sync(); }, 60000);

  const db = {
    doc: k => ({ set: v => put(k, v), delete: () => put(k, null) }),
    collection: c => ({ onSnapshot: f => { listeners.push([c, f]); setTimeout(emit); } })
  };
  window.claude = { use: async () => db };
})();
