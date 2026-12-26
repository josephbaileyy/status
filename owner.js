function createOwner() {
  "use strict";
  var REPO = "https://github.com/josephbaileyy/MINERvA-OmniFold/pull/";
  var TZ = "America/Los_Angeles";
  // Health tiles turn red only when Joseph should act (the one place these thresholds live).
  var ACT = { ratio: 1.5, used_pct: 90, stalled: 1, disk_gb: 20 };
  var modeMeta = document.querySelector('meta[name="omnifold-mode"]');
  var PRIVATE_MODE = !!modeMeta && modeMeta.getAttribute("content") === "private";
  window.__statusErrors = [];
  if (!PRIVATE_MODE) {
    document.body.classList.remove("owner-locked");
    for (const id of ["lock", "attention", "running-s", "usage-s", "agent-usage-s", "health-s", "details-panel"]) $(id).remove();
    return null;
  }
  var pub = null, priv = null, privChecked = false, autoTried = false;
  var PUBLIC_URL = "https://josephrbailey.com/status/";
  // On Joseph's own site the page is a plain file, and only the private data and the sign-in come from the worker's address.
  // Anywhere else (the older private address) the worker serves the page and its data together.
  var OWN_SITE = location.origin === "https://josephrbailey.com";
  var API = OWN_SITE ? "https://api.josephrbailey.com" : "";
  // This browser goes from /status/ straight to the signed-in page while a session lasts. It is a note for the page, not a key.
  function remember(on) { try { if (on) localStorage.setItem("signed-in", "1"); else localStorage.removeItem("signed-in"); } catch (e) { /* storage off: sign in from the public page each time */ } }
  function toPublic() { remember(false); $("lock").hidden = true; location.replace("./"); }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function str(v) { return v == null ? "" : String(v); }
  function section(name, boxId, fn) {
    try { fn(); }
    catch (e) {
      window.__statusErrors.push(name + ": " + (e && e.stack ? String(e.stack).split("\n").slice(0, 3).join(" | ") : e));
      var b = boxId && $(boxId);
      if (b) { b.textContent = ""; b.appendChild(el("span", "sec-err", "This section could not be displayed (" + (e && e.message ? e.message : e) + ").")); }
    }
  }

  /* ---------- time ---------- */
  var DAY = /^(\d{4})-(\d{2})-(\d{2})$/, fmt = {};
  function parts(ms, opt) {
    var k = JSON.stringify(opt);
    if (!fmt[k]) fmt[k] = new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: TZ }, opt));
    var o = {}; fmt[k].formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; }); return o;
  }
  function ptDate(ms) { var p = parts(ms, { year: "numeric", month: "2-digit", day: "2-digit" }); return p.year + "-" + p.month + "-" + p.day; }
  // A time value: {ms, end, date, timed}. A date-only value is that calendar day (ends at the end of the day, Pacific).
  function when(s) {
    s = str(s); if (!s) return null;
    var m = DAY.exec(s);
    if (m) return { ms: Date.UTC(+m[1], +m[2] - 1, +m[3], 20), end: Date.UTC(+m[1], +m[2] - 1, +m[3] + 1, 8), date: s, timed: false };
    var ms = Date.parse(s); if (isNaN(ms)) return null;
    return { ms: ms, end: ms, date: ptDate(ms), timed: true };
  }
  function dayWord(date) {
    var now = Date.now(), today = ptDate(now), tom = ptDate(now + 86400000), yest = ptDate(now - 86400000);
    if (date === today) return "today"; if (date === tom) return "tomorrow"; if (date === yest) return "yesterday";
    var m = DAY.exec(date), noon = Date.UTC(+m[1], +m[2] - 1, +m[3], 12);
    var far = Math.abs(noon - now) > 6 * 86400000, ages = Math.abs(noon - now) > 180 * 86400000;
    var o = { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" };
    if (far) { delete o.weekday; if (ages) o.year = "numeric"; }
    return new Date(noon).toLocaleDateString("en-US", o);
  }
  function clock(ms) { var p = parts(ms, { hour: "numeric", minute: "2-digit" }); return (p.minute === "00" ? p.hour : p.hour + ":" + p.minute) + " " + p.dayPeriod; }
  function show(w) { if (!w) return ""; var d = dayWord(w.date); return w.timed ? d + " " + clock(w.ms) : d; }
  // Raw UTC stamps inside a sentence read as Pacific time.
  function tidy(s) { return str(s).replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z/g, function (t) { return show(when(t)); }); }
  // What the reader opened stays open across the 2-minute refresh.
  var opened = {};
  function fold(key, cls, head) {
    var d = el("details", cls); d.open = !!opened[key];
    d.addEventListener("toggle", function () { opened[key] = d.open; });
    var sm = el("summary", null, typeof head === "string" ? head : null); if (typeof head !== "string") head.forEach(function (x) { sm.appendChild(x); });
    d.appendChild(sm); return d;
  }
  function slipped(o, e) { return !o || !e ? 0 : e.timed && o.timed ? (e.ms - o.ms) / 3600000 : (e.date > o.date ? (e.end - o.end) / 3600000 : 0); }
  function ago(iso) {
    var s = (Date.now() - Date.parse(iso)) / 1000; if (!isFinite(s) || s <= -300) return "";
    return s < 90 ? "just now" : s < 5400 ? Math.round(s / 60) + " min ago" : s < 129600 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " days ago";
  }

  /* ---------- lock ---------- */
  function renderLock(msg) {
    var box = $("lock"); box.textContent = ""; box.hidden = false;
    if (PRIVATE_MODE) box.className = "card lock" + (priv ? "" : " big");
    if (priv) {
      box.appendChild(el("span", "sub", "Private view, data from " + ago(priv.updated_utc)));
      var lk = el("button", "linkbtn", "Lock"); lk.type = "button"; lk.addEventListener("click", lock); box.appendChild(lk); return;
    }
    if (PRIVATE_MODE) {
      if (!privChecked && !msg) { box.appendChild(el("span", "sub", "Checking\u2026")); return; }
      box.appendChild(el("span", "sub", msg || "Mission Control · Owner view"));
      var b = el("button", "btn", "Unlock (Face ID)"); b.type = "button"; b.id = "unlock";
      if (!window.PublicKeyCredential) { b.disabled = true; b.title = "This browser has no passkey support"; }
      b.addEventListener("click", function () { unlock(false); }); box.appendChild(b);
      if (/^https:\/\//.test(PUBLIC_URL)) { var q = el("a", "quiet", "\u2190 Public status"); q.href = OWN_SITE ? "./" : PUBLIC_URL; if (OWN_SITE) q.addEventListener("click", function () { remember(false); }); box.appendChild(q); }
    }
  }

  /* ---------- 2. needs you (private) ---------- */
  function renderNeeds() {
    var s = $("needs-s"), box = $("needs"); box.textContent = "";
    s.hidden = !priv; if (!priv) return;
    var key = function (n) { var t = Date.parse(n.deadline_utc); return isNaN(t) ? Infinity : t; };  /* no deadline sorts last */
    var items = (priv.needs_you || []).slice().sort(function (a, b) { var x = key(a), y = key(b); return x === y ? 0 : (x < y ? -1 : 1); });
    box.className = "card need" + (items.length ? "" : " none");
    if (!items.length) {
      var nx = priv.next_for_you || {};
      box.appendChild(el("div", "what", "Nothing."));
      if (str(nx.what)) box.appendChild(el("div", "else", "Next for you: " + show(when(nx.utc)) + ", " + str(nx.what)));
      return;
    }
    var mine = items.filter(function (n) { return !str(n.waiting_on); }), others = items.filter(function (n) { return str(n.waiting_on); });
    if (!mine.length) { box.className = "card need none"; box.appendChild(el("div", "what", "Nothing for you right now.")); }
    else box.appendChild(needList(mine));
    if (others.length) { box.appendChild(el("div", "need-h", "Waiting on others")); box.appendChild(needList(others)); }
  }
  function needList(items) {
    var ul = el("ul");
    items.forEach(function (n) {
      const li = el("li"), w = when(n.deadline_utc);
      const title = el("span", "what", tidy(n.what));
      const due = el("span", "by", w ? "By " + show(w) : "Whenever you choose");
      const waiting = str(n.waiting_on);
      if (waiting) {
        li.append(title, el("div", "else", "Waiting on: " + waiting));
        if (w) li.appendChild(due);
        ul.appendChild(li);
        return;
      }
      const note = str(n.if_no_answer) && "If not: " + tidy(n.if_no_answer);
      if (note) {
        const row = fold("need:" + n.what, null, [title, due]);
        row.appendChild(el("div", "else", note));
        li.appendChild(row);
      } else li.append(title, due);
      ul.appendChild(li);
    });
    return ul;
  }

  /* ---------- 3. running ---------- */
  function n(x) { return Number(x).toLocaleString("en-US"); }
  function renderRunning() {
    var box = $("running"); box.textContent = "";
    var rs = Array.isArray(pub.running) ? pub.running : [];
    var now = Date.now(), back = rs.map(function (r) { return { r: r, w: when(r.back_at_utc) }; })
      .filter(function (x) { return x.w && x.w.ms > now; }).sort(function (a, b) { return a.w.ms - b.w.ms; })[0];
    if (back) box.appendChild(el("div", "back", "Be back at the computer around " + show(back.w) + " (" + str(back.r.label) + ")"));
    var running = rs.filter(function (r) { return r.state === "running"; }), next = rs.filter(function (r) { return r.state !== "running"; });
    if (!running.length) box.appendChild(el("div", "run", "No big jobs running."));
    running.concat(next).forEach(function (r) {
      var d = el("div", "run" + (r.state === "running" ? "" : " is-next")), h = el("div", "run-head");
      h.appendChild(el("span", "run-label", (r.state === "running" ? "" : "Next: ") + str(r.label)));
      if (str(r.where)) h.appendChild(el("span", "where", str(r.where)));
      d.appendChild(h);
      var counted = r.total != null && r.done != null;
      if (counted) { var bar = el("div", "bar"), i = el("i"); i.style.width = Math.min(100, 100 * r.done / r.total).toFixed(1) + "%"; bar.appendChild(i); d.appendChild(bar); }
      var meta = el("div", "run-meta");
      if (counted) { meta.appendChild(el("b", null, n(r.done) + "/" + n(r.total) + " " + str(r.unit))); }
      var w = when(r.eta_utc);
      var bits = [w ? (r.state === "running" ? "done ~" : "~") + show(w) : "", str(r.note)].filter(Boolean);
      if (bits.length) meta.appendChild(document.createTextNode((counted ? " · " : "") + bits.join(" · ")));
      if (meta.childNodes.length) d.appendChild(meta);
      box.appendChild(d);
    });
  }

  /* ---------- 5b. usage meters (private): bar = % left; line = what even use down to zero at the reset would leave now ---------- */
  function resetMs(m) {
    return Date.parse(str(m.resets_utc).replace(/(T\d\d:\d\d)$/, "$1Z"));
  }
  function at(ms) { return show(when(new Date(ms).toISOString().slice(0, 16) + "Z")); }
  function meter(m, projection, now) {
    // A limit that has reset since the reading is unknown until the next one.
    const reset = resetMs(m), used = reset < now ? null : m.used_pct;
    const cap = projection?.n >= 3 ? Date.parse(projection.caps_utc) : NaN;
    const pace = m.window_s > 0 && Number.isFinite(reset)
      ? Math.max(0, Math.min(100, 100 - (reset - now) / (10 * m.window_s))) : null;
    const full = used >= 100;
    const ahead = pace != null && used > pace + 2;
    const warning = reset < now ? 0 : full ? 3 : cap < reset - 1800000 ? 2 : 0;
    return { used, reset, cap, pace, warning, color: full ? " full" : ahead ? " ahead" : "" };
  }
  function meterBar(m) {
    const bar = el("div", "u-track");
    if (!Number.isFinite(m?.used)) return bar;
    const fill = el("div", "u-fill" + m.color);
    fill.style.width = Math.max(0, Math.min(100, 100 - m.used)) + "%";
    bar.appendChild(fill);
    // An empty bar has nothing to color, so the track turns red.
    if (m.used >= 100) bar.classList.add("out");
    bar.title = percent(m) + " left";
    if (m.pace != null) {
      const line = el("div", "u-pace");
      line.style.left = 100 - m.pace + "%";
      line.title = "Even use would leave " + Math.round(100 - m.pace) + "%";
      bar.appendChild(line);
    }
    return bar;
  }
  function percent(m) {
    if (!Number.isFinite(m?.used)) return "—";
    const left = Math.max(0, 100 - m.used);
    return left > 0 && left < 1 ? "<1%" : Math.round(left) + "%";
  }
  function limitKeys(values) {
    return values.geminiSession || values.geminiWeekly ? ["geminiSession", "geminiWeekly"] : ["session", "weekly"];
  }
  function renderUsage() {
    const box = $("usage"), a = priv.accounts;
    box.replaceChildren();
    $("usage-s").hidden = !a?.meters;
    if (!a?.meters) return;
    $("usage-age").textContent = ago(a.written_utc);
    const names = { geminiSession: "Gemini 5h", geminiWeekly: "Gemini weekly", nonGeminiSession: "Other 5h",
      nonGeminiWeekly: "Other weekly", session: "5-hour", weekly: "Weekly", fable: "Fable weekly" };
    const now = Date.now(), projections = a.projections || [];
    const accounts = Object.entries(a.meters).map(([account, values]) => {
      const meters = new Map();
      let worst;
      for (const [key, value] of Object.entries(values)) {
        if (!value) continue;
        const p = projections.find(x => x.account === account && x.meter === key);
        const m = meter(value, p, now);
        meters.set(key, m);
        if (m.warning && (!worst || m.warning > worst.warning ||
            (m.warning === worst.warning && m.cap < worst.cap))) worst = { ...m, name: names[key] || key };
      }
      return { account, meters, worst, severity: worst?.warning || 0 };
    }).sort((x, y) => y.severity - x.severity || x.worst?.cap - y.worst?.cap);
    const head = el("div", "ac ac-head");
    for (const title of ["Account", "5-hour left", "Weekly left"]) head.appendChild(el("span", null, title));
    box.appendChild(head);
    const all = fold("meters", "fold", "Every meter");
    for (const { account, meters, worst, severity } of accounts) {
      const row = el("div", "ac sev" + severity);
      row.appendChild(el("span", "ac-n", account));
      for (const key of limitKeys(a.meters[account])) {
        const m = meters.get(key), cell = el("div", "ac-meter");
        if (Number.isFinite(m?.used)) cell.appendChild(meterBar(m));
        cell.appendChild(el("span", "u-pct", percent(m)));
        row.appendChild(cell);
      }
      if (worst) {
        const message = (severity === 3 ? "out now" : worst.cap < now ? "may be out" : "runs out " + at(worst.cap)) +
          (Number.isFinite(worst.reset) ? ", back " + at(worst.reset) : "");
        const warning = el("div", "ac-v");
        warning.innerHTML = icon("warn");
        warning.append(worst.name + " · " + message);
        row.appendChild(warning);
      }
      box.appendChild(row);
      all.appendChild(el("div", "u-acct", account));
      for (const [key, m] of meters) {
        const line = el("div", "u-row");
        line.append(el("span", "u-name", names[key] || key), meterBar(m),
          el("span", "u-pct", percent(m) + (Number.isFinite(m.used) ? " left" : "")));
        if (Number.isFinite(m.reset)) line.appendChild(el("div", "u-sub", "Resets " + at(m.reset)));
        all.appendChild(line);
      }
    }
    const credits = [];
    for (const [name, entries] of Object.entries(a.credits || {}))
      for (const value of Object.values(entries)) if (value > 0) credits.push(name + " " + value);
    box.appendChild(el("div", "u-key", "The line shows what even use would leave by now. White: less than that is left. Red: used up."));
    if (credits.length) all.appendChild(el("div", "u-key", "Limit-reset credits · " + credits.join(", ")));
    box.appendChild(all);
  }

  const millions = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
  function compact(value) {
    if (!Number.isFinite(value)) return "—";
    if (value < 1000) return String(value);
    return value < 999500 ? Math.round(value / 1000) + "k" : millions.format(value);
  }
  function reading(lane) {
    const u = lane?.usage;
    if (!u || !(Date.parse(u.measured_utc) >= Date.now() - 7200000)) return null;
    return u;
  }
  function metrics(u) {
    return [u.turns_1h, u.context_tokens, u.new_tokens_1h].map(compact);
  }
  function contextFraction(u) {
    if (!Number.isFinite(u.context_tokens) || !Number.isFinite(u.context_limit) || u.context_limit <= 0) return null;
    return Math.max(0, Math.min(1, u.context_tokens / u.context_limit));
  }
  function mapStyle(id) {
    const u = reading(priv?.lanes?.[id]);
    if (!u) return null;
    const tokens = Number.isFinite(u.new_tokens_1h) ? Math.max(0, Math.min(1e6, u.new_tokens_1h)) : null;
    const dotScale = tokens == null ? 1 : 0.6 + 1.4 * Math.sqrt(tokens / 1e6);
    const dots = Number.isFinite(u.turns_1h) ? Math.max(0, Math.min(4, Math.ceil(u.turns_1h / 25))) : 0;
    return { dots, dotScale, fraction: contextFraction(u) };
  }
  // Messages an agent exchanged with each other agent in the last 24 hours, both directions, most first.
  function talks(id) {
    const lanes = priv?.lanes || {}, totals = new Map();
    const received = (name) => {
      const r = Object.hasOwn(lanes, name) ? lanes[name]?.received_24h : null;
      return r && Date.parse(r.measured_utc) >= Date.now() - 7200000 ? r.from || {} : {};
    };
    const add = (name, n) => { if (name !== id && Number.isFinite(n) && n > 0) totals.set(name, (totals.get(name) || 0) + n); };
    for (const [name, n] of Object.entries(received(id))) add(name, n);
    for (const name of Object.keys(lanes)) if (Object.hasOwn(received(name), id)) add(name, received(name)[id]);
    return [...totals].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  }
  function accountBars(box, account) {
    const accounts = priv.accounts?.meters;
    if (!accounts || !account) return;
    const keys = Object.keys(accounts);
    const matches = keys.filter(k => k.endsWith(" " + account));
    const key = keys.includes(account) ? account : matches.length === 1 ? matches[0] : null;
    if (!key) return;
    const values = accounts[key], line = el("div", "agent-limits");
    limitKeys(values).forEach((k, i) => {
      if (!Number.isFinite(values[k]?.used_pct)) return;
      const m = meter(values[k], null, Date.now());
      const cell = el("div", "agent-limit");
      cell.append(el("span", null, (i ? "Weekly" : "5h") + " · " + percent(m) + " left"), meterBar(m));
      line.appendChild(cell);
    });
    if (line.childElementCount) box.appendChild(line);
  }
  function agentName(id) {
    const entry = pub.hierarchy.find(x => x.name === id);
    return Object.hasOwn(roles, id) && !roles[id].auto ? label(id) :
      plain(entry?.plain_name) || roles[id]?.[2] || id.replaceAll("-", " ");
  }
  function renderAgentUsage() {
    const box = $("agent-usage");
    box.replaceChildren();
    const rows = [];
    for (const [id, lane] of Object.entries(priv.lanes || {})) {
      const u = reading(lane);
      if (!u) continue;
      rows.push({ name: agentName(id), u });
    }
    $("agent-usage-s").hidden = !rows.length;
    if (!rows.length) return;
    const newest = Math.max(...rows.map(r => Date.parse(r.u.measured_utc)));
    $("agent-age").textContent = ago(new Date(newest).toISOString());
    rows.sort((a, b) => (b.u.turns_1h ?? -1) - (a.u.turns_1h ?? -1) || a.name.localeCompare(b.name));
    function table(items) {
      const grid = el("table", "agent-stats");
      const header = grid.createTHead().insertRow();
      for (const title of ["Agent", "Turns/h", "Context", "New tokens/h"]) header.appendChild(el("th", null, title));
      const body = grid.createTBody();
      for (const { name, u } of items) {
        const row = body.insertRow();
        for (const value of [name, ...metrics(u)]) row.insertCell().textContent = value;
      }
      return grid;
    }
    const active = rows.filter(r => r.u.turns_1h >= 1);
    if (active.length) box.appendChild(table(active));
    const quiet = rows.slice(active.length);
    if (quiet.length) {
      const more = fold("quiet", "fold", quiet.length + (quiet.length === 1 ? " quiet agent" : " quiet agents"));
      more.appendChild(table(quiet));
      box.appendChild(more);
    }
    box.appendChild(el("p", "u-key", "New tokens: text read or written for the first time. Re-read context isn't counted."));
  }

  /* ---------- 5. health (private) ---------- */
  // Only explicit, unexpired usage limits belong here. Never infer them from an error.
  var usageTimer;
  function usageGroups(items, now) {
    var groups = new Map();
    (Array.isArray(items) ? items : []).forEach(function (item) {
      if (!item || typeof item.name !== "string" || !item.name.trim()) return;
      if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/.test(item.back_utc)) return;
      var back = Date.parse(item.back_utc);
      if (!(back > now)) return;
      if (!groups.has(back)) groups.set(back, new Set());
      groups.get(back).add(item.name.trim());
    });
    return Array.from(groups).sort(function (a, b) { return a[0] - b[0]; });
  }
  function renderHealth() {
    clearTimeout(usageTimer);
    var s = $("health-s"), box = $("health"); box.textContent = "";
    s.hidden = !priv; if (!priv) return;
    var h = priv.health || {}, ea = h.estimate_accuracy || {}, sl = h.stalled_lanes || {}, dk = h.disk_free_gb || {}, cw = h.cert_watcher || {};
    var rows = [];
    function line(act, text, sub, title) { var d = el("div", "hl" + (act ? " act" : ""), text); if (sub) d.appendChild(el("div", "m", sub)); if (title) d.title = title; rows.push({ a: act, d: d }); }
    // A bare name is an error. "name (idle N h)" is an agent gone silent, whatever its state:
    // the script pauses an agent after three silent hours. Agents quiet on purpose aren't in this list.
    var errs = [], idle = [];
    (Array.isArray(sl.names) ? sl.names : []).forEach(function (v) { var m = /^(.*?) \(idle ([\d.]+) h\)$/.exec(str(v)); if (m) idle.push({ id: m[1], hours: +m[2] }); else errs.push(str(v)); });
    idle = idle.filter(function (x) { return errs.indexOf(x.id) < 0; }).sort(function (a, b) { return b.hours - a.hours; });
    if (errs.length) line(true, errs.length + (errs.length === 1 ? " agent" : " agents") + " stopped on an error: " + errs.map(agentName).join(", "), "In the last 3 hours.", str(sl.basis));
    if (idle.length) line(idle.length >= ACT.stalled, idle.length + (idle.length === 1 ? " agent" : " agents") + " silent: " + idle.map(function (x) { return agentName(x.id) + ", " + (Math.round(x.hours * 10) / 10) + " h"; }).join("; "), "", str(sl.basis));
    if (!errs.length && !idle.length) line(false, "No agent has stalled", "", str(sl.basis));
    var now = Date.now(), waits = usageGroups(h.waiting_for_usage, now);
    waits.forEach(function (group) {
      var back = group[0], date = ptDate(back);
      var day = date === ptDate(now) ? "" : dayWord(date) + " ";
      line(false, "Waiting for usage, back " + day + new Date(back).toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }) + " PT · " + Array.from(group[1]).join(", "));
    });
    if (waits.length) usageTimer = setTimeout(renderHealth, Math.min(2147483647, waits[0][0] - now + 1));
    var g = dk.value; line(g != null && g < ACT.disk_gb, g == null ? "Free disk not measured" : Math.round(g) + " GB of disk free", "", str(dk.where));
    var c = cw.count; line(!!c, c == null ? "Key watcher not measured" : c ? c + " alerts from the key watcher" : "No alerts from the key watcher", c ? "Last: " + str(cw.value) : "", str(cw.where));
    var r = ea.ratio; line(r != null && r > ACT.ratio, r == null ? "Time estimates not measured" : "Work takes " + r.toFixed(2) + "× its estimate", r == null ? "" : "Median of " + ea.n + " items", str(ea.basis));
    var alerts = $("alerts");
    alerts.replaceChildren();
    rows.filter(row => row.a).forEach(row => alerts.appendChild(el("p", "alert", row.d.firstChild.textContent)));
    alerts.hidden = !alerts.childElementCount;
    rows.sort(function (x, y) { return y.a - x.a; }).forEach(function (x) { box.appendChild(x.d); });
  }

  /* ---------- 6. agents ---------- */
  var HOSTS = { laptop: "laptop", "hub-vm": "hub VM", cloud: "cloud" };
  function doing(x) { var p = priv && priv.lanes && priv.lanes[x.name]; return str((p && p.doing) || x.doing); }
  // These notes are written by hand, so one leads the panel only while its date shows it's recent.
  const DOING_MAX_AGE = 24 * 3600000;
  function task(x) {
    const p = priv?.lanes?.[x.name], text = doing(x).trim();
    const utc = p?.doing_utc || (text && text === str(p?.blurb).trim() ? p.blurb_utc : null);
    const age = Date.now() - Date.parse(utc);
    return { text, utc, current: !!text && age > -300000 && age < DOING_MAX_AGE };
  }
  // The current task becomes the heading, or the agent's role when no recent task is known.
  function headline(box, x) {
    const head = box.querySelector(".bhead"), title = head?.querySelector("h2"), role = box.querySelector(".brole");
    if (!title || !role) return;
    const t = task(x);
    title.replaceWith(el("span", "bname", title.textContent));
    title.className = "btask";
    title.textContent = t.current ? t.text : role.textContent;
    head.after(title);
    if (t.current) title.after(el("p", "m bage", "Task noted " + ago(t.utc)));
    else role.remove();
  }
  function detail(x) {
    var d = el("div", "ndetail"), p = priv && priv.lanes && priv.lanes[x.name];
    const u = reading(p);
    if (u) {
      const [turns, context, tokens] = metrics(u);
      const fraction = contextFraction(u);
      const pct = fraction == null ? "" : " (" + Math.round(fraction * 100) + "%)";
      d.appendChild(el("p", "agent-rate", turns + " turns/h, " + context + " context" + pct + ", " + tokens + " new tokens/h"));
    }
    const people = talks(x.name);
    if (people.length) {
      const more = people.length > 5 ? ", " + (people.length - 5) + " more" : "";
      d.appendChild(el("p", "agent-rate", "Messages in 24 h: " + people.slice(0, 5).map(t => agentName(t.id) + " " + t.count).join(", ") + more));
    }
    accountBars(d, p?.account);
    const t = task(x), work = t.text;
    const note = p && ago(p.blurb_utc) && Date.now() - Date.parse(p.blurb_utc) < 172800000 && str(p.blurb).trim();
    // A task in the heading isn't repeated here. An old or undated one is.
    if (work && !t.current && work !== note)
      d.appendChild(el("p", "m", (ago(t.utc) ? "Earlier task: " + work + " (" + ago(t.utc) : "Task: " + work + " (date not recorded") + ")"));
    if (note && !(t.current && note === work)) d.appendChild(el("p", null, note + " (" + ago(p.blurb_utc) + ")"));
    d.appendChild(el("p", "m", [str(p && p.area) || str(x.area), x.state, HOSTS[x.host] || str(x.host), p && p.account, p && p.model, p && p.effort && !/^(-|unrecorded)$/.test(p.effort) ? p.effort + " effort" : ""].filter(function (v) { return v && v !== "-"; }).join(" · ")));
    return d;
  }
  /* ---------- details (private) ---------- */
  function renderMore() {
    var more = $("more"), body = $("more-body"); body.textContent = "";
    more.hidden = !priv; if (!priv) return;
    function block(title, rows, f) {
      if (!rows || !rows.length) return;
      body.appendChild(el("div", "dl-h", title)); var w = el("div");
      rows.forEach(function (r) { var d = el("div", "log-entry"); f(d, r); w.appendChild(d); }); body.appendChild(w);
    }
    function pr(d, num) { var a = el("a", null, "#" + num); a.href = REPO + encodeURIComponent(str(num)); d.appendChild(a); d.appendChild(document.createTextNode(" ")); }
    block("Queue", priv.queue, function (d, q) { if (q.pr) pr(d, q.pr); d.appendChild(document.createTextNode(str(q.what))); if (str(q.state)) d.appendChild(el("div", "m", str(q.state))); });
    block("Recently merged", (priv.recent_merges || []).slice(0, 8), function (d, m) { pr(d, m.pr); d.appendChild(document.createTextNode(str(m.title) + " ")); d.appendChild(el("span", "m", ago(m.merged_utc))); });
    block("Plans", priv.plans, function (d, p) { d.appendChild(el("b", null, str(p.label) + ": ")); d.appendChild(document.createTextNode(str(p.text))); });
    var tl = (priv.timeline || []).slice().sort(function (a, b) { var x = when(a.utc), y = when(b.utc); return (x ? x.ms : 9e15) - (y ? y.ms : 9e15); });
    var old = tl.filter(function (t) { var w = when(t.utc); return w && w.end < Date.now(); }).length;
    tl = tl.filter(function (t) { var w = when(t.utc); return !w || w.end >= Date.now(); });
    block("Timeline" + (old ? " (" + old + " past entries not shown)" : ""), tl, function (d, t) {
      d.appendChild(el("b", null, str(t.label))); if (t.joseph) d.appendChild(el("span", "jo-tag", "you"));
      d.appendChild(el("div", "m", [show(when(t.utc)) || "no time yet", t.est, "basis: " + str(t.basis), "finish line: " + str(t.finish_line)].filter(Boolean).join(" · ")));
    });
  }

  /* ---------- private layer: passkey unlock against the worker (API, or the address this page is served from) ---------- */
  function b64u(buf) { var u = new Uint8Array(buf), s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s) { s = str(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function api(path, body) {
    return fetch(API + path, { method: body === undefined ? "GET" : "POST", credentials: API ? "include" : "same-origin", cache: "no-store",
      headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  }
  function loadPrivate(quiet) {
    if (!PRIVATE_MODE) return Promise.resolve();
    return api("/api/private").then(function (r) {
      if (r.status === 401) { priv = null; privChecked = true; if (!autoTried) { autoTried = true; setTimeout(function () { unlock(true); }, 0); } return; }
      if (!r.ok) throw new Error("private data: HTTP " + r.status);
      return r.json().then(function (j) { priv = j; privChecked = true; });
    }).then(function () { renderAll(); }, function (e) { if (!quiet) section("lock", "lock", function () { renderLock(String(e.message || e)); }); });
  }
  function unlock(auto) {
    var b = $("unlock"); if (b) b.disabled = true;
    api("/api/login/options", {}).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(function (o) {
      return navigator.credentials.get({ publicKey: { challenge: unb64u(o.challenge), rpId: o.rpId, timeout: o.timeout, userVerification: o.userVerification,
        allowCredentials: (o.allowCredentials || []).map(function (c) { return { type: c.type, id: unb64u(c.id), transports: c.transports }; }) } });
    }).then(function (c) {
      var r = c.response;
      return api("/api/login/verify", { id: c.id, rawId: b64u(c.rawId), type: c.type, authenticatorAttachment: c.authenticatorAttachment || undefined,
        clientExtensionResults: c.getClientExtensionResults ? c.getClientExtensionResults() : {},
        response: { clientDataJSON: b64u(r.clientDataJSON), authenticatorData: b64u(r.authenticatorData), signature: b64u(r.signature),
                    userHandle: r.userHandle ? b64u(r.userHandle) : undefined } });
    }).then(function (r) { if (!r.ok) throw new Error(r.status === 401 ? "passkey not accepted" : "HTTP " + r.status); return loadPrivate(false); })
      .catch(function (e) { if (auto) { section("lock", "lock", function () { renderLock(); }); return; } section("lock", "lock", function () { renderLock("Unlock failed: " + (e && e.name === "NotAllowedError" ? "cancelled, or no passkey on this device" : (e && e.message) || e)); }); });
  }
  function lock() { api("/api/logout", {}).then(function () { priv = null; renderAll(); }, function () { priv = null; renderAll(); }); }

  let started = false, signingIn = false;
  function renderAll() {
    renderLock();
    document.body.classList.toggle("owner-locked", !priv);
    // On Joseph's site there is a public page to go back to: after locking, or when the remembered session has ended.
    if (!priv && OWN_SITE && (started || !signingIn)) return toPublic();
    if (priv && OWN_SITE) remember(true);
    if (!priv) {
      // Discard the dashboard and all cached private state on lock or session expiry.
      if (started) {
        // Start in a fresh locked document without triggering an automatic sign-in.
        history.replaceState(null, "", "#locked");
        location.reload();
      }
      window.__statusRendered = true;
      return;
    }
    if (!started) {
      started = true;
      startDashboard();
    } else {
      refresh();
    }
  }

  function panels(status) {
    pub = status;
    if (!priv) return [];
    section("needs", "needs", renderNeeds);
    section("jobs", "running", renderRunning);
    section("usage", "usage", renderUsage);
    section("agent usage", "agent-usage", renderAgentUsage);
    section("health", "health", renderHealth);
    section("more", "more-body", renderMore);
    $("details-panel").hidden = !$("more-body").childElementCount;
    return Array.isArray(priv.campaigns) ? priv.campaigns : [];
  }

  function agent(box, id) {
    if (!priv || !pub) return;
    const lane = pub.hierarchy.find(x => x.name === id);
    if (!lane) return;
    headline(box, lane);
    box.appendChild(detail(lane));
  }

  function init() {
    document.querySelector(".ring-note").textContent = ", and the ring shows how full it is";
    $("legend").querySelector(".usage-key").replaceChildren("Size and ring: context", el("br"), "Dots: turns/h · Bigger dots: more new tokens/h");
    $("legend").appendChild(el("span", "talk-key", "Blue lines: messages in 24 h, thicker is more"));
    const phone = matchMedia("(max-width: 660px)");
    function placeAttention() {
      if (phone.matches) $("map").before($("attention"));
      else $("digest").prepend($("attention"));
    }
    phone.addEventListener("change", placeAttention);
    placeAttention();
    if (OWN_SITE) {
      // One address on the screen: /status/. Only a tap on "Sign in" asks for Face ID by itself.
      signingIn = location.hash === "#signin";
      history.replaceState(null, "", "./" + (signingIn ? "" : location.hash));
      autoTried = !signingIn;
      const link = document.querySelector('dialog a[href="' + PUBLIC_URL + '"]');
      link.href = "./";
      link.addEventListener("click", function () { remember(false); });
      renderLock();
      loadPrivate(false);
    } else if (location.hash === "#locked") {
      history.replaceState(null, "", location.pathname);
      privChecked = autoTried = true;
      renderAll();
    } else {
      renderLock();
      loadPrivate(false);
    }
  }
  async function poll() {
    // loadPrivate handles errors internally. A successful JSON read replaces priv,
    // while an expired session clears it and returns to the locked page.
    const previous = priv;
    await loadPrivate(false);
    if (priv && priv === previous) {
      section("agent usage", "agent-usage", renderAgentUsage);
      offline = true;
      renderConnection();
    }
  }
  return { init, panels, agent, poll, mapStyle, talks };
}
