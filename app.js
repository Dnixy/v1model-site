// V1Model shared app code: Supabase client, sign-in, header, helpers.
// The publishable key is meant to be public: every table is protected by Row Level Security.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import "./banner.js"; // live event banner (DevDay etc.) on every page

// Clean URLs: show /models instead of /models.html (old links keep working)
if (/\.html$/.test(location.pathname)) history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search + location.hash);

const SUPABASE_URL = "https://mqcpmuqjjapdmidzayef.supabase.co";
const SUPABASE_KEY = "sb_publishable_krrg7pnwrLLIOFts74HzUA_OzaZz90S";

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// ---------- small helpers ----------
export function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null) e.append(kid.nodeType ? kid : String(kid));
  return e;
}

// Provider logos live in /logos/<key>.png (transparent, square). Unknown providers just show the name.
const LOGO_KEYS = new Set(["openai", "anthropic", "google", "xai", "mistral", "deepseek", "cohere", "moonshot", "groq", "openrouter"]);
export function provLogo(key, size = 18) {
  if (!LOGO_KEYS.has(key)) return null;
  return el("img", { class: "plogo", src: `/logos/${key}.png`, alt: "", width: size, height: size, style: `width:${size}px;height:${size}px`, decoding: "async" });
}
// Each model has a static page at /m/<provider>/<id>/ (built on the Pi by pages.py, same cleanup rule).
export function modelPath(provider, id) {
  const parts = id.replace(/^\/+|\/+$/g, "").split("/").map((p) => {
    const alias = p.startsWith("~");
    p = p.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[-._]+|[-._]+$/g, "");
    return (alias ? "alias-" : "") + (p || "model");
  });
  return `/m/${provider}/${parts.join("/")}/`;
}

export function provLabel(key, name, size) {
  return el("span", { class: "prov" }, provLogo(key, size), name || key);
}

export function ago(iso) {
  if (!iso) return "";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return Math.round(s) + "s ago";
  if (s < 3600) return Math.round(s / 60) + "m ago";
  if (s < 86400) return Math.round(s / 3600) + "h ago";
  if (s < 86400 * 30) return Math.round(s / 86400) + "d ago";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function fmtDate(iso) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
}

export function describe(d) {
  if (!d) return "";
  const parts = [];
  if (d.name) parts.push(d.name);
  if (d.context) parts.push((d.context >= 1e6 ? +(d.context / 1e6).toFixed(1) + "M" : Math.round(d.context / 1000) + "K") + " context");
  if (d.price_in != null && d.price_out != null)
    parts.push(d.price_in === 0 && d.price_out === 0 ? "Free" : `$${+d.price_in.toFixed(2)} / $${+d.price_out.toFixed(2)} per 1M`);
  if (d.vision) parts.push("Vision");
  return parts.join(" · ");
}

export function toast(msg) {
  if (!document.getElementById("v1-modal-css")) document.head.append(el("style", { id: "v1-modal-css" }, MODAL_CSS));
  let t = document.querySelector(".toast");
  if (!t) { t = el("div", { class: "toast", role: "status" }); document.body.append(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), 2200);
}

export const STAR_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z"/></svg>';

// Fetch every row of a query, 1000 at a time (the API caps each response).
export async function fetchAll(build) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build().range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

// ---------- auth ----------
let currentUser = null;
const listeners = new Set();
export function onUser(cb) { listeners.add(cb); cb(currentUser); }
export function user() { return currentUser; }

function setUser(u) {
  currentUser = u;
  renderAuthSlot();
  listeners.forEach((cb) => cb(u));
}

// Header sign-in buttons style themselves, so they look the same on every page (homepage included).
const AUTH_CSS = `.v1-auth{display:inline-flex;gap:8px;align-items:center}
.v1-auth a,.v1-auth button{display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:999px;font:inherit;font-size:14px;font-weight:500;cursor:pointer;border:1px solid #DDD7CC;background:#fff;color:#16150F;text-decoration:none}
.v1-auth .primary{background:#16150F;border-color:#16150F;color:#fff}
.v1-auth a:hover,.v1-auth button:hover{transform:translateY(-1px)}`;

// Asks the database whether the signed-in user is an admin (cached per user).
const adminCheck = new Map();
export function isAdmin() {
  if (!currentUser) return Promise.resolve(false);
  if (!adminCheck.has(currentUser.id))
    adminCheck.set(currentUser.id, sb.rpc("is_admin").then(({ data }) => data === true, () => false));
  return adminCheck.get(currentUser.id);
}

