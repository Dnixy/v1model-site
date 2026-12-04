/* Live event banner for v1model.com.
   Shows "Starts in 3h 20m" in the 24 hours before an event, "LIVE NOW" while it runs, and hides
   itself when it ends. Events come from the live_events table (admins add them on /admin).
   Works on every page: app.js imports it, and the static model pages load it with
   <script src="/banner.js" defer>. No dependencies. */
(() => {
  if (window.__v1Banner) return;
  window.__v1Banner = true;

  const API = "https://mqcpmuqjjapdmidzayef.supabase.co/rest/v1/live_events";
  const KEY = "sb_publishable_krrg7pnwrLLIOFts74HzUA_OzaZz90S"; // public key; the table is read-only for visitors
  const LEAD_MS = 24 * 3600e3;
  const LOGOS = new Set(["openai", "anthropic", "google", "xai", "mistral", "deepseek", "cohere", "moonshot", "groq", "openrouter"]);
  const CSS = `.v1-live{position:relative;z-index:30;font:14px/1.4 Inter,system-ui,sans-serif}
.v1-live.live{background:#16150F;color:#fff}
.v1-live.soon{background:#FCEEE7;color:#16150F;border-bottom:1px solid #F3C4AE}
.v1-live-in{max-width:1200px;margin:0 auto;min-height:48px;padding:9px 60px 9px 32px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;box-sizing:border-box}
.v1-live-tag{display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border-radius:999px;font:600 12px/1 'JetBrains Mono',ui-monospace,monospace;letter-spacing:1px;white-space:nowrap}
.live .v1-live-tag{background:#D9643A;color:#fff}
.soon .v1-live-tag{background:#fff;color:#A4441F;border:1px solid #F3C4AE}
.v1-live-tag i{width:8px;height:8px;border-radius:50%;background:#fff;animation:v1pulse 1.4s ease-in-out infinite}
@keyframes v1pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.3;transform:scale(.65)}}
@media (prefers-reduced-motion:reduce){.v1-live-tag i{animation:none}}
.v1-live-what{display:inline-flex;align-items:center;gap:9px;min-width:0}
.v1-live-what img{flex:none;width:20px;height:20px;padding:2px;border-radius:6px;background:#fff;object-fit:contain}
.v1-live-txt{min-width:0}
.v1-live-what strong{font-weight:600}
.v1-live-when{opacity:.72}
.v1-live a.v1-live-go{margin-left:auto;font-weight:600;white-space:nowrap;text-decoration:none}
.live a.v1-live-go{color:#F6B89C}.soon a.v1-live-go{color:#C4522A}
.v1-live a.v1-live-go:hover{text-decoration:underline}
.v1-live-x{position:absolute;right:14px;top:50%;transform:translateY(-50%);width:34px;height:34px;border:0;border-radius:999px;background:none;color:inherit;opacity:.6;font-size:20px;line-height:1;cursor:pointer}
.v1-live-x:hover{opacity:1;background:rgba(127,127,127,.15)}
@media (max-width:640px){.v1-live-in{padding:9px 52px 9px 20px}.v1-live a.v1-live-go{margin-left:0}}`;

  let events = [];
  let bar = null;
  let shown = "";

  // Hidden banners are remembered per event AND state, so hiding "starts soon" still shows "live".
  const hidden = {
    list() { try { return JSON.parse(localStorage.getItem("v1-live-hidden") || "[]"); } catch { return []; } },
    add(k) { try { const a = hidden.list().filter((x) => x !== k).slice(-30); a.push(k); localStorage.setItem("v1-live-hidden", JSON.stringify(a)); } catch {} },
  };

  async function load() {
    const now = Date.now();
    const q = new URLSearchParams({
      select: "id,title,provider,url,starts_at,ends_at",
      order: "starts_at.asc",
      limit: "6",
    });
    q.append("ends_at", "gt." + new Date(now).toISOString());
    q.append("starts_at", "lt." + new Date(now + LEAD_MS).toISOString());
    try {
      const r = await fetch(`${API}?${q}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
      if (r.ok) events = await r.json();
    } catch { /* offline or blocked: just no banner */ }
    render();
  }

  function stateOf(e, now) {
    const s = Date.parse(e.starts_at), end = Date.parse(e.ends_at);
    if (now >= s && now < end) return "live";
    if (now < s && s - now <= LEAD_MS) return "soon";
    return null;
  }

  function pick(now) {
    const skip = hidden.list();
    const live = [], soon = [];
    for (const e of events) {
      const st = stateOf(e, now);
      if (!st || skip.includes(`${e.id}:${st}`)) continue;
      (st === "live" ? live : soon).push([e, st]);
    }
    return live[0] || soon[0] || null;
  }

  function countdown(ms) {
    const m = Math.max(1, Math.ceil(ms / 60000));
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
  }

  function when(iso) {
    const d = new Date(iso), now = new Date();
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const day = new Date(now); day.setHours(0, 0, 0, 0);
    const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - day) / 864e5);
    const label = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    return `${label} at ${time}`;
  }

  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function render() {
    const now = Date.now();
    const hit = pick(now);
    if (!hit) { if (bar) { bar.remove(); bar = null; shown = ""; } return; }
    const [e, st] = hit;
    const tagText = st === "live" ? "LIVE NOW" : `STARTS IN ${countdown(Date.parse(e.starts_at) - now).toUpperCase()}`;
    const sig = [e.id, st, tagText, e.title, e.url, e.provider].join("|");
    if (sig === shown && bar && bar.isConnected) return;
    shown = sig;

    if (!document.getElementById("v1-live-css")) {
      const s = node("style"); s.id = "v1-live-css"; s.textContent = CSS; document.head.append(s);
    }
    const next = node("div", `v1-live ${st}`);
    next.setAttribute("role", "status");
    const inner = node("div", "v1-live-in");
    const tag = node("span", "v1-live-tag");
    if (st === "live") tag.append(node("i"));
    tag.append(tagText);
    const what = node("span", "v1-live-what");
    if (e.provider && LOGOS.has(e.provider)) {
      const img = node("img"); img.src = `/logos/${e.provider}.png`; img.alt = ""; img.width = 20; img.height = 20;
      what.append(img);
    }
    const txt = node("span", "v1-live-txt");  // title + time wrap together as one line of text
    txt.append(node("strong", null, e.title));
    if (st === "soon") txt.append(" ", node("span", "v1-live-when", `· ${when(e.starts_at)}`));
    what.append(txt);
    inner.append(tag, what);
    if (e.url) {
      const a = node("a", "v1-live-go", st === "live" ? "Watch live →" : "Where to watch →");
      a.href = e.url; a.target = "_blank"; a.rel = "noopener";
      inner.append(a);
    }
    const x = node("button", "v1-live-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Hide this banner");
    x.onclick = () => { hidden.add(`${e.id}:${st}`); render(); };
    next.append(inner, x);

    if (bar && bar.isConnected) bar.replaceWith(next); else document.body.prepend(next);
    bar = next;
  }

  function start() {
    load();
    setInterval(render, 30e3);      // countdown + switching to LIVE at the start time
    setInterval(load, 5 * 60e3);    // pick up events added while the page is open
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
