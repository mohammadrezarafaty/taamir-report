// Comment boxes for every section, reel card and page card.
// With a Firebase config in firebase-config.js, comments are shared live with everyone.
// Without it, they are kept in this browser only.
const CFG = window.FIREBASE_CONFIG || {};
const LIVE = !!(CFG.apiKey && CFG.projectId);
const KEY = "hv-comments-v1", NKEY = "hv-comment-name";
const MAXN = 60, MAXX = 2000;

const ex = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const when = t => { const d = new Date(t); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
const getName = () => { try { return localStorage.getItem(NKEY) || ""; } catch (e) { return ""; } };
const msg = m => { const s = document.getElementById("cmmsg"); if (s) { s.textContent = m; clearTimeout(msg.t); msg.t = setTimeout(() => s.textContent = "", 5000); } };

// ---- where the boxes go ----
const targets = [];
const add = (el, id, label, where) => { if (!el) return; const b = document.createElement("div"); b.className = "cm " + (where || ""); b.dataset.id = id; b.dataset.label = label; el.appendChild(b); targets.push(b); };
add(document.querySelector("header .hero>div"), "s-intro", "Intro", "on-band");
[["formula", "Formula"], ["patterns", "Patterns"], ["videos", "Global: 20 reels"], ["pages", "Global: 10 pages"], ["playbook", "Global: template"], ["taamir", "Taamir formula"], ["method", "Method"]]
  .forEach(([id, l]) => add(document.querySelector("#" + id + " .in"), "s-" + id, l));
const uae = document.querySelector("#uae .in");
if (uae) {
  const hs = [...uae.querySelectorAll(":scope>h2,:scope>h3")];
  const names = ["UAE: overview", "UAE: big difference", "UAE: six differences", "UAE: formula fit", "UAE: 20 reels", "UAE: 10 pages", "UAE: template"];
  hs.forEach((h, i) => { const host = document.createElement("div"); host.className = "cmhost"; uae.insertBefore(host, hs[i + 1] || null); add(host, "s-uae-" + i, names[i] || h.textContent); });
}
const code = a => (a && a.href.match(/\/(?:reel|p)\/([^/]+)/) || [])[1];
document.querySelectorAll("#vids .card,#uvids .card").forEach(c => {
  const u = c.closest("#uvids") ? "u" : "g", h = c.querySelector(".h")?.textContent || "";
  add(c, "r-" + u + "-" + (code(c.querySelector("a.ig")) || h), (u === "u" ? "UAE reel " : "Reel ") + c.querySelector(".rk")?.textContent + " " + h, "in-card");
});
document.querySelectorAll("#pgs .pg,#upgs .pg").forEach(p => {
  const u = p.closest("#upgs") ? "u" : "g", h = (p.querySelector(".hd")?.textContent || "").split(" ")[0];
  add(p.querySelector(".side"), "p-" + u + "-" + h, (u === "u" ? "UAE page " : "Page ") + h, "in-card");
});

// ---- storage: live (Firestore) or local ----
let db = {}, modeErr = "";          // id -> [{n, x, t, key}]
let store;
if (LIVE) {
  try {
    const V = "10.12.2";
    const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
    const fs = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
    const fdb = fs.getFirestore(initializeApp(CFG));
    const col = fs.collection(fdb, "comments");
    store = {
      live: true,
      add: (id, n, x) => fs.addDoc(col, { id, n, x, t: fs.serverTimestamp() }),
      remove: null
    };
    fs.onSnapshot(fs.query(col, fs.orderBy("t")), snap => {
      const next = {};
      snap.forEach(d => { const v = d.data({ serverTimestamps: "estimate" }); if (!v.id) return; (next[v.id] = next[v.id] || []).push({ n: v.n, x: v.x, t: v.t?.toMillis ? v.t.toMillis() : Date.now(), key: d.id }); });
      db = next; redrawAll();
    }, err => { modeErr = "Could not load shared comments (" + err.code + ")."; setMode(); });
  } catch (e) { store = null; modeErr = "Could not reach the comment server, so comments stay in this browser for now."; }
}
if (!store) {
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; } };
  db = load();
  store = {
    live: false,
    add: async (id, n, x) => { (db[id] = db[id] || []).push({ n, x, t: Date.now() }); if (!save()) throw new Error("blocked"); redrawAll(); },
    remove: (id, i) => { const l = db[id] || []; l.splice(i, 1); if (!l.length) delete db[id]; save(); redrawAll(); }
  };
  addEventListener("storage", e => { if (e.key === KEY) { db = load(); redrawAll(); } });
}
function setMode() {
  const m = document.getElementById("cmmode");
  if (m) m.textContent = modeErr || (store && store.live ? "Live: every comment is saved at once and everyone with the link sees it." : "Saved in this browser only. Use \"Copy all comments\" to share them.");
}

