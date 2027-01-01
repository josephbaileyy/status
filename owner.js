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
    // An account with limits per model names them like nameSession and nameWeekly.
    const own = Object.keys(values).map(k => /^(?!non[A-Z])(.+)(Session|Weekly)$/.exec(k)).find(m => m && values[m[0]]);
    return own ? [own[1] + "Session", own[1] + "Weekly"] : ["session", "weekly"];
  }
  function limitName(key) {
    const m = /^(non(?=[A-Z]))?(.+?)(Session|Weekly)$/.exec(key), word = s => s.replace(/^./, c => c.toUpperCase());
    return key === "session" ? "5-hour" : key === "weekly" ? "Weekly" : m ? (m[1] ? "Other" : word(m[2])) + (m[3] === "Session" ? " 5h" : " weekly") : word(key) + " weekly";
  }
  function renderUsage() {
    const box = $("usage"), a = priv.accounts;
    box.replaceChildren();
    $("usage-s").hidden = !a?.meters;
    if (!a?.meters) return;
    $("usage-age").textContent = ago(a.written_utc);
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
            (m.warning === worst.warning && m.cap < worst.cap))) worst = { ...m, name: limitName(key) };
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
        const read = Number.isFinite(m.used) ? "" : ago(a.meters[account][key]?.read_utc);
        if (read) line.appendChild(el("div", "u-sub", "Last read " + read));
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
    for (const [t, from, to] of otherMessages()) if (t * 1000 >= Date.now() - DAY_MS && (renamed(from) === id || renamed(to) === id)) add(renamed(from) === id ? renamed(to) : renamed(from), 1);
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
  /* ---------- Agents run by other programs: signed-in data only, joined to the page's own list and map after sign-in ---------- */
  const DAY_MS = 86400000;
  const TEAMS = ["science", "compute", "writing", "operations", "assistant", "platform"];
  // As on the public map, a group has the color of the director it reports to.
  const LED = { science: "science", "results-director": "compute", "note-director": "writing", "ops-director": "operations", desk: "assistant", "platform-director": "platform" };
  const teamOf = a => LED[a.id] || LED[a.boss] || (TEAMS.includes(a.team) ? a.team : null);
  let taken = new Map(), known = new Map(); // names on the page, each with its agent, and the other way round
  function otherAgents() {
    const o = priv?.others, rows = [], names = new Map(taken), ids = new Set();
    if (!o || !Array.isArray(o.agents)) return rows;
    // A list that is no longer renewed says nothing about now.
    const old = !(Date.now() - Date.parse(o.as_of_utc) < 7200000);
    const words = id => id.replace(/-/g, " ").replace(/^./, c => c.toUpperCase()).replace(/^Pr /, "PR ").replace(/^Gibuu /, "GiBUU ");
    for (const a of o.agents) {
      // An agent that is on the page already keeps its name there. A bare id reads as words.
      const given = plain(a?.name), name = known.get(a?.id) || (/^[a-z0-9-]+$/.test(given || "") ? words(given) : given);
      // Two agents of one name would stop the whole map, so the second one stays out.
      if (!name || name.length > 40 || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(a.id) || (names.get(name) ?? a.id) !== a.id || ids.has(a.id)) continue;
      names.set(name, a.id); ids.add(a.id);
      const state = ["running", "stopped", "ended"].includes(a.state) ? a.state : "unknown";
      rows.push({ ...a, name, state: old && state !== "ended" ? "unknown" : state });
    }
    return rows;
  }
  function addOthers(status) {
    const listed = status.hierarchy.filter(x => x && ["running", "paused"].includes(x.state));
    taken = new Map(listed.map(x => [Object.hasOwn(roles, x.name) && !roles[x.name].auto ? label(x.name) : plain(x.plain_name) || x.name.replace(/-/g, " ").replace(/^./, c => c.toUpperCase()), x.name]));
    known = new Map([...taken].map(([name, id]) => [id, name]));
    for (const a of otherAgents()) {
      if (a.state === "ended") continue;
      // The map knows running and paused. The details say when a state isn't known.
      const state = a.state === "running" ? "running" : "paused", entry = listed.find(x => x.name === a.id);
      if (entry) Object.assign(entry, { state, other: a, controlled_by: str(a.boss) || entry.controlled_by });
      else {
        // The page may still list it as closed; the newer entry replaces that one.
        const before = status.hierarchy.findIndex(x => x?.name === a.id);
        if (before >= 0) status.hierarchy.splice(before, 1);
        status.hierarchy.push({ name: a.id, controlled_by: str(a.boss), state,
        plain_name: a.name, plain_role: str(a.role), other: a });
      }
    }
  }
  // Messages with these agents in the last 24 hours: [seconds since 1970, sender, receiver, size in tokens]. No text.
  function otherMessages() {
    const list = priv?.others?.messages;
    return (Array.isArray(list) ? list : []).filter(m => Array.isArray(m) && Number.isInteger(m[0]) && m[1] !== m[2] && m[3] > 0);
  }
  function traffic(id) {
    let sent = 0, received = 0;
    for (const [t, from, to] of otherMessages()) {
      if (t * 1000 < Date.now() - DAY_MS) continue;
      if (from === id) sent++; else if (to === id) received++;
    }
    return [sent, received];
  }
  // Adds them to the map's data. An agent stands near those it writes with, on a spot that stayed free all day.
  function join(data) {
    if (!data) return data;
    const every = otherAgents(), byName = new Map(every.map(a => [a.name, a]));
    // An agent the public map has already keeps its place and its past there, and takes its present state from here.
    data = { ...data, agents: data.agents.map(x => {
      const a = byName.get(x.name);
      return !a || a.state === "ended" ? x : { ...x, gone: null, quiet: 0, team: teamOf(a) || x.team, paused: x.paused.filter(p => p[0] < data.end - 900).concat([[data.end - 900, a.state === "running" ? 0 : 1]]) };
    }) };
    const rows = every.filter(a => !data.agents.some(x => x.name === a.name)).sort((a, b) => !!b.lead - !!a.lead);
    if (!every.length) return data;
    const n = data.agents.length, all = n + rows.length, secs = iso => Math.round(Date.parse(iso) / 1000) - data.start;
    const agents = data.agents.concat(rows.map(a => {
      const born = secs(a.enrolled_utc), gone = secs(a.end_utc), seen = secs(a.last_observed_utc);
      return { name: a.name, team: teamOf(a), lead: a.lead ? 1 : 0, quiet: 0,
        born: Number.isFinite(born) ? born : -86400, // Ended means off the map now, also when it ended after the map's last moment.
        gone: a.state === "ended" ? Math.min(Number.isFinite(gone) ? gone : data.end, data.end - 900) : null, log: [],
        // The circle takes 15 minutes to turn dashed, so a stop seen at the last check starts that much earlier.
        paused: a.state === "stopped" && Number.isFinite(seen) ? [[Math.min(seen, data.end) - 900, 1]] : a.state === "unknown" ? [[-1e6, 1]] : [] };
    }));
    const index = new Map(agents.map((a, i) => [a.name, i])), own = new Map(every.map(a => [a.id, a.name])), here = new Set(every.map(a => index.get(a.name)));
    const find = id => index.get(own.get(id) ?? agentName(renamed(str(id))));
    const added = [];
    for (const [t, from, to, size] of otherMessages()) {
      const at = t - data.start, a = find(from), b = find(to);
      if (at >= 0 && at <= data.end && a != null && b != null && a !== b && (here.has(a) || here.has(b)) &&
        // Between two agents of the public map, a message may be there already.
        (Math.max(a, b) >= n || !data.messages.some(m => m[1] === a && m[2] === b && Math.abs(m[0] - at) < 90))) added.push([at, a, b, size]);
    }
    const out = { ...data, agents, messages: data.messages.concat(added).sort((a, b) => a[0] - b[0]) };
    for (const key of ["wide", "tall"]) {
      const d = data[key], steps = d.length / (2 * n), x = Float64Array.from(d);
      for (let i = 2 * n; i < x.length; i++) x[i] += x[i - 2 * n];
      const last = (steps - 1) * 2 * n, spots = [], busy = [];
      for (let u = 0; u < steps; u += 24) for (let i = 0; i < n; i++) busy.push([x[u * 2 * n + 2 * i], x[u * 2 * n + 2 * i + 1]]);
      for (let i = 0; i < n; i++) busy.push([x[last + 2 * i], x[last + 2 * i + 1], data.agents[i].lead ? 88 : 62]);
      const edge = [0, 1].map(k => busy.reduce((m, p) => Math.max(m, Math.abs(p[k])), 0));
      rows.forEach((a, r) => {
        const place = i => i < n ? [x[last + 2 * i], x[last + 2 * i + 1]] : spots[i - n];
        const near = [], boss = find(a.boss);
                for (const [, from, to] of added) {
          const other = from === n + r ? to : to === n + r ? from : null;
          if (other != null && place(other)) near.push([...place(other), 1]);
        }
        // Close to its director, and on the side of those it writes with.
        if (boss != null && place(boss)) near.push([...place(boss), 3 + near.length]);
        const weight = near.reduce((s, p) => s + p[2], 0) || 1, aim = [0, 1].map(k => near.reduce((s, p) => s + p[k] * p[2], 0) / weight);
        let best = null, least = Infinity;
        for (let ring = 0; ring <= 640; ring += 16) for (let turn = 0; turn < 24; turn++) {
          const p = [aim[0] + ring * Math.cos(turn * Math.PI / 12), aim[1] + ring * Math.sin(turn * Math.PI / 12)];
          let cost = ring + 3 * Math.max(0, Math.abs(p[0]) - edge[0]) + 3 * Math.max(0, Math.abs(p[1]) - edge[1]);
          if (cost >= least) continue;
          cost += 20 * Math.max(0, 92 - Math.hypot(...p));
          for (const q of busy) { const gap = Math.hypot(p[0] - q[0], p[1] - q[1]); const free = (q[2] || 50) + (a.lead ? 34 : 0); if (gap < free) cost += 4 * (free - gap); }
          spots.forEach((q, j) => { const gap = Math.hypot(p[0] - q[0], p[1] - q[1]), free = rows[j].lead ? 84 : 66; if (gap < free) cost += 30 * (free - gap); });
          if (cost < least) { least = cost; best = p; }
        }
        spots.push(best.map(Math.round));
      });
      const wide = [];
      for (let u = 0; u < steps; u++) {
        for (let k = 0; k < 2 * n; k++) wide.push(d[u * 2 * n + k]);
        for (const p of spots) wide.push(u ? 0 : p[0], u ? 0 : p[1]);
      }
      out[key] = wide;
    }
    return out;
  }
  function lasted(iso) {
    const h = (Date.now() - Date.parse(iso)) / 3600000;
    return !(h >= 0) ? "" : h < 1 ? Math.round(h * 60) + " min" : h < 48 ? Math.round(h) + " h" : Math.round(h / 24) + " days";
  }
  const STATE = { running: "Running", stopped: "Stopped", unknown: "Not known", ended: "Ended" };
  function otherDetail(a) {
    const d = el("div", "ndetail"), line = (cls, text) => { if (text) d.appendChild(el("p", cls, text)); };
    const seen = show(when(a.last_observed_utc));
    line("agent-rate", a.state === "running" ? "Running" + (lasted(a.start_utc) ? " for " + lasted(a.start_utc) + ", since " + show(when(a.start_utc)) : "")
      : a.state === "stopped" ? "Stopped" + (seen ? ", seen " + seen : "") : "State not known" + (seen ? ", last seen " + seen : ""));
    const [sent, received] = traffic(a.id);
    line("agent-rate", "Messages in 24 h: " + sent + " sent, " + received + " received");
    if (a.last_restart_utc) line("m", "Last restart " + show(when(a.last_restart_utc)));
    if (a.last_activity_utc) line("m", "Last work " + show(when(a.last_activity_utc)));
    // One missed check is a quarter of an hour; only longer gaps are worth a line.
    const gaps = (Array.isArray(a.history_gaps) ? a.history_gaps : []).filter(g => g[1] > g[0]);
    if (a.state === "running") line("m", !a.start_utc ? "Running means it can be woken. It starts only for a task." : "Running means its service is up, not that it's working right now.");
    if (gaps.length) line("m", "Not checked: " + gaps.slice(-3).map(g => show(when(g[0])) + (g[1] === g[0] ? "" : " to " + show(when(g[1])))).join("; "));
    accountBars(d, a.account);
    line("m", [a.account || a.family, a.model].map(str).filter(Boolean).join(" · "));
    return d;
  }
  function renderOthers() {
    const s = $("others-s"), box = $("others"), rows = otherAgents();
    box.replaceChildren();
    s.hidden = !rows.length;
    if (!rows.length) return;
    const now = rows.filter(a => a.state !== "ended"), ended = rows.filter(a => a.state === "ended");
    $("others-kind").textContent = [...new Set(rows.map(a => str(a.family)).filter(Boolean))].join(" and ") + " agents";
    $("others-count").textContent = now.filter(a => a.state === "running").length + "/" + now.length + " running";
    function table(items, titles, cells) {
      const grid = el("table", "agent-stats"), head = grid.createTHead().insertRow(), body = grid.createTBody();
      for (const title of titles) head.appendChild(el("th", null, title));
      for (const a of items) { const row = body.insertRow(); for (const v of [a.name, ...cells(a)]) row.insertCell().textContent = v; }
      return grid;
    }
    const order = ["running", "stopped", "unknown"];
    now.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || a.name.localeCompare(b.name));
    box.appendChild(table(now, ["Agent", "State", "Up for", "Sent", "Received"],
      a => [STATE[a.state], a.state === "running" && lasted(a.start_utc) || "—", ...traffic(a.id)]));
    if (ended.length) {
      const more = fold("ended", "fold", ended.length + " ended");
      more.appendChild(table(ended, ["Agent", "Ended"], a => [show(when(a.end_utc)) || "—"]));
      box.appendChild(more);
    }
    box.appendChild(el("p", "u-key", "Running: the agent's service is up, or it can be woken for a task. Messages in 24 hours. State checked " + (ago(priv.others.as_of_utc) || "at an unknown time") + "."));
  }
  // The approved meter file, when the signed-in data has one, is the only source of the meters: an account taken out of it is gone here too.
  function approvedMeters() {
    if (!priv || !Object.hasOwn(priv, "usage")) return;
    const u = priv.usage, meters = {};
    if (!u || u.schema !== 1) { priv.accounts = null; return; }
    for (const [account, a] of Object.entries(u.accounts || {})) {
      meters[account] = {};
      for (const [key, m] of Object.entries(a?.meters || {}))
        if (m?.unit === "percent-used") meters[account][key] = { resets_utc: m.resets_utc, window_s: m.window_s, read_utc: m.reading_utc,
          used_pct: Number.isFinite(m.value) && Date.parse(m.current_until_utc) > Date.now() ? m.value : null };
    }
    priv.accounts = { ...priv.accounts, written_utc: u.source_utc, meters };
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
    section("others", "others", function () { approvedMeters(); addOthers(status); renderOthers(); });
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
    // The map's panel has the name and role above already.
    if (lane.other && box.closest(".p-side")) box.querySelectorAll(".bhead, .brole").forEach(e => e.remove());
    else headline(box, lane);
    box.appendChild(lane.other ? otherDetail(lane.other) : detail(lane));
  }

  function init() {
    const others = el("div"), list = el("details"), title = el("summary"), body = el("div");
    others.id = "others-s"; others.hidden = true; body.id = "others";
    const count = el("small"), kind = el("span"); count.id = "others-count"; kind.id = "others-kind"; title.append(kind, " ", count);
    list.append(title, body); others.appendChild(list); $("health-s").before(others);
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
  return { init, panels, agent, poll, mapStyle, talks, join };
}