function renderAuthSlot() {
  const slot = document.getElementById("auth-slot");
  if (!slot) return;
  if (!document.getElementById("v1-auth-css")) document.head.append(el("style", { id: "v1-auth-css" }, AUTH_CSS));
  slot.className = "v1-auth";
  slot.textContent = "";
  if (currentUser) {
    const forUser = currentUser.id;
    isAdmin().then((yes) => {
      if (yes && currentUser && currentUser.id === forUser && !slot.querySelector(".admin-link"))
        slot.prepend(el("a", { href: "/admin", class: "admin-link" }, "Admin"));
    });
    slot.append(
      el("a", { href: "/lists", class: "primary" }, "My lists"),
      el("button", { type: "button", onclick: async () => { await sb.auth.signOut(); toast("Signed out"); } }, "Sign out"),
    );
  } else {
    slot.append(el("button", { type: "button", class: "primary", onclick: () => openSignIn() }, "Sign in"));
  }
}

let modal;
const MODAL_CSS = `.modal-bg{position:fixed;inset:0;background:rgba(22,21,15,.35);display:none;align-items:center;justify-content:center;padding:20px;z-index:50}
.modal-bg.open{display:flex}.modal{width:100%;max-width:420px;background:#fff;border-radius:22px;padding:32px;box-shadow:0 30px 80px -30px rgba(22,21,15,.45);font-family:Inter,system-ui,sans-serif;color:#16150F}
.modal h2{margin:0;font-family:Lora,serif;font-size:30px;letter-spacing:-.5px}.modal p{margin:10px 0 0;color:#5C5850;font-size:15px;line-height:1.55}
.modal form{margin-top:22px;display:flex;flex-direction:column;gap:10px}.modal .x{float:right;border:0;background:none;font-size:22px;line-height:1;color:#8A857C;cursor:pointer}
.modal .field{height:46px;width:100%;box-sizing:border-box;padding:0 16px;border:1px solid #DDD7CC;border-radius:12px;font:inherit;font-size:15px}
.modal .go{height:46px;border:0;border-radius:999px;background:#D9643A;color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.modal .go:disabled{opacity:.6}.modal .sr{position:absolute;left:-9999px}
.toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#16150F;color:#fff;padding:12px 18px;border-radius:999px;font:14px Inter,sans-serif;z-index:60;opacity:0;transition:opacity .2s;pointer-events:none}.toast.show{opacity:1}`;
let signInRedirect = "/lists";
export function openSignIn(message, redirectPath) {
  signInRedirect = redirectPath || "/lists";
  if (!document.getElementById("v1-modal-css")) document.head.append(el("style", { id: "v1-modal-css" }, MODAL_CSS));
  if (!modal) {
    const email = el("input", { id: "signin-email", class: "field", type: "email", required: true, placeholder: "you@company.com", autocomplete: "email" });
    const status = el("p", { class: "faint", "aria-live": "polite" });
    const submit = el("button", { type: "submit", class: "go" }, "Email me a sign-in link");
    const form = el("form", {
      onsubmit: async (e) => {
        e.preventDefault();
        submit.disabled = true;
        status.textContent = "Sending…";
        const { error } = await sb.auth.signInWithOtp({
          email: email.value.trim(),
          options: { emailRedirectTo: location.origin + signInRedirect },
        });
        submit.disabled = false;
        status.textContent = error ? "Couldn't send the link: " + error.message
          : "Check your inbox for a sign-in link from V1Model. You can close this window.";
      },
    }, el("label", { for: "signin-email", class: "sr" }, "Email address"), email, submit, status);
    modal = el("div", { class: "modal-bg", onclick: (e) => { if (e.target === modal) modal.classList.remove("open"); } },
      el("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "signin-title" },
        el("button", { type: "button", class: "x", "aria-label": "Close", onclick: () => modal.classList.remove("open") }, "×"),
        el("h2", { id: "signin-title" }, "Sign in to V1Model"),
        el("p", { id: "signin-msg" }, ""),
        form,
      ));
    document.body.append(modal);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("open"); });
  }
  modal.querySelector("#signin-msg").textContent = message ||
    "Save the models you use to lists and get told the moment one changes. No password: we email you a link.";
  modal.classList.add("open");
  setTimeout(() => modal.querySelector("#signin-email").focus(), 50);
}

// ---------- lists ----------
export async function getLists() {
  const { data, error } = await sb.from("watchlists").select("id,name,created_at").order("created_at");
  if (error) throw error;
  return data;
}

export async function getItems(listIds) {
  if (!listIds.length) return [];
  const { data, error } = await sb.from("watchlist_items").select("list_id,provider,model_id,added_at").in("list_id", listIds);
  if (error) throw error;
  return data;
}

export async function addItem(list_id, provider, model_id) {
  const { error } = await sb.from("watchlist_items").upsert({ list_id, provider, model_id }, { onConflict: "list_id,provider,model_id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function removeItem(list_id, provider, model_id) {
  const { error } = await sb.from("watchlist_items").delete().match({ list_id, provider, model_id });
  if (error) throw error;
}

// ---------- boot ----------
renderAuthSlot();
sb.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
sb.auth.onAuthStateChange((_event, session) => {
  const u = session?.user || null;
  if ((u && u.id) !== (currentUser && currentUser.id)) setUser(u);
});

// Used by the homepage's email forms: send a sign-in link (creates the account on first use).
window.v1SignIn = (email) =>
  sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + "/lists" } });