// ---- drawing ----
const openSet = new Set();
// The form is built once and never rebuilt, so a comment arriving from someone else
// cannot move the cursor, close the phone keyboard or drop unsent text.
const draw = b => {
  const id = b.dataset.id, list = db[id] || [], open = openSet.has(id);
  if (!b.querySelector("form")) {
    b.innerHTML = `<button type="button" class="cmt"></button><div class="cmp"><div class="cml"></div><form class="cmf"><label class="cmlab" for="cmx-${id}">Comment on ${ex(b.dataset.label)}</label><textarea id="cmx-${id}" rows="3" maxlength="${MAXX}" placeholder="Write a comment"></textarea><div class="cmr"><input id="cmn-${id}" type="text" maxlength="${MAXN}" placeholder="Your name" aria-label="Your name"><button type="submit">Save</button></div><div class="cms" role="status"></div></form></div>`;
    b.querySelector("input").value = getName();
  }
  const btn = b.querySelector(".cmt");
  btn.textContent = list.length ? "Comments (" + list.length + ")" : "Add a comment";
  btn.setAttribute("aria-expanded", open);
  b.classList.toggle("open", open);
  b.querySelector(".cmp").hidden = !open;
  const html = list.map((c, i) => `<div class="cmi"><div class="cmh"><b>${ex(c.n || "Anonymous")}</b><span>${when(c.t)}</span>${store && store.remove ? `<button type="button" class="cmd" data-i="${i}" aria-label="Delete this comment">Delete</button>` : ""}</div><p>${ex(c.x)}</p></div>`).join("");
  if (b._html !== html) { b._html = html; b.querySelector(".cml").innerHTML = html; }
};
function redrawAll() {
  targets.forEach(draw);
  const n = Object.values(db).reduce((a, l) => a + l.length, 0);
  const el = document.getElementById("cmcount"); if (el) el.textContent = n ? n + " comment" + (n > 1 ? "s" : "") : "No comments yet";
}
setMode(); redrawAll();

document.addEventListener("click", e => {
  const t = e.target, b = t.closest && t.closest(".cm"); if (!b) return;
  if (t.classList.contains("cmt")) { const id = b.dataset.id; openSet.has(id) ? openSet.delete(id) : openSet.add(id); if (openSet.has(id) && !b.querySelector("input").value) b.querySelector("input").value = getName(); draw(b); if (openSet.has(id)) b.querySelector("textarea").focus({ preventScroll: true }); }
  else if (t.classList.contains("cmd") && store.remove) store.remove(b.dataset.id, +t.dataset.i);
});
document.addEventListener("submit", async e => {
  const f = e.target.closest(".cmf"); if (!f) return; e.preventDefault();
  const b = f.closest(".cm"), ta = f.querySelector("textarea"), btn = f.querySelector("button[type=submit]");
  const x = ta.value.trim().slice(0, MAXX), n = f.querySelector("input").value.trim().slice(0, MAXN);
  const say = m => { f.querySelector(".cms").textContent = m; };
  if (!x) { say("Write a comment first."); ta.focus(); return; }
  try { localStorage.setItem(NKEY, n); } catch (_) { }
  btn.disabled = true; btn.textContent = "Saving…"; say("");
  const slow = setTimeout(() => say("Still saving. Check your internet connection and keep this page open."), 8000);
  try { await store.add(b.dataset.id, n, x); if (ta.value.trim().slice(0, MAXX) === x) ta.value = ""; say("Comment saved."); }
  catch (err) { say("Not saved: " + (err.code || err.message) + ". Your text is still here, please try again."); }
  finally { clearTimeout(slow); btn.disabled = false; btn.textContent = "Save"; }
});
const asText = () => targets.filter(b => (db[b.dataset.id] || []).length).map(b => "## " + b.dataset.label + "\n" + db[b.dataset.id].map(c => "- " + (c.n || "Anonymous") + " (" + when(c.t) + "): " + c.x.replace(/\n/g, " ")).join("\n")).join("\n\n");
document.getElementById("cmcopy")?.addEventListener("click", async () => {
  const t = asText(); if (!t) { msg("Nothing to copy yet."); return; }
  try { await navigator.clipboard.writeText(t); msg("All comments copied."); }
  catch (e) { const a = document.getElementById("cmout"); a.hidden = false; a.value = t; a.select(); msg("Copy blocked: the text is selected below, press Ctrl+C."); }
});
document.getElementById("cmjump")?.addEventListener("click", () => {
  const b = targets.find(b => (db[b.dataset.id] || []).length);
  if (b) { openSet.add(b.dataset.id); draw(b); b.scrollIntoView({ behavior: "smooth", block: "center" }); } else msg("No comments yet.");
});
