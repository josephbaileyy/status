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
    for (const id of ["lock", "attention", "running-s", "usage-s", "health-s", "details-panel"]) $(id).remove();
    return null;
  }
  var pub = null, priv = null, privChecked = false, autoTried = false;
  var PUBLIC_URL = "https://josephrbailey.com/status/research.html";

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
    var s = (Date.now() - Date.parse(iso)) / 1000; if (!isFinite(s)) return "";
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
      if (/^https:\/\//.test(PUBLIC_URL)) { var q = el("a", "quiet", "\u2190 Public status"); q.href = PUBLIC_URL; box.appendChild(q); }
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

  /* ---------- 5b. usage meters (private): bar = % used; line = even pace to 100% at the reset ---------- */
  function renderUsage() {
    var s = $("usage-s"), box = $("usage"); box.textContent = "";
    var a = priv && priv.accounts; s.hidden = !(a && a.meters); if (s.hidden) return;
    $("usage-age").textContent = "snapshot " + ago(a.written_utc);
    var proj = {}; (Array.isArray(a.projections) ? a.projections : []).forEach(function (x) { proj[x.account + "\u0000" + x.meter] = x; });
    var now = Date.now(), grid = el("div", "u-grid");
    var NAMES = { geminiSession: "Gemini 5h", geminiWeekly: "Gemini wk", nonGeminiSession: "other 5h", nonGeminiWeekly: "other wk", session: "5-hour", weekly: "weekly", fable: "Fable wk" };
    accountRows(a, proj, NAMES, now).forEach(function (r) { box.appendChild(r); });
    var all = fold("meters", "fold", "Every meter"), inner = el("div"); all.appendChild(inner); inner.appendChild(grid); box.appendChild(all);
    Object.keys(a.meters).forEach(function (acct) {
      var g = el("div"); grid.appendChild(g); g.appendChild(el("div", "u-acct", acct));
      var ms = a.meters[acct];
      Object.keys(ms).forEach(function (k) {
        var m = ms[k], u = m.used_pct, p = proj[acct + "\u0000" + k];
        var rs = m.resets_utc ? Date.parse(String(m.resets_utc).replace(/(T\d\d:\d\d)$/, "$1Z")) : NaN;
        var pace = null;
        if (typeof m.window_s === "number" && m.window_s > 0 && !isNaN(rs)) pace = Math.max(0, Math.min(100, 100 * (now - (rs - m.window_s * 1000)) / (m.window_s * 1000)));
        var row = el("div", "u-row"), nm = el("div", "u-name", NAMES[k] || k); nm.title = k; row.appendChild(nm);
        var left = u == null ? null : Math.max(0, Math.min(100, 100 - u)), evenLeft = pace == null ? null : 100 - pace;
        var tr = el("div", "u-track"), f = el("div", "u-fill" + (u != null && u >= 100 ? " full" : (left != null && evenLeft != null && left < evenLeft - 2 ? " ahead" : "")));
        f.style.width = (left == null ? 0 : left) + "%"; tr.appendChild(f);
        if (evenLeft != null) { var mk = el("div", "u-pace"); mk.style.left = evenLeft + "%"; mk.title = "even pace: " + Math.round(evenLeft) + "% left by now"; tr.appendChild(mk); }
        tr.title = (left == null ? "?" : Math.round(left) + "% left") + (evenLeft != null ? " · even pace " + Math.round(evenLeft) + "% left" : "");
        row.appendChild(tr); row.appendChild(el("div", "u-pct", left == null ? "?" : Math.round(left) + "% left"));
        var sub = [];
        if (!isNaN(rs)) sub.push("resets " + show(when(new Date(rs).toISOString().slice(0, 16) + "Z")));
        if (p && p.n >= 3) {
          if (p.caps_utc) sub.push("runs out " + show(when(p.caps_utc)) + " (recent pace)");
          else if (p.pace_pp_h > 0) sub.push("~" + Math.max(0, Math.round(100 - p.at_reset_pct)) + "% left at reset (recent pace)");
        }
        if (sub.length) row.appendChild(el("div", "u-sub", sub.join(" · ")));
        g.appendChild(row);
      });
    });
    var cr = a.credits && typeof a.credits === "object" ? a.credits : {}, cs = [];
    Object.keys(cr).forEach(function (x) { Object.keys(cr[x]).forEach(function (k) { if (cr[x][k] > 0) cs.push(x + " " + cr[x][k]); }); });
    inner.appendChild(el("div", "u-key", "Bar: what is left. Line: what would be left now at an even pace to zero at the reset. Amber: the bar is more than 2 points short of its line, i.e. used faster than even pace so far. \u201cRecent pace\u201d projects the last ~3 hours (shown once there are 3+ readings)." + (cs.length ? " Limit-reset credits: " + cs.join(", ") + "." : "")));
  }

  // One row per account, the account that stops work soonest first. The meter shown is the one that costs the most waiting.
  function resetMs(m) { return m.resets_utc ? Date.parse(String(m.resets_utc).replace(/(T\d\d:\d\d)$/, "$1Z")) : NaN; }
  function at(ms) { return show(when(new Date(ms).toISOString().slice(0, 16) + "Z")); }
  function accountRows(a, proj, NAMES, now) {
    return Object.keys(a.meters).map(function (acct) {
      var best = null;
      Object.keys(a.meters[acct]).forEach(function (k) {
        var m = a.meters[acct][k], u = m.used_pct, rs = resetMs(m), p = proj[acct + "\u0000" + k], cap = p && p.n >= 3 && p.caps_utc ? Date.parse(p.caps_utc) : NaN;
        var o = { left: u == null ? null : Math.max(0, 100 - u), sev: 0, wait: 0, stop: Infinity, text: "" }, nm = (NAMES[k] || k).replace("5-hour", "5-hour limit").replace("weekly", "weekly limit").replace(/ (wk|5h)$/, function (x) { return x === " wk" ? " weekly limit" : " 5-hour limit"; });
        if (rs < now) o.text = "The " + nm + " has reset since this reading";
        else if (u != null && u >= 100) { o.sev = 3; o.wait = rs - now || 1; o.stop = now; o.text = "Out now, back " + (isNaN(rs) ? "at an unknown time" : at(rs)) + " (" + nm + ")"; }
        else if (cap < rs - 1800000) {  // stops of under 30 minutes are not worth a warning
          o.sev = 2; o.wait = rs - Math.max(cap, now); o.stop = cap;
          o.text = "The " + nm + (cap < now ? " may already be used up" : " runs out " + at(cap)) + " at the recent pace, resets " + at(rs);
        }
        else o.text = (p && p.n >= 3 ? "Lasts at the recent pace; the " : "The ") + nm + (isNaN(rs) ? " has no reset time" : " resets " + at(rs));
        var low = best && best.sev === 0 && o.sev === 0 && o.left != null && (best.left == null || o.left < best.left);
        if (!best || o.sev > best.sev || (o.sev === best.sev && o.wait > best.wait) || low) best = o;
      });
      return { acct: acct, b: best };
    }).filter(function (x) { return x.b; }).sort(function (x, y) { return y.b.sev - x.b.sev || (x.b.stop === y.b.stop ? 0 : x.b.stop - y.b.stop); }).map(function (x) {
      var r = el("div", "ac sev" + x.b.sev), tr = el("div", "u-track"), f = el("div", "u-fill" + (x.b.sev === 2 ? " ahead" : x.b.sev === 3 ? " full" : ""));
      f.style.width = (x.b.left == null ? 0 : x.b.left) + "%"; tr.appendChild(f);
      r.appendChild(el("span", "ac-n", x.acct)); r.appendChild(tr); r.appendChild(el("span", "u-pct", x.b.left == null ? "?" : Math.round(x.b.left) + "% left")); r.appendChild(el("div", "ac-v", x.b.text));
      return r;
    });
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
    // A bare name is an error. Only a running agent should be flagged for inactivity.
    var state = {}; (pub.hierarchy || []).forEach(function (x) { state[x.name] = x.state; });
    var errs = [], idle = [], quiet = [];
    (Array.isArray(sl.names) ? sl.names : []).forEach(function (v) { var m = /^(.*?) \(idle [\d.]+ h\)$/.exec(str(v)); if (!m) errs.push(str(v)); else if (state[m[1]] === "running") idle.push(m[1]); else if (state[m[1]] === "paused") quiet.push(m[1]); });
    function rest(xs) { return xs.filter(function (x) { return errs.indexOf(x) < 0; }); }
    idle = rest(idle); quiet = rest(quiet);
    if (errs.length) line(true, errs.length + (errs.length === 1 ? " agent" : " agents") + " stopped on an error: " + errs.join(", "), "In the last 3 hours.", str(sl.basis));
    if (idle.length) line(idle.length >= ACT.stalled, idle.length + " working " + (idle.length === 1 ? "agent" : "agents") + " idle over 90 minutes: " + idle.join(", "), "", str(sl.basis));
    if (!errs.length && !idle.length) line(false, "No agent has stalled", "", str(sl.basis));
    if (quiet.length) line(false, quiet.length + " paused and quiet", quiet.join(", "), str(sl.basis));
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
  function detail(x) {
    var d = el("div", "ndetail"), p = priv && priv.lanes && priv.lanes[x.name];
    const work = doing(x).trim();
    const note = p && Date.now() - Date.parse(p.blurb_utc) < 172800000 && str(p.blurb).trim();
    if (work && work !== note) d.appendChild(el("p", null, work));
    if (note) d.appendChild(el("p", null, note + " (" + ago(p.blurb_utc) + ")"));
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

  /* ---------- private layer: passkey unlock against the worker this page is served from ---------- */
  function b64u(buf) { var u = new Uint8Array(buf), s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s) { s = str(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function api(path, body) {
    return fetch(path, { method: body === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store",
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

  let started = false;
  function renderAll() {
    renderLock();
    document.body.classList.toggle("owner-locked", !priv);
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
    section("health", "health", renderHealth);
    section("more", "more-body", renderMore);
    $("details-panel").hidden = !$("more-body").childElementCount;
    return Array.isArray(priv.campaigns) ? priv.campaigns : [];
  }

  function agent(box, id) {
    if (!priv || !pub) return;
    const lane = pub.hierarchy.find(x => x.name === id);
    if (lane) box.appendChild(detail(lane));
  }

  function init() {
    const phone = matchMedia("(max-width: 660px)");
    function placeAttention() {
      if (phone.matches) $("map").before($("attention"));
      else $("digest").prepend($("attention"));
    }
    phone.addEventListener("change", placeAttention);
    placeAttention();
    if (location.hash === "#locked") {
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
      offline = true;
      renderConnection();
    }
  }
  return { init, panels, agent, poll };
}
