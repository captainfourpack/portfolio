/* The screen: what's chosen, what's shown, and what happens when you touch it. */
(async function () {
  "use strict";
  const $ = id => document.getElementById(id), E = Engine;
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const clone = x => JSON.parse(JSON.stringify(x));
  const small = matchMedia("(max-width:800px),(max-height:500px)");
  const COLORS = ["#1f4fd8", "#c81d63", "#0a7d6b", "#b34f00", "#7a3fd0"], MINE = "#16233a";
  const ICON = {
    plane: "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.500L13 19v-5.500z",
    train: "M12 2C8 2 4 2.500 4 6v9.500A3.500 3.500 0 0 0 7.500 19L6 20.500v.5h2.200l2-2h3.600l2 2H18v-.5L16.500 19a3.500 3.500 0 0 0 3.500-3.500V6c0-3.500-3.600-4-8-4zM7.500 17a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm3.500-6H6V6h5zm5.500 6a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm1.500-6h-5V6h5z",
    coach: "M17 5H3c-1.100 0-2 .890-2 2v9h2c0 1.650 1.340 3 3 3s3-1.350 3-3h5.500c0 1.650 1.340 3 3 3s3-1.350 3-3H23v-5l-6-6zM3 11V7h4v4H3zm3 6.500c-.830 0-1.500-.670-1.500-1.500s.670-1.500 1.500-1.500 1.500.670 1.500 1.500-.670 1.500-1.500 1.500zm7-6.500H9V7h4v4zm4.500 6.500c-.830 0-1.500-.670-1.500-1.500s.670-1.500 1.500-1.500 1.500.670 1.500 1.500-.670 1.500-1.500 1.500zM15 11V7h1l4 4h-5z",
    taxi: "M9 2h6v3h2.600c.6 0 1.200.4 1.400 1L21 12v8a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-8l2-6c.2-.6.8-1 1.400-1H9zM6.500 13a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm11 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM6.500 6.500L5 11h14l-1.500-4.500z",
    car: "M18.900 6c-.200-.600-.800-1-1.400-1h-11c-.700 0-1.200.400-1.400 1L3 12v8a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h12v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-8zM6.500 16a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm11 0a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zM5 11l1.500-4.500h11L19 11z"
  };
  const LOCK = '<svg class="i lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9zm3 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/></svg>';
  const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
  const DASH = { train: null, coach: [14, 9], car: [2, 9], taxi: [2, 9], plane: [7, 8] };
  const MODE = { train: "Train", coach: "Coach", car: "Hire car", taxi: "Taxi" };
  const MORE = { Edinburgh: [55.953, -3.188], Glasgow: [55.861, -4.25], Manchester: [53.479, -2.243], Liverpool: [53.408, -2.991], York: [53.96, -1.087], Leeds: [53.801, -1.549], Newcastle: [54.978, -1.618], Durham: [54.776, -1.575], "Lake District (Windermere)": [54.38, -2.907], Bath: [51.381, -2.359], Bristol: [51.454, -2.588], Oxford: [51.752, -1.258], Cambridge: [52.205, 0.119], Brighton: [50.822, -0.137], Canterbury: [51.28, 1.079], Cardiff: [51.481, -3.179], Conwy: [53.28, -3.829], "Snowdonia (Betws-y-Coed)": [53.093, -3.8], Llandudno: [53.324, -3.827], Shrewsbury: [52.708, -2.754], Ludlow: [52.368, -2.718], Birmingham: [52.486, -1.89], "Stratford-upon-Avon": [52.192, -1.708], Nottingham: [52.954, -1.158], Sheffield: [53.381, -1.47], Norwich: [52.63, 1.297], Exeter: [50.718, -3.534], Plymouth: [50.375, -4.143], "Cornwall (St Ives)": [50.211, -5.48], Southampton: [50.91, -1.404], Winchester: [51.063, -1.308], Salisbury: [51.069, -1.795], Aberdeen: [57.149, -2.094], Inverness: [57.478, -4.225] };
  const label = p => p === "Telford" ? "Shropshire" : p;
  const gbp = n => "£" + Math.round(n).toLocaleString("en-GB");
  const hm = m => { m = Math.round(m); if (m < 60) return m + " min"; return Math.floor(m / 60) + "h" + (m % 60 ? " " + String(m % 60).padStart(2, "0") : ""); };
  const clock = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const day = d => new Date(Date.UTC(2027, 2, 1 + d)), fmt = (d, o) => day(d).toLocaleDateString("en-GB", Object.assign({ timeZone: "UTC" }, o));
  const long = d => fmt(d, { weekday: "short", day: "numeric", month: "long" }), short = d => fmt(d, { day: "numeric", month: "short" });
  const many = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const plusMinus = (n, f) => Math.abs(n) < .5 ? "same" : (n > 0 ? "+" : "−") + f(Math.abs(n));
  const LAST = 91;                                       // 31 May

  /* ---------- start ---------- */
  let data;
  try { const r = await fetch("/api/data"); data = await r.json(); if (data.error) throw new Error(data.error); }
  catch (e) { $("date-text").textContent = "The trip map couldn't start.  " + (e.message || ""); return; }
  /* A guest starts from the saved trip, and their own changes stay in their own browser. */
  if (data.guest) for (const k of ["trip", "profile"]) try { const own = JSON.parse(localStorage.getItem("guest-" + k)); if (own) data[k === "trip" ? "saved" : k] = own; } catch (e) { /* starts from the saved trip */ }
  E.load(data);
  const profile = Object.assign({ rules: {}, weights: null, mixes: [] }, data.profile || {});
  const START = {
    trip: { leave: data.priced.leave, stops: ["London", "Chester", "Telford"], order: null, nights: { London: 7, Chester: 4, Telford: 3 }, free: { London: "Murray's place", Chester: "Mum's village" }, places: {} },
    rules: Object.assign({ noCarInLondon: true, cases: true, nonstop: false, noEarly: false, maxch: null, maxcost: null, maxhours: null, ban: [], hidden: [] }, profile.rules),
    weights: Object.assign({ cost: 50, time: 15, ease: 15, comfort: 5, people: 15 }, profile.weights || {}),
    sel: "cheapest", mine: null, log: [], locks: [], fixed: false, give: {}
  };
  let S = Object.assign(clone(START), data.saved && data.saved.trip ? data.saved : {});
  const chat = [], undo = [];
  let all = [], ranked = [], withCabs = [], cards = [], allView = false, wide = false, whyFor = null, map, job = 0, noticed = false, popFor = null, shownCard = "";

  function post(url, body) {
    if (data.guest && url.startsWith("/api/save/")) { try { localStorage.setItem("guest-" + url.slice(10), JSON.stringify(body)); } catch (e) { /* only for this visit */ } return Promise.resolve({ ok: true }); }
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  }
  let saveTimer;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => post("/api/save/trip", S).catch(() => say("I couldn't save that.")), 400); }

  /* ---------- working things out ---------- */
  const byId = id => all.find(r => r.id === id);
  function current() {
    if (S.sel === "mine" && S.mine) { const r = byId(S.mine); if (r) return r; }
    const c = cards.find(c => c.labels.some(l => l.id === S.sel)) || cards[0];
    return c ? c.r : null;
  }
  const rules = () => Object.assign({}, S.rules, { locks: S.locks });
  function settle() {
    withCabs = E.rank(all, rules(), S.weights); ranked = withCabs.filter(r => !r.cab); if (!ranked.length) ranked = withCabs;      // a taxi for a whole journey is yours to choose, never a card of its own
    const calm = ranked.filter(r => !r.warn.length);
    cards = E.cards(calm.length ? calm : ranked, 5);
    if (calm.length) {
      const risky = ranked.filter(r => r.warn.length).sort((a, b) => a.total - b.total), low = Math.min(...calm.map(r => r.total));
      if (risky.length && risky[0].total < low - 1) {
        while (cards.length > 4 && cards[cards.length - 1].labels[0].id.startsWith("next")) cards.pop();
        cards.splice(cards.findIndex(c => c.labels.some(l => l.id === "cheapest")) + 1, 0, { r: risky[0], labels: [{ id: "catch", name: "Cheaper, with a catch" }] });
      }
      for (const r of risky.slice(1)) { if (cards.length >= 4) break; cards.push({ r, labels: [{ id: "next" + r.id, name: "With a catch" }] }); }
    }
    if (S.mine && (!byId(S.mine) || S.locks.some(l => !E.holds(byId(S.mine), l)))) S.mine = null;
    if (S.sel === "mine" && !S.mine) S.sel = "cheapest";
  }
  async function work(fit) {                             // small trips finish at once, bigger ones show their progress
    const me = ++job, found = [], it = E.search(S.trip), big = S.trip.stops.length > 3 && !S.trip.order || S.trip.stops.length > 4;
    if (!big) { for (const s of it) for (const r of s.routes) found.push(r); all = found; settle(); draw(fit); return true; }
    const want = S.sel === "mine" && S.mine;              // half-finished lists may not hold your route yet
    $("working").hidden = false; let t = performance.now(), shown = t, last;
    for (const s of it) {
      for (const r of s.routes) found.push(r); last = s;
      if (performance.now() - t > 14) {
        $("working-text").textContent = `Working it out: trying ${s.order.map(label).join(", ")} from ${s.f.a}.  ${Math.round(s.done * 100)}% done, ${found.length.toLocaleString("en-GB")} routes so far`;
        if (performance.now() - shown > 450) { all = found.slice(); settle(); draw(false); shown = performance.now(); }
        await new Promise(r => setTimeout(r)); if (me !== job) return false; t = performance.now();
      }
    }
    $("working").hidden = true; all = found; if (want && !S.mine && S.sel === "cheapest" && byId(want)) { S.mine = want; S.sel = "mine"; } settle(); draw(fit); return true;
  }
  /* What is different between two routes, in words, so no change to the trip goes unsaid.  "told" lists what the message already says. */
  function moves(was, now, told) {
    told = told || {}; const out = []; if (!was || !now || was.id === now.id) return out;
    if (!told.fly && now.f.code !== was.f.code) out.push("the flight is now " + flightName(now.f));
    const both = now.order.filter(p => was.order.includes(p)), sorted = !told.order && both.join() !== was.order.filter(p => now.order.includes(p)).join(), slept = !told.nights && both.some(p => now.n[p] !== was.n[p]);
    if (sorted || slept) out.push(`the ${sorted ? slept ? "stops are" : "order is" : "nights are"} now ${now.order.map(p => slept ? `${label(p)} (${sorted ? many(now.n[p], "night") : now.n[p]})` : label(p)).join(", ")}`);
    const name = g => label(g.a).replace(" Airport", "") + " to " + label(g.b).replace(" Airport", ""), had = Object.fromEntries(gaps(was).map(g => [name(g), gapName(g)]));
    const js = gaps(now).filter(g => had[name(g)] && had[name(g)] !== gapName(g) && name(g) !== told.journey).map(g => `${name(g)} becomes ${low(gapName(g))}`);
    return out.concat(js.length > 3 ? js.slice(0, 2).concat(many(js.length - 2, "other journey") + " changes too") : js);
  }
  /* Keep the route you're looking at.  Call what it returns once the new routes are in.
     New dates or prices: it always stays, even over a limit, and the message says so.
     New wishes or limits ("strict"): it stays unless it breaks one. */
  function hold(strict) {
    const sel = S.sel, r = current(), old = r && S.mine !== r.id ? S.mine : null, ok = r && sel !== "mine"; if (ok) { S.mine = r.id; S.sel = "mine"; }
    return () => { if (ok) stay(sel, old, strict); if (!strict && !cards.length && r && byId(r.id)) { S.mine = r.id; S.sel = "mine"; } };
  }
  function stay(sel, old, strict) {
    const r = S.sel === "mine" && S.mine && byId(S.mine), c = r && cards.find(c => c.r === r);
    if (!r || strict && E.broken(r, rules()).length) { S.mine = old && byId(old) ? old : null; S.sel = sel; settle(); }
    else if (c) { S.mine = old && byId(old) ? old : null; pickCard(c.labels.some(l => l.id === sel) ? sel : c.labels[0].id); }
  }
  const LIMITS = ["maxcost", "maxhours", "maxch"], overLimit = r => r && E.broken(r, rules()).some(k => LIMITS.includes(k));
  const dropLimits = () => change(s => { LIMITS.forEach(k => { s.rules[k] = null; }); }, { did: "Limits dropped." });
  /* "Show me" is a step you can undo. */
  function showCheapest() { const was = current(); undo.push(clone(S)); $("undo").disabled = false; choose("cheapest"); const now = current(); say(`Here it is.  ${gbp(was.total)} → ${gbp(now.total)}, ${moves(was, now).join(", ")}.`); }
  /* If you were on the cheapest and it isn't any more, say so and offer the new one. */
  function cheaper(sel) {
    const c = cards.find(c => c.labels.some(l => l.id === "cheapest")), r = current(), by = c && r ? Math.round(r.total) - Math.round(c.r.total) : 0;
    if (S.sel === "mine" && overLimit(r)) return c ? [`  That breaks your limit: ${breaks(r)}.  The cheapest that fits is ${gbp(c.r.total)}.`, "Show me", showCheapest] : [`  That breaks your limit: ${breaks(r)}.  Nothing else fits either.`, "Drop the limit", dropLimits];
    return sel === "cheapest" && S.sel === "mine" && by >= 1 ? [`  A different route is now ${gbp(by)} cheaper.`, "Show me", showCheapest] : [""];
  }
  /* Every change goes through here: remember the old state, change, redraw, and say what it did. */
  async function change(fn, opt) {
    opt = opt || {};
    const before = clone(S), was = current(), search = JSON.stringify(S.trip);
    fn(S);
    if (JSON.stringify(S) === JSON.stringify(before)) return true;
    const journeys = r => Object.fromEntries(gaps(r).map(g => [label(g.a) + " to " + label(g.b), gapName(g)])), had = was && journeys(was);
    const redo = JSON.stringify(S.trip) !== search;
    const only = t => JSON.stringify([t.stops, t.order]), ruled = !redo && JSON.stringify([S.rules, S.locks]) !== JSON.stringify([before.rules, before.locks]), done = !opt.reset && S.sel === before.sel && S.mine === before.mine && (ruled || redo && only(S.trip) === only(before.trip)) ? hold(ruled) : null;
    if (redo) { if (!await work(opt.fit)) { if (!opt.quiet) undo.push(before); save(); return true; } } else { settle(); }
    if (done) { done(); if (redo) draw(false); }
    const stayed = done && redo && S.sel === "mine" && byId(S.mine);      // over a limit, but still your trip
    let moved = "";
    if (redo && !opt.reset && before.sel === "mine" && before.mine && !S.mine && was) {          // a new stop or order: keep the flight you picked
      const x = ranked.filter(r => r.f.code === was.f.code).map(r => { const j = journeys(r); return { r, off: Object.keys(j).filter(k => had[k] && had[k] !== j[k]).length }; }).sort((a, b) => a.off - b.off || a.r.warn.length - b.r.warn.length || a.r.total - b.r.total)[0]?.r; if (x) { S.mine = x.id; S.sel = "mine"; draw(false); }
    }
    if (!redo && S.mine && JSON.stringify(S.rules) !== JSON.stringify(before.rules)) {           // a new wish: move your version to the closest route that fits
      const r = byId(S.mine), old = E.broken(r, before.rules);
      if (E.broken(r, S.rules).some(k => !old.includes(k) || k === "ban")) { const calm = ranked.filter(x => !x.warn.length), x = E.nearest(calm.length ? calm : ranked, r, () => true); if (x) { S.mine = x.id; moved = before.sel === "mine" ? "Your version didn't fit that, so I've moved you to the closest route that does." : "“Your version” didn't fit that, so it's now the closest route that does."; } }
    }
    if (!cards.length && opt.quiet) return false;                 // still sliding: slid() puts the dates back
    if (!cards.length && !opt.keepEmpty && !stayed) {
      const fits = L => E.rank(all, Object.assign({}, S.rules, { locks: L }), S.weights).length, held = before.locks.filter(l => S.locks.some(x => same(x, l)));
      const one = held.filter(l => fits(S.locks.filter(x => !same(x, l)))), clash = one.length ? one.slice(0, 1) : held.length && fits(S.locks.filter(x => !held.some(l => same(l, x)))) ? held : [];
      const free = Object.assign({}, S.rules, { locks: S.locks }), tight = LIMITS.some(k => S.rules[k] !== null), eased = !clash.length && tight && E.rank(all, Object.assign({}, free, { maxcost: null, maxhours: null, maxch: null }), S.weights).length;
      const inWay = eased ? limits().filter(l => LIMITS.includes(l.k)).map(l => l.text).join(", ") : "";
      const why = eased ? `That doesn't work with your limit: ${inWay}.` : clash.length ? `That doesn't work with what you've locked: ${clash.map(lockText).join(", and ")}.` : opt.none || "Nothing fits with that change, so I've left things as they were.";
      job++; S = before; if (redo) await work(); else { settle(); draw(); }
      if (clash.length) say(why, "Unlock and do it", () => change(s => { fn(s); s.locks = s.locks.filter(x => !clash.some(l => same(l, x))); }, Object.assign({}, opt, { did: `Unlocked ${clash.map(lockText).join(", and ")}.  ${opt.did || ""}` })).then(() => { if (!$("matters").hidden) drawMatters(); }));
      else if (eased) say(why, "Drop the limit", () => change(s => { fn(s); LIMITS.forEach(k => { s.rules[k] = null; }); }, Object.assign({}, opt, { did: `Limit dropped.  ${opt.did || ""}` })).then(() => { if (!$("matters").hidden) drawMatters(); }));
      else say(why);
      return false;
    }
    if (!redo) draw(opt.fit);
    if (!opt.quiet) undo.push(before);
    if (undo.length > 60) undo.shift();
    $("undo").disabled = !undo.length; save(); if (!opt.quiet) lookSoon(); if (redo) refresh();
    const now = current();
    if (now && was && !opt.silent) {
      const bits = [];
      if (Math.abs(now.total - was.total) >= 1) bits.push(`${gbp(was.total)} → ${gbp(now.total)} (${plusMinus(Math.round(now.total) - Math.round(was.total), gbp)})`);
      if (now.time !== was.time) bits.push(`${hm(Math.abs(now.time - was.time))} ${now.time > was.time ? "longer" : "shorter"} on the move`);
      if (redo && !opt.reset) { const n = t => t.leave + t.stops.reduce((x, p) => x + t.nights[p], 0); if (n(S.trip) !== n(before.trip)) bits.push("you now fly home on " + short(n(S.trip))); }
      bits.push(...moves(was, now, Object.assign({ nights: S.trip.leave !== before.trip.leave || JSON.stringify(S.trip.nights) !== JSON.stringify(before.trip.nights) }, opt)));
      const [more, ...tap] = done ? cheaper(before.sel) : [""];
      say((opt.did ? opt.did + "  " : "") + (moved ? moved + "  " : "") + (bits.length ? bits.join(", ") + "." : opt.same || "Same price and time.") + more, ...tap);
    }
    return true;
  }
  $("undo").onclick = async () => {
    const b = undo.pop(); if (!b) return;
    job++; $("working").hidden = true; b.fixed = S.fixed; b.give = S.give; S = b; whyFor = null; closePop(); await work(); $("undo").disabled = !undo.length; save(); lookSoon();
    const f = forget.get(b); if (!f) return say("Undone.");
    for (const k of ["rules", "weights", "learned"]) profile[k] = f[k];
    post("/api/save/profile", profile).then(x => say(x.ok ? "Undone, and forgotten for next time." : "Undone here, but I couldn't change what's remembered."), () => say("Undone here, but I couldn't change what's remembered."));
  };
  const forget = new Map();                    // undo steps that also remembered something
  let sayTimer, lastSaid = "";
  /* On a wide screen, put the message beside an open panel, never over it. */
  function placeSaid() {
    const el = $("said"); el.removeAttribute("style"); if (small.matches || el.hidden || $("pop").hidden) return;
    const p = $("pop").getBoundingClientRect(), m = document.querySelector("main").getBoundingClientRect(), left = p.left - 24, right = m.right - p.right - 24, over = innerWidth - p.right - 24;
    const onLeft = left >= Math.max(right, 260) || left >= over, room = onLeft ? left : right >= 260 ? right : over;
    el.style.cssText = `position:fixed;margin:0;width:max-content;bottom:${innerHeight - m.bottom + 14}px;max-width:${Math.min(560, room)}px;` + (onLeft ? `right:${innerWidth - p.left + 12}px` : `left:${p.right + 12}px`);
  }
  function say(text, btn, act, wait) {
    const el = $("said"); el.textContent = lastSaid = text; el.hidden = false;
    if (btn) { const b = document.createElement("button"); b.type = "button"; b.textContent = btn; b.onclick = () => { el.hidden = true; act(); }; el.append(b); }
    const x = document.createElement("button"); x.type = "button"; x.className = "shut"; x.textContent = "×"; x.setAttribute("aria-label", "Close this message"); x.onclick = () => { el.hidden = true; }; el.append(x); placeSaid();
    clearTimeout(sayTimer); if (!wait && !btn) sayTimer = setTimeout(() => { el.hidden = true; }, Math.max(4500, text.length * 60));
  }

  /* ---------- drawing ---------- */
  const colorOf = r => { const c = cards.findIndex(c => c.r === r); return c < 0 ? MINE : COLORS[c % COLORS.length]; };
  const priceOf = r => (r.sample ? "sample " : r.est ? "about " : "") + gbp(r.total);
  const extras = r => r.unknown.map(u => u === "cases" ? "+ cases" : "+ " + u).join(" ");
  function draw(fit) { drawDates(); drawLocks(); drawCards(); drawNights(); drawTrip(); drawMap(fit); if (!$("matters").hidden && !$("matters").contains(document.activeElement)) drawMatters(); }

  function drawDates() {
    const r = current(), t = S.trip, nights = t.stops.reduce((s, p) => s + t.nights[p], 0), home = t.leave + nights;
    const real = t.leave === data.priced.leave && home === data.priced.home;
    $("leave").value = t.leave; $("back").value = home;
    const play = r && data.games.find(g => r.dates.London && g.day > r.dates.London[0] && g.day < r.dates.London[1]);       // whole days only: on the others you're travelling
    $("date-text").innerHTML = (small.matches ? `${long(t.leave).replace(/ \w+$/, "")} ${fmt(t.leave, { month: "short" })} to ${short(home)}, ${nights} nights` + (real && !play ? "" : "<br>") : `Leave ${long(t.leave)}, home ${long(home)}, ${nights} nights`) + (r && r.f.late ? (small.matches ? " (1 flying)" : ", 1 on the plane") : "") + (r && r.sample ? ` <span class="est">· sample prices</span>` : real ? "" : ` <span class="est">· prices estimated</span>`) + (play ? small.matches ? ` · Arsenal, ${short(play.day)}` : ` · Arsenal v ${esc(play.who)}, ${short(play.day)}` : "");
    $("leave").setAttribute("aria-valuetext", "Leave " + long(t.leave)); $("back").setAttribute("aria-valuetext", "Home " + long(home));
    $("day-less").disabled = t.leave <= 0; $("day-more").disabled = t.leave >= LAST - nights;
    const max = LAST, at = d => `calc(13px + (100% - 26px) * ${d / max})`;
    $("band").style.left = at(t.leave); $("band").style.right = `calc(100% - (13px + (100% - 26px) * ${home / max}))`;
    $("months").innerHTML = [[0, "1 Mar"], [31, "1 Apr"], [61, "1 May"]].filter(m => m[0] <= max).map(m => `<span style="left:${m[0] ? at(m[0]) : "20px"}">${m[1]}</span>`).join("") + `<em><i></i>Arsenal${small.matches ? "" : " at home"}</em>`;
    $("games").innerHTML = data.games.filter(g => g.day <= max).map(g => `<i style="left:${at(g.day)}" title="Arsenal at home: ${esc(g.who)}, ${short(g.day)}"></i>`).join("");
  }
  function drawCards() {
    const box = $("cards"), sel = current(), list = cards.slice(), names = small.matches ? 1 : 2;
    const mine = S.mine && byId(S.mine);
    if (mine && !cards.some(c => c.r === mine)) list.unshift({ r: mine, labels: [{ id: "mine", name: "Your version" }] });
    if (!list.length) { box.innerHTML = `<div class="empty"><p>No route fits all of your wishes.</p><div class="chips">${limits().map(l => `<button type="button" data-drop="${l.k}" data-v="${esc(l.v || "")}">Drop “${esc(l.text)}”</button>`).join("")}<button type="button" data-act="reset-rules">Drop them all</button></div></div>`; return; }
    const left = box.scrollLeft, held = box.contains(document.activeElement) && document.activeElement.dataset.card;
    box.innerHTML = list.map(({ r, labels }) => {
      const id = labels[0].id, on = r === sel && !allView;
      return `<article class="card${on ? " on" : ""}" title="${labels.map(l => l.name).join(", ")}" style="--c:${colorOf(r)}">
        <button type="button" class="pick" data-card="${id}" aria-pressed="${on}">
          <span class="lab">${labels.length === E.CARDS.length ? (cards.some(c => c.labels[0].id === "catch") ? "Best without a catch" : "Best on everything") : labels.slice(0, names).map(l => l.name).join(", ").replace(/, (\w)/g, (m, c) => ", " + c.toLowerCase()) + (labels.length > names ? `, +${labels.length - names} more` : "")}</span>
          <div class="price"><small>${r.sample ? "sample " : r.est ? "about " : ""}</small>${gbp(r.total)}<small> ${esc(extras(r))}</small></div>
          <div class="facts"><span>${hm(r.time)}, ${r.ch ? many(r.ch, "change") : "no changes"}</span>${r.warn.length ? "" : `<span class="ord">${r.order.map(label).map(esc).join(", ")}</span>`}</div>
          ${r.warn.length ? `<div class="bad">${esc(r.warn[0].split(".  ")[0])}</div>` : ""}${breaks(r) ? `<div class="bad">Breaks your wish: ${esc(breaks(r))}</div>` : ""}
        </button>
        <div class="foot"><button type="button" class="link" data-info="${esc(r.id)}">Costs</button>${id === "mine" ? `<button type="button" class="link" data-act="drop-mine">Drop it</button>` : `<button type="button" class="link" data-no="${esc(r.id)}">Not this one</button>`}</div>
      </article>`;
    }).join("");
    box.scrollLeft = left; if (held) (box.querySelector(`[data-card="${held}"]`) || box.querySelector(".on .pick"))?.focus({ preventScroll: true });
    const now = sel && !allView ? [sel.id, S.trip.leave, sumNights()].join() : ""; if (now && now !== shownCard) { const on = box.querySelector(".card.on"); if (on) { const a = on.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) box.scrollLeft += a.left - b.left - 14; } }
    shownCard = now;
  }
  const breaks = r => { const b = E.broken(r, S.rules).filter(k => k !== "hidden"); return limits().concat(S.rules.noCarInLondon ? { k: "noCarInLondon", text: "no car in London" } : []).filter(l => b.includes(l.k)).map(l => l.text).join(", "); };
  function why(r) {
    const c = [["maxcost", "Too dear"], ["maxhours", "Too long"]];
    if (r.ch) c.push(["maxch", "Too many changes"]);
    if (r.start < 600) c.push(["noEarly", "Too early"]);
    if (r.f.stops) c.push(["nonstop", "Don't like stopovers"]);
    if (r.hired) c.push(["ban:car", "Don't want to drive"]);
    if (r.legs.some(l => l.how === "coach")) c.push(["ban:coach", "Not a coach"]);
    return `<h2>Why not this one?</h2><p>${gbp(r.total)}, ${esc(r.f.air.replace(", nonstop", ""))}, ${r.order.map(label).map(esc).join(", ")}</p><div class="chips" style="margin-top:10px">${c.map(x => `<button type="button" data-why="${x[0]}">${x[1]}</button>`).join("")}<button type="button" data-why="own">Something else</button><button type="button" data-why="just">Just hide it</button></div>`;
  }
  const low = x => /^(Elizabeth|Gatwick)/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1);       // place names keep their capital
  const legName = l => l.how === "train" && l.fare === "flat" ? (l.a === "Gatwick" || l.b === "Gatwick" ? "Gatwick train" : "Elizabeth line") : MODE[l.how];
  const gaps = r => r.pts.slice(1).map((b, i) => { const legs = r.legs.filter(l => l.gap === i), main = legs.reduce((x, y) => y.min > x.min ? y : x); return { a: r.pts[i], b, i, legs, main, doors: r.doors.filter(d => d.gap === i), min: legs.concat(r.doors.filter(d => d.gap === i)).reduce((s, l) => s + l.min, 0), cost: legs.concat(r.doors.filter(d => d.gap === i)).reduce((s, l) => s + l.cost, 0) }; });

  const ways = g => [...new Set(g.legs.filter(l => l.min > 12).map(l => l.how))], gapName = g => { const n = [...new Set(g.legs.filter(l => l.min > 12 || g.legs.length === 1).map(legName))]; return (n.length ? n : [legName(g.main)]).map((x, i) => i ? low(x) : x).join(", then "); };
  const gapIcons = g => (ways(g).length ? ways(g) : [g.main.how]).map(icon).join("");
  function drawTrip() {
    const r = current(), box = $("trip"); if (!r) { box.innerHTML = ""; return; }
    box.style.setProperty("--c", colorOf(r));
    const g = gaps(r), P = '<span class="p" aria-hidden="true">+</span>', L = `<span class="p lock">${LOCK}</span>`;
    const fly = way => `<button type="button" class="leg${flightLock() ? " held" : ""}" data-pop="flight" aria-label="Flight ${way === "in" ? "to" : "from"} the UK${flightLock() ? ", locked" : ""}: see flights">${icon("plane")}<span><b>${esc((way === "in" ? r.f.a : r.f.b).replace(" Airport", ""))}</b> ${clock(way === "in" ? r.f.land : r.f.leaves)}</span>${flightLock() ? L : P}</button>`;
    let h = fly("in");
    g.forEach((x, i) => {
      h += `<button type="button" class="leg${legLock(x.a, x.b) ? " held" : ""}" data-pop="leg" data-i="${i}" aria-label="${legLock(x.a, x.b) ? "Locked: " : ""}${esc(gapName(x))} from ${esc(label(x.a))} to ${esc(label(x.b))}: change it">${gapIcons(x)}<span>${hm(x.min)}</span>${legLock(x.a, x.b) ? L : P}</button>`;
      h += i < r.order.length ? `<button type="button" class="stop" data-pop="stop" data-p="${esc(x.b)}"><span>${esc(label(x.b))}<small>${many(r.n[x.b], "night")}<span class="when">, ${short(r.dates[x.b][0])}</span></small></span>${orderLock() ? L : P}</button>` : "";
    });
    const left = box.scrollLeft; box.innerHTML = h + fly("out"); box.scrollLeft = left;
  }

  function routeLines(r, color, look) {
    const out = [], shift = look.shift || 0, move = p => shift ? [p[0] + shift * .05, p[1] + shift * .035] : p;
    for (const w of ["in", "out"]) out.push({ pts: TripMap.flight(r.f, w).pts.map(p => p[0] > 48 ? move(p) : p), color, dash: DASH.plane, weight: Math.max(2, look.weight - 2), opacity: look.opacity * .85, click: look.click });
    for (const l of r.legs) {
      const a = E.where(S.trip, l.a), b = E.where(S.trip, l.b);
      out.push({ pts: TripMap.path(l.how, l.a, l.b, a, b).map(move), color, dash: DASH[l.how], weight: look.weight, opacity: look.opacity, halo: look.halo, click: look.click });
    }
    return out;
  }
  function el(html, fn) { const d = document.createElement("div"); d.innerHTML = html; const x = d.firstElementChild; if (fn) x.addEventListener("click", e => { e.stopPropagation(); fn(x); }); return x; }
  const middle = pts => { let t = 0; const d = pts.map((p, i) => i ? t += E.km(pts[i - 1], p) : 0), h = t / 2, i = Math.max(1, d.findIndex(x => x >= h)), k = (h - d[i - 1]) / (d[i] - d[i - 1] || 1), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  let lastFit = "";
  function drawMap(fit) {
    if (!map || cards.some(c => c.r.pts.some(p => !E.where(S.trip, p)))) return;       // mid-change: the next draw is on its way
    const sel = current(), lines = [], marks = []; if (!sel) { map.draw([], []); return; }
    const pick = c => e => { if (e && e.originalEvent) e.originalEvent.stopPropagation?.(); choose(c.labels[0].id); };
    const own = S.mine && byId(S.mine), every = allView && own && !cards.some(c => c.r === own) ? cards.concat({ r: own, labels: [{ id: "mine", name: "Your version" }] }) : cards;
    every.forEach((c, i) => { if ((c.r !== sel && !wide) || allView) lines.push(...routeLines(c.r, colorOf(c.r), { weight: allView ? 5 : 3, opacity: allView ? .9 : .22, shift: i + 1 - cards.length / 2, click: pick(c) })); });
    const color = colorOf(sel), stops = new Set();
    if (allView) {
      every.forEach(c => c.r.order.forEach(p => stops.add(p)));
      if (wide) marks.push({ at: TripMap.BKK, el: el(`<span class="pin flat" style="--c:${MINE}">Bangkok</span>`), z: 350 }, { at: [53, -2], el: el(`<span class="pin flat" style="--c:${MINE}">UK</span>`), z: 350 });
      else stops.forEach(p => marks.push({ at: E.where(S.trip, p), el: el(`<span class="pin flat" style="--c:${MINE}">${esc(label(p))}</span>`), z: 500 }));
      if (!wide) every.forEach((c, i) => { const l = c.r.legs.slice().sort((a, b) => b.min - a.min)[i % Math.min(2, c.r.legs.length)], m = middle(TripMap.path(l.how, l.a, l.b, E.where(S.trip, l.a), E.where(S.trip, l.b))); marks.push({ at: [m[0] + (i - 2) * .22, m[1] + (i % 2 ? .3 : -.3)], el: el(`<button type="button" class="pin leg" style="--c:${colorOf(c.r)};padding-right:10px">${icon(l.how)}${gbp(c.r.total)}</button>`, () => choose(c.labels[0].id)), z: 600 + i }); });
    } else if (wide) {
      lines.push(...routeLines(sel, color, { weight: 5, opacity: 1 }));
      const hubs = new Map(["in", "out"].map(w => TripMap.flight(sel.f, w)).filter(h => h.hub).map(h => [h.hub, h.pts[40]]));
      hubs.forEach((at, name) => marks.push({ at, el: el(`<span class="pin flat" style="--c:${color}">${name}</span>`), z: 350 }));
      marks.push({ at: TripMap.BKK, el: el(`<span class="pin flat" style="--c:${color}">Bangkok</span>`), z: 350 }, { at: E.UK[sel.f.a], el: el(`<span class="pin flat" style="--c:${color}">UK</span>`), z: 350 });
    } else {
      lines.push(...routeLines(sel, color, { weight: 6, opacity: 1, halo: true }));
      const g = gaps(sel);
      g.forEach(x => {
        const l = x.main, m = middle(TripMap.path(l.how, l.a, l.b, E.where(S.trip, l.a), E.where(S.trip, l.b)));
        if (E.km(E.where(S.trip, x.a), E.where(S.trip, x.b)) > (small.matches ? 60 : 40)) marks.push({ at: m, el: el(`<button type="button" class="pin leg" style="--c:${color}" aria-label="${esc(gapName(x))}, ${esc(label(x.a))} to ${esc(label(x.b))}: change it">${gapIcons(x)}${hm(x.min)}<b class="plus">${legLock(x.a, x.b) ? LOCK : "+"}</b></button>`, n => openPop("leg", x.i, n)), z: 400 });
      });
      const west = p => { const l = E.where(S.trip, p)[1], all = sel.order.map(q => E.where(S.trip, q)[1]); return l <= (Math.min(...all) + Math.max(...all)) / 2 && all.length > 1; };
      sel.order.forEach(p => marks.push({ at: E.where(S.trip, p), el: el(`<span class="dot" style="--c:${color}"></span>`), z: 650 }));
      sel.order.forEach((p, i) => marks.push({ at: E.where(S.trip, p), el: el(`<button type="button" class="pin stop ${west(p) ? "west" : "east"}" style="--c:${color}">${i + 1}. ${esc(label(p))}<small>${many(sel.n[p], "night")}</small><b class="plus">${orderLock() ? LOCK : "+"}</b></button>`, n => openPop("stop", p, n)), z: 700 }));
      const port = p => marks.push({ at: E.where(S.trip, p), el: el(`<button type="button" class="pin leg ${E.where(S.trip, p)[1] < -.3 && ["Heathrow", "Gatwick"].includes(p) ? "west" : "east"}" style="--c:${color}" aria-label="Flight at ${esc(p)}: see others">${icon("plane")}${esc(p.replace(" Airport", ""))}<b class="plus">${flightLock() ? LOCK : "+"}</b></button>`, n => openPop("flight", null, n)), z: 300 });
      port(sel.f.a); if (sel.f.b !== sel.f.a) port(sel.f.b);
    }
    map.draw(lines, marks); requestAnimationFrame(tidy);
    const pts = wide ? [TripMap.BKK, [55, -4], [50, 1]] : [...(allView ? every.flatMap(c => c.r.pts) : sel.pts)].map(p => E.where(S.trip, p)), key = JSON.stringify([pts, wide, small.matches]);
    if (fit !== false && key !== lastFit) { lastFit = key; const high = $("map").clientHeight; map.fit(pts, small.matches ? { left: 105, right: 95, top: Math.min(66, high * .3), bottom: Math.min(40, high * .2) } : { left: 90, right: 90, top: 76, bottom: 60 }); }
  }
  /* Slide labels apart when they'd cover each other.  Stops keep their place, and the rest move. */
  const SPOTS = []; for (let x = -90; x <= 90; x += 15) for (let y = -75; y <= 75; y += 15) SPOTS.push([x, y]); SPOTS.sort((a, b) => Math.hypot(a[0], a[1] * 1.2) - Math.hypot(b[0], b[1] * 1.2));
  function tidy() {
    const pins = [...$("map").querySelectorAll(".pin")]; pins.forEach(p => { p.style.translate = p.style.visibility = ""; });
    const rank = p => p.classList.contains("stop") || p.classList.contains("flat") ? 0 : p.textContent.match(/^\d/) ? 2 : 1, put = [];
    pins.sort((a, b) => rank(a) - rank(b)).forEach(p => {
      const b0 = p.getBoundingClientRect(), box = $("map").getBoundingClientRect(), near = b0.right > box.left && b0.left < box.right;
      const push = near ? Math.max(0, box.left + 5 - b0.left) - Math.max(0, b0.right - box.right + 5) : 0, b = { left: b0.left + push, right: b0.right + push, top: b0.top, bottom: b0.bottom };   // keep labels on the map
      const hit = ([x, y]) => put.some(q => b.left + x < q.right + 3 && b.right + x > q.left - 3 && b.top + y < q.bottom + 3 && b.bottom + y > q.top - 3);
      const s = SPOTS.find(s => !hit(s)); if (!s) { p.style.visibility = "hidden"; return; }     // no room: it's still in the trip line below
      p.style.translate = s[0] + push + "px " + s[1] + "px"; put.push({ left: b.left + s[0], right: b.right + s[0], top: b.top + s[1], bottom: b.bottom + s[1] });
    });
  }
  function choose(id) { allView = false; whyFor = null; pickCard(id); $("show-all").setAttribute("aria-pressed", "false"); draw(); save(); }
  /* "Cheapest" follows the cheapest.  Any other card is that one route, and stays put while it fits. */
  function pickCard(id) { const c = cards.find(c => c.labels.some(l => l.id === id)); if (c && /^(next|catch)/.test(id)) { S.mine = c.r.id; S.sel = "mine"; } else S.sel = id; }
  $("show-all").onclick = () => { allView = !allView; $("show-all").setAttribute("aria-pressed", allView); closePop(); draw(); };
  $("zoom").onclick = () => { wide = !wide; $("zoom").setAttribute("aria-pressed", wide); draw(); };

  /* On a phone the nights and the steps are folded away, so the map has the room. */
  function details(open) { document.body.classList.toggle("details", open); $("details").setAttribute("aria-expanded", String(open)); }
  $("details").onclick = () => { const open = !document.body.classList.contains("details"); details(open); try { localStorage.setItem("details", open ? "1" : ""); } catch (e) { /* only for this visit */ } };
  try { details(!!localStorage.getItem("details")); } catch (e) { /* starts folded */ }

  /* ---------- dates ---------- */
  const least = () => S.trip.stops.length + 1;             // a flight that lands a day late still needs a night at each stop
  /* Share a new number of nights between the stops, in the proportions last set by hand. */
  function spread(t, total) {
    const same = t.shared && t.stops.every(p => t.shared.now[p] === t.nights[p]) && Object.keys(t.shared.now).length === t.stops.length;
    const shape = same ? t.shared.shape : Object.fromEntries(t.stops.map(p => [p, t.nights[p]])), all = t.stops.reduce((s, p) => s + shape[p], 0);
    const want = t.stops.map(p => ({ p, x: total * shape[p] / all })); want.forEach(w => { w.n = Math.max(1, Math.floor(w.x)); });
    let left = total - want.reduce((s, w) => s + w.n, 0);
    while (left) { const d = Math.sign(left), w = want.filter(w => d > 0 || w.n > 1).reduce((a, b) => d * (b.x - b.n) > d * (a.x - a.n) ? b : a); w.n += d; left -= d; }
    want.forEach(w => { t.nights[w.p] = w.n; }); t.shared = { shape, now: Object.fromEntries(want.map(w => [w.p, w.n])) };
  }
  const homeDay = () => S.trip.leave + sumNights();
  function setDates(from, to) { return s => { const t = s.trip, n = to - from; t.leave = from; if (n !== t.stops.reduce((x, p) => x + t.nights[p], 0)) spread(t, n); }; }
  const weeks = n => n % 7 ? many(n, "night") : many(n / 7, "week"), shared = () => { const r = current(); return (r ? r.order : S.trip.stops).map(p => `${label(p)} ${r ? r.n[p] : S.trip.nights[p]}`).join(", "); };
  let dateBefore = null, dateWas = null, lastSlide = null;
  const slide = (from, to) => { if (!dateBefore) { dateBefore = clone(S); dateWas = current(); } return lastSlide = change(setDates(from, to), { quiet: true, silent: true, fit: false }); };
  async function slid() {
    if (!dateBefore) return; const before = dateBefore, was = dateWas; dateBefore = dateWas = null;
    drawDates(); if (JSON.stringify(before.trip) === JSON.stringify(S.trip)) return;
    await lastSlide;
    if (!cards.length && !(S.sel === "mine" && byId(S.mine))) { job++; S = before; await work(); save(); return say("Nothing fits on those dates with your limits and locks, so I've put the dates back."); }
    if (S.sel === "mine" && before.sel !== "mine") { stay(before.sel, before.mine !== S.mine ? before.mine : null); draw(false); }
    const [more, ...tap] = cheaper(before.sel);
    lookSoon(); undo.push(before); $("undo").disabled = false; const now = current(), old = before.trip.stops.reduce((x, p) => x + before.trip.nights[p], 0);
    if (now && was) say(`${old === sumNights() ? "Same length" : `${weeks(sumNights())} away: ${shared()}`}.  ${gbp(was.total)} → ${gbp(now.total)} (${plusMinus(Math.round(now.total) - Math.round(was.total), gbp)})${moves(was, now, { nights: true }).map(x => ", " + x).join("")}.${more}`, ...tap);
  }
  $("leave").oninput = () => { const to = homeDay(); slide(Math.min(+$("leave").value, to - least()), to); };
  $("back").oninput = () => slide(S.trip.leave, Math.max(+$("back").value, S.trip.leave + least()));
  $("leave").onchange = $("back").onchange = slid;
  /* drag the bar between the two ends to move the whole trip */
  let grab = null;
  $("band").onpointerdown = e => { grab = { x: e.clientX, leave: S.trip.leave, n: sumNights(), px: ($("leave").offsetWidth - 26) / LAST }; $("band").setPointerCapture(e.pointerId); e.preventDefault(); };
  $("band").onpointermove = e => { if (!grab) return; const v = Math.max(0, Math.min(LAST - grab.n, grab.leave + Math.round((e.clientX - grab.x) / grab.px))); if (v !== S.trip.leave) slide(v, v + grab.n); };
  $("band").onpointerup = $("band").onpointercancel = () => { grab = null; slid(); };
  const shift = d => { const n = sumNights(), v = Math.max(0, Math.min(LAST - n, S.trip.leave + d)); return change(setDates(v, v + n), { fit: false }); };
  $("day-less").onclick = () => shift(-1); $("day-more").onclick = () => shift(1);
  function popDates(r) {
    const t = S.trip, n = sumNights(), home = homeDay(), step = (id, text, val, less, more, attr) => `<h3>${text}</h3><div class="step"><button type="button" id="${id}-less" ${attr(-1)} aria-label="${text}: one less" ${less ? "" : "disabled"}>−</button><span aria-live="polite">${val}</span><button type="button" id="${id}-more" ${attr(1)} aria-label="${text}: one more" ${more ? "" : "disabled"}>+</button></div>`;
    return `<h2>Your dates</h2><p>${many(n, "night")} in all, 1 March to 31 May</p>
      ${step("d-leave", "Leave Bangkok", long(t.leave), t.leave > 0, n > least(), d => `data-end="leave" data-by="${d}"`)}
      ${step("d-home", "Fly home", long(home), n > least(), home < LAST, d => `data-end="home" data-by="${d}"`)}
      <h3>How long</h3><div class="chips">${[1, 2, 3, 4, 6].map(w => `<button type="button" data-weeks="${w}" aria-pressed="${n === w * 7}">${many(w, "week")}</button>`).join("")}</div>
      ${r.order.map(p => step("d-" + t.stops.indexOf(p), "Nights in " + esc(label(p)), many(t.nights[p], "night"), room(p, -1) && (swaps() || n > least()), room(p, 1), d => `data-n="${d}" data-p="${esc(p)}"`)).join("")}
      ${r.order.some(p => r.n[p] < t.nights[p]) ? `<p class="note">One of these nights is on the plane, because you land the next morning.</p>` : ""}<p class="note">${r.sample ? "These are sample prices, made up to try the map." : r.fareEst ? "Flight prices are estimated for your dates, from Kiwi.com searches on 26 December 2026 for six leaving days.  The leaving day changes the price a lot." : "These are the dates the flight prices were checked for."}</p>`;
  }

  /* ---------- nights at each stop ---------- */
  /* S.fixed: the trip keeps its length, so a night added at one stop comes from another.  S.give remembers which one, for each stop. */
  const swaps = () => !!S.fixed && S.trip.stops.length > 1;
  const sleeps = p => { const r = current(); return r && r.n[p] !== undefined ? r.n[p] : S.trip.nights[p]; };       // a night on the plane isn't one here
  const longest = l => l.reduce((a, b) => !a || sleeps(b) > sleeps(a) ? b : a, null);
  const others = (p, d) => S.trip.stops.filter(q => q !== p && (d < 0 || sleeps(q) > 1));
  const partner = (p, d) => { const l = others(p, d), g = (S.give || {})[p]; return l.includes(g) ? g : longest(l); };
  const room = (p, d) => swaps() ? (d > 0 || sleeps(p) > 1) && !!partner(p, d) : d > 0 ? homeDay() < LAST : sleeps(p) > 1;
  const moveNights = (a, b, k, did) => change(s => { s.trip.nights[a] -= k; s.trip.nights[b] += k; }, { did: did || `${many(k, "night")} moved from ${label(a)} to ${label(b)}.`, fit: false });
  async function nudge(p, d) {
    if (!room(p, d)) return;
    if (!swaps()) { const n = S.trip.nights[p] + d; return change(s => { s.trip.nights[p] = n; }, { did: `${label(p)}: ${many(n, "night")}.`, fit: false }); }
    const q = partner(p, d), pick = (S.give || {})[p], short = d > 0 && pick && pick !== q && S.trip.stops.includes(pick) ? `${label(pick)} is down to its last night, so this one came from ${label(q)}.` : "";
    if (!await moveNights(d > 0 ? q : p, d > 0 ? p : q, 1, short)) return;
    const alt = longest(others(p, d).filter(x => x !== q)); if (!alt || $("said").querySelector("button:not(.shut)")) return;
    say(lastSaid, `${d > 0 ? "Take it from" : "Give it to"} ${label(alt)}`, () => { if (d > 0 && sleeps(alt) < 2 || d < 0 && sleeps(q) < 2) return; S.give = Object.assign({}, S.give, { [p]: alt }); return moveNights(d > 0 ? alt : q, d > 0 ? q : alt, 1, d > 0 ? `${label(p)}'s extra night now comes from ${label(alt)}.` : `The night from ${label(p)} now goes to ${label(alt)}.`); });
  }
  function setFixed(on, p, q) {
    S.fixed = on; if (q) S.give = Object.assign({}, S.give, { [p]: q }); save(); drawNights(); again();
    say(on ? `${q ? `Extra nights in ${label(p)} now come from ${label(q)}` : "Extra nights now come from another stop"}, and you still fly home on ${short(homeDay())}.` : "Extra nights now make the trip longer.");
  }
  const segs = new Map(); let lastNights = null, pulled = false;
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  function badge(el, d) { el.querySelector(".chg")?.remove(); const b = document.createElement("i"); b.className = "chg"; b.setAttribute("aria-hidden", "true"); b.textContent = (d > 0 ? "+" : "−") + Math.abs(d); el.append(b); setTimeout(() => b.remove(), 2200); }
  /* "plan" is what the nights would be while you drag an edge. */
  function drawNights(plan) {
    const t = S.trip, r = current(), order = r ? r.order : t.order || t.stops, n = plan || t.nights, box = $("segs"), all = order.reduce((x, p) => x + n[p], 0), late = r ? r.f.late : 0;
    $("nights").style.setProperty("--c", r ? colorOf(r) : MINE); if ($("n-all").firstChild?.nodeValue !== many(all, "night")) $("n-all").textContent = $("fold-n").textContent = many(all, "night");
    $("nights").querySelector(".two").hidden = t.stops.length < 2; $("nights").querySelectorAll("[data-fixed]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.fixed === "1") === swaps())));
    for (const [p, e] of segs) if (!order.includes(p)) { e.remove(); segs.delete(p); }
    for (const p of order) if (!segs.has(p)) {
      const e = document.createElement("div"), P = esc(p), name = esc(label(p)); e.className = "seg"; e.dataset.seg = p;
      e.innerHTML = `<button type="button" class="what" data-pop="stop" data-p="${P}"><b>${name}</b></button><div class="cnt"><button type="button" data-n="-1" data-p="${P}" aria-label="One night fewer in ${name}">−</button><span></span><button type="button" data-n="1" data-p="${P}" aria-label="One night more in ${name}">+</button></div><div class="cells" aria-hidden="true"></div><i class="grip" aria-hidden="true" title="Drag to move nights between these two stops"></i>`;
      segs.set(p, e); box.append(e);
    }
    if ([...box.children].map(e => e.dataset.seg).join("|") !== order.join("|")) order.forEach(p => box.append(segs.get(p)));
    order.forEach((p, i) => {
      const e = segs.get(p), air = i ? 0 : late, here = n[p] - air, cells = e.querySelector(".cells"), had = cells.children.length; e.style.flexGrow = n[p];
      e.querySelector(".cnt span").innerHTML = `<b>${here}</b> ${here === 1 ? "night" : "nights"}`;
      e.querySelector("[data-n='-1']").disabled = !room(p, -1); e.querySelector("[data-n='1']").disabled = !room(p, 1);
      while (cells.children.length > n[p]) cells.lastChild.remove();
      while (cells.children.length < n[p]) { const c = document.createElement("i"); if (had) { c.className = "new"; c.addEventListener("animationend", () => c.classList.remove("new")); } cells.append(c); }
      [...cells.children].forEach((c, k) => { c.classList.toggle("air", k < air); c.title = k < air ? "This night is on the plane" : ""; });
      e.querySelector(".grip").hidden = i === order.length - 1;
    });
    if (plan) { pulled = true; return; }
    const was = lastNights; lastNights = Object.assign({}, t.nights, { all }); const flew = pulled; pulled = false;
    if (!was || dateBefore || order.some(p => was[p] === undefined)) return;
    const diff = order.filter(p => was[p] !== n[p]); if (!diff.length) return;
    diff.forEach(p => badge(segs.get(p), n[p] - was[p])); if (was.all !== all) badge($("n-all"), all - was.all);
    const up = diff.filter(p => n[p] > was[p]), down = diff.filter(p => n[p] < was[p]); if (flew || calm.matches || up.length !== 1 || down.length !== 1) return;
    const to = segs.get(up[0]).querySelector(".cells").lastChild, a = segs.get(down[0]).querySelector(".cells").lastChild.getBoundingClientRect(), b = to.getBoundingClientRect(), f = document.createElement("i"); if (!a.width) return;      // the night flies across
    f.className = "fly"; f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;background:${colorOf(r)}`; document.body.append(f);
    f.animate([{ transform: "none" }, { transform: `translate(${(b.left - a.left) / 2}px,-34px) scale(1.5)`, offset: .5 }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px)` }], { duration: 520, easing: "ease-in-out" }); setTimeout(() => f.remove(), 540);
  }
  /* Drag the edge between two stops to move nights from one to the other.  The trip keeps its length. */
  let pull = null;
  $("segs").addEventListener("pointerdown", e => {
    const g = e.target.closest(".grip"); if (!g) return; e.preventDefault(); const l = [...$("segs").children], i = l.indexOf(g.parentNode), a = l[i].dataset.seg, b = l[i + 1].dataset.seg;
    pull = { g, a, b, x: e.clientX, k: 0, px: (l[i].offsetWidth + l[i + 1].offsetWidth) / (S.trip.nights[a] + S.trip.nights[b]), lo: 1 - sleeps(a), hi: sleeps(b) - 1 }; g.setPointerCapture(e.pointerId); g.classList.add("on");
  });
  $("segs").addEventListener("pointermove", e => { if (!pull) return; const k = Math.max(pull.lo, Math.min(pull.hi, Math.round((e.clientX - pull.x) / pull.px))); if (k === pull.k) return; pull.k = k; drawNights(Object.assign({}, S.trip.nights, { [pull.a]: S.trip.nights[pull.a] + k, [pull.b]: S.trip.nights[pull.b] - k })); });
  const letGo = async keep => { if (!pull) return; const { g, a, b, k } = pull; pull = null; g.classList.remove("on"); if (keep && k) { await moveNights(k > 0 ? b : a, k > 0 ? a : b, Math.abs(k)); again(); } drawNights(); };
  $("segs").addEventListener("pointerup", () => letGo(true)); $("segs").addEventListener("pointercancel", () => letGo(false));

  /* ---------- searching for prices ---------- */
  /* A practice search: it takes time and brings prices in one by one, like a real one, but the prices are made up. */
  const homeOf = t => t.leave + t.stops.reduce((s, p) => s + t.nights[p], 0), priced = t => t.leave === data.priced.leave && homeOf(t) === data.priced.home;
  const huntKey = t => [t.leave, homeOf(t), ...t.stops.filter(p => t.places[p]).sort()].join("|");
  const finds = { key: huntKey, found: {} }; try { finds.found = JSON.parse(localStorage.getItem("samples") || "{}"); } catch (e) { /* starts empty */ }
  E.sample(finds);
  let hunt = 0, huntTimer;
  function toFind() {
    const t = S.trip, k = huntKey(t), have = finds.found[k] || { f: [], other: false }, l = flightLock(), want = priced(t) ? [] : l ? data.flights.filter(f => f.code === l.code) : data.flights;
    return { k, flights: want.filter(f => !have.f.includes(f.code)), other: !have.other && (!priced(t) || t.stops.some(p => t.places[p])), added: t.stops.filter(p => t.places[p]), locked: !!l };
  }
  function lookSoon() { clearTimeout(huntTimer); const n = toFind(); if (hunting && hunting !== n.k) stopHunt(); if (n.flights.length || n.other) huntTimer = setTimeout(search, 900); }
  let hunting = null;
  function stopHunt() { hunt++; hunting = null; $("hunt").hidden = true; $("cards").classList.remove("looking"); }
  async function search() {
    const n = toFind(); if (dateBefore || grab || !(n.flights.length || n.other)) return;
    const me = ++hunt, was = current(), pause = ms => new Promise(r => setTimeout(r, ms)), small5 = S.trip.stops.length < 4; hunting = n.k;
    const got = finds.found[n.k] || (finds.found[n.k] = { f: [], other: false }), tell = (text, part) => { $("hunt-text").textContent = text; $("hunt-bar").style.width = part * 100 + "%"; };
    const show = last => { if (!small5) return; const f = []; for (const s of E.search(S.trip)) for (const r of s.routes) f.push(r); const kept = last && hold(); all = f; if (last) { settle(); kept(); } else cards = cards.map(c => ({ r: byId(c.r.id) || c.r, labels: c.labels }));   // prices land in place, and the cards sort once at the end
      drawDates(); drawCards(); drawTrip(); drawMap(false); refresh(); };
    const old = new Map(all.map(r => [r.id, r.total])), chosen = S.sel;
    $("hunt").hidden = false; $("cards").classList.add("looking");
    const days = `${short(S.trip.leave)} to ${short(homeDay())}`, steps = n.flights.length + (n.other ? 2 : 0); let done = 0;
    tell(n.flights.length ? `I need to search for ${days}…` : `I need to look up ${n.added.map(label).join(" and ")}…`, .03); await pause(700); if (me !== hunt) return;
    for (const f of n.flights) {
      tell(`${n.locked ? "Checking your locked flight" : "Checking flights"}: ${flightName(f)}`, ++done / steps); await pause(280); if (me !== hunt) return;
      got.f.push(f.code); if (done % 3 === 0) show();
    }
    if (n.other) { for (const text of ["Checking places to stay", n.added.length ? `Checking travel to ${n.added.map(label).join(" and ")}` : "Checking trains, coaches, and cars"]) { tell(text + "…", ++done / steps); await pause(600); if (me !== hunt) return; } got.other = true; }
    const keys = Object.keys(finds.found); if (keys.length > 40) delete finds.found[keys[0]]; try { localStorage.setItem("samples", JSON.stringify(finds.found)); } catch (e) { /* only for this visit */ }
    stopHunt(); if (small5) { show(true); drawLocks(); } else { const kept = hold(); await work(false); kept(); draw(false); refresh(); }
    const now = current(), beaten = now && was && S.sel === chosen && chosen !== "mine" && now.id !== was.id && byId(was.id) && old.has(was.id); const [more, ...tap] = cheaper(chosen); if (now && was) say(`Found prices for ${n.flights.length ? days : n.added.map(label).join(" and ")}: ${beaten ? `your route went from ${gbp(old.get(was.id))} to ${gbp(byId(was.id).total)}, so a different one is now ${(cards.find(c => c.r === now)?.labels.find(l => l.id === S.sel)?.name || "best").toLowerCase()}, at ${gbp(now.total)}: ${moves(was, now).join(", ")}` : (old.has(now.id) ? gbp(old.get(now.id)) + " → " : "") + gbp(now.total)}.  These are samples, made up to try the map.${more}`, ...tap);
  }
  $("hunt-stop").onclick = () => { stopHunt(); drawCards(); say("Stopped.  Prices marked “about” are still estimates.", "Search again", search); };

  /* ---------- the plus signs ---------- */
  let opener = null, caseless = false;       // caseless: this panel also lists flights with no price for a case
  function closePop() { if ($("pop").hidden) return; const back = $("pop").contains(document.activeElement) && opener; opener = null; $("pop").hidden = true; placeSaid(); if (back) { const d = back.dataset, same = d.pop && [...document.querySelectorAll(`[data-pop="${d.pop}"]`)].find(x => x.dataset.i === d.i && x.dataset.p === d.p); (back.isConnected ? back : same || $("cards").querySelector(".on .pick"))?.focus({ preventScroll: true }); } if (!$("side").classList.contains("open")) $("shade").hidden = true; popFor = null; document.querySelectorAll("[aria-expanded=true]").forEach(x => x.setAttribute("aria-expanded", "false")); }
  function openPop(kind, arg, from) {
    const pop = $("pop"), r = kind === "costs" || kind === "why" ? byId(arg) : current(); if (!r) return;
    if (from) { opener = from; caseless = false; } const at = from ? from.getBoundingClientRect() : null; popFor = { kind, arg };
    pop.innerHTML = `<button type="button" class="x" data-act="close-pop" aria-label="Close">×</button>` + { stop: popStop, dates: popDates, leg: popLeg, flight: popFlight, costs: popCosts, add: popAdd, why }[kind](r, arg);
    pop.hidden = false; pop.setAttribute("aria-label", pop.querySelector("h2").textContent); pop.scrollTop = 0;
    if (small.matches) $("shade").hidden = false;
    else if (at) { const w = 350, h = Math.min(pop.offsetHeight, innerHeight * .86); pop.style.left = Math.max(10, Math.min(innerWidth - w - 10, at.left + at.width / 2 - w / 2)) + "px"; pop.style.top = Math.max(10, at.top - h - 10 > 10 ? at.top - h - 10 : Math.min(innerHeight - h - 10, at.bottom + 10)) + "px"; }
    pop.querySelector("button.x").focus({ preventScroll: true }); placeSaid();
  }
  /* new prices: redraw an open panel without taking the keyboard from what you are doing */
  const refresh = () => { if (!popFor || popFor.kind === "add" || popFor.kind === "why") return; const on = document.activeElement, inside = $("pop").contains(on); again(); if (!inside && on && on.isConnected) on.focus({ preventScroll: true }); };
  const again = () => { if (!popFor) return; const { kind, arg } = popFor, y = $("pop").scrollTop; if (kind === "stop" && !S.trip.stops.includes(arg)) return closePop(); const f = document.activeElement?.id; openPop(kind, arg); $("pop").scrollTop = y; if (f && $(f)) $(f).focus({ preventScroll: true }); };
  function delta(r, base) { const c = Math.round(r.total) - Math.round(base.total), t = r.time - base.time; return `<span class="d ${c < -.5 ? "less" : ""}">${plusMinus(c, gbp)}</span><small>${Math.abs(t) < 1 ? "same time" : hm(Math.abs(t)) + (t > 0 ? " longer" : " quicker")}${r.ch !== base.ch ? ", " + (r.ch > base.ch ? many(r.ch - base.ch, "more change").replace("more changes", "more changes") : many(base.ch - r.ch, "fewer change")) : ""}${r.warn.length > base.warn.length ? ".  " + esc(r.warn[r.warn.length - 1]) : ""}</small>`; }
  const find = test => { const r = current(), pool = r.cab ? withCabs : ranked; return E.nearest(pool.filter(x => x.warn.every(w => r.warn.includes(w))), r, test) || E.nearest(pool, r, test) || E.nearest(withCabs, r, test) || E.nearest(all.filter(x => !(S.rules.noCarInLondon && x.inLondon) && S.locks.every(l => E.holds(x, l)) && !x.detour), r, test); };
  /* What else has to change when one journey does, because a hire car starts and ends somewhere. */
  const knock = (r, x, i) => { const a = gaps(r), b = gaps(x), c = b.filter((g, k) => k !== i && gapName(g) !== gapName(a[k])); return c.length ? "Also changes " + c.map(g => `${label(g.a).replace(" Airport", "")} to ${label(g.b).replace(" Airport", "")} (${low(gapName(g))})`).join(", ") : ""; };

  /* ---------- locks ---------- */
  const flightName = f => f.air.replace(", nonstop", "") + (f.a === f.b ? " via " + f.a.replace(" Airport", "") : ", " + f.a.replace(" Airport", "") + " in, " + f.b.replace(" Airport", "") + " home");
  const lockText = l => l.what === "flight" ? flightName(data.flights.find(f => f.code === l.code)) : l.what === "order" ? "Order: " + l.value.filter(p => S.trip.stops.includes(p)).map(label).join(", ") : `${l.name || MODE[l.mode]}, ${label(l.a)} to ${label(l.b)}`;
  const flightLock = () => S.locks.find(l => l.what === "flight"), orderLock = () => S.locks.find(l => l.what === "order"), legLock = (a, b) => S.locks.find(l => l.what === "journey" && l.a === a && l.b === b);
  const lockBtn = (l, now, text) => `<button type="button" class="lockit${now ? " on" : ""}" id="lockit" data-lock="${esc(JSON.stringify(now || l))}" aria-pressed="${!!now}">${LOCK}<span>${now ? "Locked.  Tap to unlock" : text}</span></button>`;
  async function lock(l, silent) {
    const r = current(), rest = S.locks.filter(x => !(x.what === l.what && (l.what !== "journey" || x.a === l.a && x.b === l.b)));
    const ok = await change(s => { s.locks = rest.concat(l); if (r && E.holds(r, l)) { s.mine = r.id; s.sel = "mine"; } }, { silent: true, none: `No route keeps ${lockText(l)} as well as your other locks and wishes.  Unlock or drop something first.` });
    if (ok) { const c = cards.find(c => c.r === current()); if (c) { if (!/^(next|catch)/.test(c.labels[0].id)) S.mine = null; pickCard(c.labels[0].id); save(); draw(); } if (!silent) say(`Locked ${lockText(l)}.  ${fits()}`); }
    return ok;
  }
  const same = (a, b) => a.what === b.what && a.code === b.code && a.a === b.a && a.b === b.b;
  const keep = s => { const r = current(); if (r) { s.mine = r.id; s.sel = "mine"; } };       // stay on the route you're looking at
  function settleOn() { const c = cards.find(c => c.r === current()); if (c) { if (!/^(next|catch)/.test(c.labels[0].id)) S.mine = null; pickCard(c.labels[0].id); save(); draw(); } }
  async function unlock(l) { const ok = await change(s => { keep(s); s.locks = l ? s.locks.filter(x => !same(x, l)) : []; }, { did: l ? `Unlocked ${lockText(l)}.` : "Everything unlocked.", same: "Your trip stays as it is.", keepEmpty: true }); if (ok) settleOn(); return ok; }
  const fits = () => ranked.length === 1 ? "Only one route fits." : `${ranked.length.toLocaleString("en-GB")} routes still fit, and the cards show the best of them.`;
  function drawLocks() {
    const n = S.locks.length, lim = limits().filter(l => ["maxcost", "maxhours", "maxch", "hidden"].includes(l.k)); $("cap").classList.toggle("locked", !!(n || lim.length));
    const limited = lim.length ? `<b>Your limits:</b>${lim.map(l => `<span class="chip">${esc(l.text)}<button type="button" data-drop="${l.k}" data-v="" aria-label="Drop ${esc(l.text)}">×</button></span>`).join("")}` : "";
    $("cap").innerHTML = !n && limited ? limited : n ? limited + `<b>${LOCK}Every route keeps:</b>${S.locks.map(l => `<span class="chip">${esc(lockText(l))}<button type="button" data-unlock="${esc(JSON.stringify(l))}" aria-label="Unlock ${esc(lockText(l))}">×</button></span>`).join("")}${n > 1 ? '<button type="button" class="link" data-act="unlock-all">Unlock all</button>' : ""}` : "Prices are for two people, with flights, UK travel, and beds.  Tap a + to change something or lock it.";
  }

  function popStop(r, p) {
    const t = S.trip, i = r.order.indexOf(p), bed = r.bed[p];
    const swap = d => { const o = r.order.slice(); [o[i], o[i + d]] = [o[i + d], o[i]]; return o; };
    const fixed = !orderLock() && t.order, sorts = orderLock() ? "" : [[-1, "Go here sooner"], [1, "Go here later"]].filter(m => r.order[i + m[0]]).map(([d, text]) => { const o = swap(d), x = reach(r, o); return x ? `<button type="button" class="opt" data-order="${d}" data-p="${esc(p)}"><span>${d < 0 ? "←" : "→"}</span><span>${text}</span>${delta(x, r).replace("<small>", `<small>${o.map(label).map(esc).join(", ")}: `).replace("</small>", also(r, x, { order: true }) + (cheapCatch ? `.  Or from ${gbp(cheapCatch.total)}, with a catch` : "") + "</small>")}</button>` : ""; }).join("") + (fixed ? `<p class="note">You chose this order, so every route keeps it.</p><button type="button" class="link" data-act="free-order">Try other orders too</button>` : "");
    const late = r.n[p] < t.nights[p] ? `<p class="note">You land the next morning on this flight, so it's ${many(r.n[p], "night")} here.</p>` : "";
    return `<h2>${esc(label(p))}</h2><p>${long(r.dates[p][0])} to ${long(r.dates[p][1])}</p>
      <h3>Nights</h3><div class="step"><button type="button" id="n-less" data-n="-1" data-p="${esc(p)}" aria-label="One night fewer" ${room(p, -1) ? "" : "disabled"}>−</button><span aria-live="polite">${many(t.nights[p], "night")}</span><button type="button" id="n-more" data-n="1" data-p="${esc(p)}" aria-label="One night more" ${room(p, 1) ? "" : "disabled"}>+</button></div>${late}${t.stops.length > 1 ? `<p class="note">An extra night here:</p><div class="chips"><button type="button" id="g-trip" data-fixed="0" aria-pressed="${!swaps()}">Makes the trip longer</button>${r.order.filter(q => q !== p).map((q, k) => `<button type="button" id="g-${k}" data-give="${esc(q)}" data-p="${esc(p)}" aria-pressed="${swaps() && partner(p, 1) === q}" ${sleeps(q) > 1 ? "" : "disabled"}>Comes from ${esc(label(q))}</button>`).join("")}</div>` : ""}
      <h3>Bed</h3><label class="tick"><input type="checkbox" id="free-bed" data-p="${esc(p)}" ${t.free[p] ? "checked" : ""}><span>We have a free bed here<small>${t.free[p] ? (t.free[p] === true ? "" : esc(t.free[p])) : `${esc(bed.name)}, ${gbp(bed.cost)}${bed.gaps ? " (estimated)" : ", free to cancel"}`}</small></span></label>
      ${!data.doors ? "" : `<h3>Station to the door</h3><div class="chips">${E.doorWays(t, p, bed).map(d => `<button type="button" id="w-door-${d.way}" data-door="${d.way}" data-p="${esc(p)}" aria-pressed="${d.way === E.doorOf(t, p, bed).way}">${d.way === "lift" ? "Lift" : DOOR[d.way]}, ${d.cost ? gbp(d.cost) : "free"}</button>`).join("")}</div>
      ${E.doorOf(t, p, bed).miles ? `<div class="step"><button type="button" id="mi-less" data-mile="-1" data-p="${esc(p)}" aria-label="One mile nearer" ${E.doorOf(t, p, bed).miles <= 1 ? "disabled" : ""}>−</button><span aria-live="polite">${many(E.doorOf(t, p, bed).miles, "mile")}</span><button type="button" id="mi-more" data-mile="1" data-p="${esc(p)}" aria-label="One mile further" ${E.doorOf(t, p, bed).miles >= 30 ? "disabled" : ""}>+</button></div>` : ""}<p class="note">${(k => k.length ? `Each way, for two.  This trip uses it ${k.length === 1 ? "once" : "twice"}, and it's in the total.` : "Not needed on this route: you're in a car, a taxi, or on the Elizabeth line to the door.")(r.doors.filter(d => d.p === p))}${E.doorOf(t, p, bed).miles && !t.miles?.[p] && !(t.free[p] && data.far?.[p]) ? "  The distance is a guess, so set it." : ""}</p>`}
      ${t.stops.length > 1 ? `<h3>Order</h3>${sorts || (orderLock() ? "" : `<p class="note">${S.locks.length ? "What you've locked keeps this order." : "No other order fits your wishes."}</p>`)}${fixed ? "" : lockBtn({ what: "order", value: r.order }, orderLock(), "Lock this order of stops")}` : ""}
      <h3>More</h3><div class="chips"><button type="button" data-pop2="add">Add another stop</button>${t.stops.length > 1 ? `<button type="button" data-remove="${esc(p)}">Skip ${esc(label(p))}</button>` : ""}</div>`;
  }
  const sumNights = () => S.trip.stops.reduce((s, p) => s + S.trip.nights[p], 0);
  /* The route you'd get by visiting the stops in this order. */
  let cheapCatch = null;                           // the cheapest way of doing the last order asked about, if it has a catch and saves over £100
  function reach(r, o) { const x = reachOne(r, o); if (cheapCatch && (!x || cheapCatch.total > x.total - 100)) cheapCatch = null; return x; }
  const lowest = (list, o) => { cheapCatch = list.filter(z => z.warn.length && z.order.join() === o.join()).reduce((a, b) => !a || b.total < a.total ? b : a, null); };
  function reachOne(r, o) {
    const better = (x, list) => { const y = list.filter(z => !z.warn.length && z.order.join() === o.join()).reduce((a, b) => !a || b.total < a.total ? b : a, null); return x && y && (x.warn.length || y.total < x.total - 100) ? y : x; };
    if (!S.trip.order) lowest(ranked, o);
    if (!S.trip.order) return better(find(y => y.order.join() === o.join()), ranked);
    const t = clone(S.trip), f = []; t.order = o; for (const s of E.search(t)) f.push(...s.routes);
    const list = E.rank(f, rules(), S.weights), calm = list.filter(x => !x.warn.length), code = y => y.f.code === r.f.code; lowest(list, o);
    return better(E.nearest(calm, r, code) || E.nearest(calm, r, () => true) || E.nearest(list, r, () => true), list);
  }
  const also = (r, x, told) => { const m = moves(r, x, told); return m.length ? ".  Also: " + esc(m.join(", ")) : ""; };
  function choice(r, x, m, mix, i, name) {
    const h = x.hired, from = h && (h.p === h.q ? `from ${label(h.p)}` : `${label(h.p)} to ${label(h.q)}`), drops = gaps(r)[i].legs.some(l => l.how === "car") && !gaps(x)[i].legs.some(l => l.how === "car");
    const pay = !h || r.hired && !drops && h.cost === r.hired.cost ? "" : r.hired ? drops ? `You'd still pay ${gbp(h.cost)} to hire a car, ${from}` : `Car hire would be ${gbp(h.cost)}, ${from}` : `Includes ${gbp(h.cost)} car hire and ${gbp(h.fuel)} fuel`, also = knock(r, x, i);
    return `<button type="button" class="opt" data-swap="${m}" data-way="${esc(mix)}" data-i="${i}" data-to="${esc(x.id)}" aria-pressed="false">${icon(m)}<span>${esc(name)}</span>${delta(x, r)}${pay ? `<small class="also">${esc(pay)}</small>` : ""}${also ? `<small class="also">${esc(also)}</small>` : ""}</button>`;
  }
  const hireText = r => { const h = r.hired; return `${many(h.days, "day")}, ${short(h.pick)} about ${clock(h.from % 1440)} to ${short(h.drop)} about ${clock(h.to)}.  A hire day is 24 hours from pick-up.  ${h.span > h.days ? `<b class="est">The price seen was for ${h.span} days (${esc(h.name)}), so yours could be quite different.</b>` : `${esc(h.name)}${h.est ? ".  Estimated for your dates" : ""}.`}`; };
  const DOOR = { taxi: "Taxi", tube: "Tube", walk: "Walk", lift: "Lift from someone you know" }, station = p => p === "London" ? "Euston" : p === "Telford" ? "Telford station" : label(p) + " station", bedAt = p => S.trip.free[p] && S.trip.free[p] !== true ? S.trip.free[p] : S.trip.free[p] ? "your bed" : "your hotel";
  const doorRow = d => `<dt>${DOOR[d.way]}, ${esc(d.end === "to" ? `${station(d.p)} to ${bedAt(d.p)}` : `${bedAt(d.p)} to ${d.hire ? "the hire car" : station(d.p)}`)}<small>${d.near ? "50 metres" : `${d.miles ? `About ${many(d.miles, "mile")}` : d.min ? `${d.min} min more` : "Time already counted"}`}${d.cost ? d.est ? d.way === "taxi" && ["Chester", "Telford"].includes(d.p) ? ".  Estimated from the council's 2022 taxi rates" : ".  Estimated" : ".  TfL, seen 26 December 2026" : ""}</small></dt><dd>${d.cost ? gbp(d.cost) : "Free"}</dd>`;
  const gapRows = (r, i) => r.doors.filter(d => d.gap === i && d.end === "from").map(doorRow).join("") + r.legs.filter(l => l.gap === i).map(legRow).join("") + r.doors.filter(d => d.gap === i && d.end === "to").map(doorRow).join("");
  function popLeg(r, i) {
    const g = gaps(r)[i], held = legLock(g.a, g.b), mine = E.mixAt(r, i), sameTrip = y => y.f.code === r.f.code && y.order.join() === r.order.join();
    const found = new Map([[mine, r]]); for (const y of all) if (sameTrip(y)) { const m = E.mixAt(y, i); if (!found.has(m)) { const x = find(z => sameTrip(z) && E.mixAt(z, i) === m); if (x) found.set(m, x); } }
    const kinds = ["train", "coach", "car", "taxi"].flatMap(m => { const have = [...found].filter(([, x]) => gaps(x)[i].main.how === m).sort((a, b) => a[0].length - b[0].length); return have.length ? have.map(([mix]) => [m, mix]) : [[m, ""]]; });
    const beaten = mix => { const x = found.get(mix); return mix.includes("+") && mix !== mine && x && [...found.values()].some(y => y !== x && y.total <= x.total && y.time <= x.time); };
    const opts = kinds.filter(([, mix]) => (!held || mix === mine) && !beaten(mix)).map(([m, mix]) => {
      const on = mix === mine, x = found.get(mix);
      const none = { coach: "No coach found for this journey", car: S.rules.noCarInLondon && (g.b === "London" || g.a === "London") ? "No hire found that keeps the car out of London" : "No hire car found for this whole journey", train: "No train fare found", taxi: "Too far for a taxi" }[m];
      /* giving up the car here may leave you paying for one elsewhere, so the version with no hire at all comes first */
      const swapCar = g.legs.some(l => l.how === "car"), bare = x && !on && swapCar && x.hired && m !== "car" && !gaps(x)[i].legs.some(l => l.how === "car") ? find(z => sameTrip(z) && !z.hired && E.mixAt(z, i) === mix) : null;
      if (bare) return choice(r, bare, m, mix, i, gapName(gaps(bare)[i]) + ", no hire car") + choice(r, x, m, mix, i, gapName(gaps(x)[i]) + ", still hiring a car");
      if (x && !on) return choice(r, x, m, mix, i, gapName(gaps(x)[i]) + (r.hired && !x.hired ? ", no hire car" : ""));
      return x ? `<button type="button" class="opt${on ? " on" : ""}" data-swap="${m}" data-way="${esc(mix)}" data-i="${i}" aria-pressed="${on}">${icon(m)}<span>${esc(gapName(on ? g : gaps(x)[i]))}</span>${on ? `<span class="d">now</span><small>${g.legs.length > 1 && ways(g).length > 1 ? "Via " + esc(g.legs[0].b) + ", " : ""}${hm(g.min)}, ${swapCar && g.legs.every(l => l.how === "car") ? gbp(g.legs.reduce((s, l) => s + l.cost, 0)) + " fuel" + (g.doors.some(d => d.cost) ? `, ${gbp(g.doors.reduce((s, d) => s + d.cost, 0))} taxi` : "") : gbp(g.cost)}${swapCar ? `, plus ${gbp(r.hired.cost)} car hire for the trip` : ""}</small>` : ""}</button>` : `<button type="button" class="opt" disabled>${icon(m)}<span>${MODE[m]}</span><small>${none}</small></button>`;
    }).join("") + lockBtn({ what: "journey", a: g.a, b: g.b, mode: g.main.how, mix: E.mixAt(r, i), name: gapName(g) }, held, `Lock this journey: ${low(gapName(g))}`);
    return `<h2>${esc(label(g.a))} to ${esc(label(g.b))}</h2><p>${long(g.legs[0].day)}.  ${hm(g.min)} door to door</p><h3>How you'd go</h3>${opts}<p class="note">Prices show the change to your whole trip, for two.</p>
      <h3>Details</h3><dl>${gapRows(r, i)}</dl>${r.hired && g.legs.some(l => l.how === "car") ? `<p class="note">Car hire is ${gbp(r.hired.cost)} on top, for the whole hire.  ${hireText(r)}</p>` : ""}
      <div class="chips"><button type="button" data-pop2="add" data-gap="${i}">Add a stop here</button></div>`;
  }
  const SRC = { train: "Train fares seen 15 to 17 December 2026", coach: "National Express, seen 17 December 2026", car: "Fuel only, estimated", taxi: "Estimated from the distance" };
  function legRow(l) {
    const bits = [hm(l.min), l.how === "coach" ? `${clock(l.dep)} to ${clock(l.arr)}` : l.ch ? many(l.ch, "change") : "direct"];
    const src = l.home ? "TfL to West Ealing, seen 26 December 2026" : l.guess ? "Estimated from the distance.  No price looked up yet" : SRC[l.how] + (!["car", "taxi"].includes(l.how) && l.est ? ", part estimated" : "");
    return `<dt>${l.how === "car" ? "Fuel" : esc(legName(l))}, ${esc(label(l.a))} to ${esc(label(l.b))}<small>${bits.join(", ")}.  ${src}${l.adv ? `.  ${gbp(l.adv)} can't be refunded` : ""}</small></dt><dd>${gbp(l.cost)}</dd>`;
  }
  function popFlight(r) {
    const held = flightLock(), list = held ? [r] : data.flights.map(f => f.code === r.f.code ? r : find(x => x.f.code === f.code && x.order.join() === r.order.join()) || find(x => x.f.code === f.code)).filter(Boolean).sort((a, b) => a.total - b.total);
    const shown = list.filter(x => x.f.bag || !S.rules.cases || caseless || x === r), hid = held ? 0 : data.flights.length - shown.length;
    return `<h2>Flights</h2><p>Bangkok to the UK and back, for two</p><p class="note">Seen on <a href="https://www.kiwi.com/" target="_blank" rel="noreferrer">Kiwi.com</a> on 17 December 2026 for 27 March to 10 April.${r.fareSample ? "  Your dates show sample prices, made up to try the map." : r.fareEst ? "  Scaled to your dates, from Kiwi.com searches on 26 December 2026." : ""}  ${held ? "" : "Price differences are for your whole trip."}</p>${lockBtn({ what: "flight", code: r.f.code }, held, `Lock ${esc(flightName(r.f))}`)}<p class="note">${held ? "Unlock it to see other flights." : "Locking keeps the flights both ways, because they're priced together."}</p>
      ${shown.map(x => { const same = x === r, port = x.f.a === x.f.b ? x.f.a.replace(" Airport", "") : x.f.a.replace(" Airport", "") + " in, " + x.f.b.replace(" Airport", "") + " home"; return `<button type="button" class="opt${same ? " on" : ""}" data-fly="${esc(x.id)}" aria-pressed="${same}">${icon("plane")}<span>${esc(x.f.air.replace(", nonstop", ""))}<br>${esc(port)}, ${gbp(x.fare)}</span>${same ? '<span class="d">now</span>' : `<span class="d ${x.total < r.total ? "less" : ""}">${plusMinus(Math.round(x.total) - Math.round(r.total), gbp)}</span>`}<small>${x.f.stops ? "1 stop each way" : "Nonstop"}, ${hm(x.f.fly)} in the air and waiting.  Lands ${clock(x.f.land)}${x.f.late ? " the next day" : ""}, ${x.f.bag ? "a case each included" : "cases cost extra, price unknown"}${!same && x.warn.length ? `<br><span class="est">${esc(x.warn.join(".  "))}</span>` : ""}${same ? "" : also(r, x, { fly: true })}</small></button>`; }).join("")}
      ${hid && S.rules.cases ? `<p class="note">${many(hid, "flight")} hidden, because the price of taking a case isn't known.</p><button type="button" data-act="show-caseless">Show them anyway</button>` : ""}`;
  }
  /* the cheapest route may have a catch, so say it exists */
  function catchy(r) { const calm = ranked.filter(x => !x.warn.length), low = calm.length && calm.reduce((a, b) => b.total < a.total ? b : a), x = ranked.filter(x => x.warn.length && x.total < r.total - 1).sort((a, b) => a.total - b.total)[0]; return r === low && x ? `<h3>Cheaper, with a catch</h3><p class="note">${gbp(x.total)} is possible, ${gbp(r.total - x.total)} less.  ${x.warn.map(esc).join(".  ")}${also(r, x)}.</p><button type="button" data-fly="${esc(x.id)}">Show me</button>` : ""; }
  function popCosts(r) {
    const rows = [`<dt>Flights, ${esc(r.f.air.replace(", nonstop", ""))}<small>${r.fareSample ? "Sample price, made up to try the map" : r.fareEst ? "Estimated for your dates, from Kiwi.com searches on 26 December 2026" : "Kiwi.com, seen 17 December 2026"}.  ${r.f.bag ? "A case each is included" : "Cases aren't included, and their price isn't known"}</small></dt><dd>${gbp(r.fare)}</dd>`, ...r.pts.slice(1).map((_, i) => gapRows(r, i))];
    if (r.hired) rows.push(`<dt>Car hire, ${esc(label(r.hired.p))} to ${esc(label(r.hired.q))}<small>${hireText(r)}  With fuel, the car costs ${gbp(r.hired.cost + r.hired.fuel)} in all.</small></dt><dd>${gbp(r.hired.cost)}</dd>`);
    if (r.charge) rows.push(`<dt>Driving in central London</dt><dd>${gbp(r.charge)}</dd>`);
    for (const p of r.order) rows.push(S.trip.free[p] ? `<dt>${esc(label(p))}, ${many(r.n[p], "night")}<small>${S.trip.free[p] === true ? "Free bed" : esc(S.trip.free[p])}</small></dt><dd>Free</dd>` : `<dt>${esc(label(p))}, ${many(r.n[p], "night")}<small>${esc(r.bed[p].name)}, ${r.bed[p].sample ? "sample price, made up to try the map" : r.bed[p].gaps ? "estimated from prices seen 17 December 2026" : "free to cancel, seen 17 December 2026"}</small></dt><dd>${gbp(r.bed[p].cost)}</dd>`);
    return `<h2>What this trip costs</h2><p>For two people: flights, UK travel, and beds.</p><dl>${rows.join("")}<dt class="sum">Total</dt><dd class="sum">${r.sample ? "sample " : r.est ? "about " : ""}${gbp(r.total)} ${esc(extras(r))}</dd></dl><p class="note">Food, days out, and the visa aren't included.  ${r.adv ? gbp(r.adv) + " of the train fares can't be refunded.  " : ""}What it costs to change or cancel the flights isn't known.</p>${catchy(r)}${r.warn.length ? `<p class="est">${r.warn.map(esc).join(".  ")}.</p>` : ""}`;
  }
  function popAdd(r, gap) {
    if (S.trip.stops.length >= 5) return `<h2>Add a stop</h2><p>Five stops is the most this map can plan.  Skip one first.</p>`;
    return `<h2>Add a stop</h2><p class="note">Prices for new places are estimated from the distance until someone looks them up.</p><div class="chips">${["London", "Chester", "Telford"].filter(p => !S.trip.stops.includes(p)).map(p => `<button type="button" data-add="${p}">${label(p)}</button>`).join("")}${["Edinburgh", "Liverpool", "York", "Bath", "Oxford", "Conwy"].filter(p => !S.trip.places[p]).map(p => `<button type="button" data-add="${p}">${p}</button>`).join("")}</div>
      <h3>Somewhere else</h3><form id="add-form" class="row" style="flex-wrap:nowrap"><label class="hide" for="add-place">Place</label><input type="text" id="add-place" list="places" maxlength="60" autocomplete="off" placeholder="Type a place"><datalist id="places">${Object.keys(MORE).map(p => `<option value="${esc(p)}">`).join("")}</datalist><button type="submit" class="go">Add</button></form>`;
  }
  function addStop(name, at, nights, gap) {
    if (!nights) nights = S.trip.nights[name] || 2;                         // a stop you skipped comes back as it was
    const cur = current(), t = S.trip;
    if (t.stops.includes(name)) return Promise.resolve(false);
    if (t.stops.length >= 5) { say("Five stops is the most this map can plan.  Skip one first."); return Promise.resolve(false); }
    if (t.leave + sumNights() + nights > LAST) { say("That would run past the end of May.  Leave earlier, or drop a night first."); return Promise.resolve(false); }
    return change(s => {
      if (!E.UK[name]) s.trip.places[name] = { lat: at[0], lng: at[1] };
      s.trip.stops.push(name); s.trip.nights[name] = nights;
      if (gap !== undefined && gap !== null && cur) { const o = cur.order.slice(); o.splice(gap, 0, name); s.trip.order = o; } else s.trip.order = null;
    }, { did: `Added ${label(name)}.` });
  }
  function removeStop(p) { return change(s => { const t = s.trip; t.stops = t.stops.filter(x => x !== p); if (t.order) t.order = t.order.filter(x => x !== p); delete t.places[p]; s.locks = s.locks.filter(l => l.a !== p && l.b !== p); }, { did: `Skipped ${label(p)}.${S.locks.some(l => l.a === p || l.b === p) ? "  That also unlocked its journey." : ""}` }); }
  function offerCatch(x, low) {
    if (!low || current()?.id !== x.id || !byId(low.id) || $("said").querySelector("button:not(.shut)")) return;
    say(`${lastSaid}  The same order costs ${gbp(low.total)} with a catch: ${low.warn[0]}${/[.!?]$/.test(low.warn[0]) ? "" : "."}`, "Show me", () => takeMine(byId(low.id), "Here it is.", { order: true }));
  }
  const takeMine = (r, did, opt) => change(s => { s.mine = r.id; s.sel = "mine"; }, Object.assign({ did }, opt));

  document.addEventListener("click", async e => {
    const b = e.target.closest("button"); const d = b && b.dataset;
    if (!b) { if (!$("pop").hidden && !small.matches && !$("pop").contains(e.target) && !$("said").contains(e.target)) closePop(); return; }
    if (d.card) {
      closePop(); const was = clone(S), r = current(); $("said").hidden = true; choose(d.card);
      if (current() !== r) { undo.push(was); $("undo").disabled = false; }
      return;
    }
    if (d.info) return openPop("costs", d.info, b);
    if (d.no) { openPop("why", d.no, b); whyFor = d.no; return; }
    if (d.why) return reject(d.why);
    if (d.drop) return dropLimit(d.drop, d.v);
    if (d.pop) { b.setAttribute("aria-expanded", "true"); return openPop(d.pop, d.pop === "leg" ? +d.i : d.p, b); }
    if (d.lock) { const l = JSON.parse(d.lock); if (S.locks.some(x => same(x, l))) await unlock(l); else await lock(l); again(); return $("lockit")?.focus({ preventScroll: true }); }
    if (d.unlock) { closePop(); return unlock(JSON.parse(d.unlock)); }
    if (d.pop2) return openPop("add", d.gap === undefined ? null : +d.gap);
    if (d.end) { const from = S.trip.leave, to = homeDay(), by = +d.by; await change(d.end === "leave" ? setDates(from + by, to) : setDates(from, to + by), { fit: false }); return again(); }
    if (d.weeks) { const n = d.weeks * 7, from = Math.min(S.trip.leave, LAST - n), old = current(), early = from !== S.trip.leave, sel = S.sel; if (!await change(setDates(from, from + n), { fit: false })) return again(); const [more, ...tap] = cheaper(sel); say(`${weeks(n)}: ${shared()}.  ${early ? `To fit before the end of May, you now leave on ${short(from)}.  ` : ""}${gbp(old.total)} → ${gbp(current().total)}${moves(old, current(), { nights: true }).map(x => ", " + x).join("")}.${more}`, ...tap); return again(); }
    if (d.n) { await nudge(d.p, +d.n); return again(); }
    if (d.fixed) return setFixed(d.fixed === "1");
    if (d.give) return setFixed(true, d.p, d.give);
    if (d.door) { await change(s => { s.trip.door = Object.assign({}, s.trip.door, { [d.p]: d.door }); }, { did: `${label(d.p)}: ${DOOR[d.door].toLowerCase()} to the door.`, fit: false }); return again(); }
    if (d.mile) { const n = E.doorOf(S.trip, d.p, current().bed[d.p]).miles + +d.mile; await change(s => { s.trip.miles = Object.assign({}, s.trip.miles, { [d.p]: n }); }, { did: `${label(d.p)}: ${many(n, "mile")} from the station.`, fit: false }); return again(); }
    if (d.order) { const r = current(), i = r.order.indexOf(d.p), o = r.order.slice(), j = i + +d.order; [o[i], o[j]] = [o[j], o[i]]; if (S.trip.order) { const x = reach(r, o), low = cheapCatch; closePop(); if (x) { await change(s => { s.trip.order = o; s.mine = x.id; s.sel = "mine"; }, { did: "New order: " + o.map(label).join(", ") + ".", order: true }); offerCatch(x, low); } return; } const x = reach(r, o), low = cheapCatch; closePop(); if (x) { await takeMine(x, "New order: " + o.map(label).join(", ") + ".", { order: true }); offerCatch(x, low); } return; }
    if (d.swap) { const r = current(), i = +d.i, x = d.to && byId(d.to) || find(y => y.f.code === r.f.code && y.order.join() === r.order.join() && E.mixAt(y, i) === d.way); if (x && x !== r) { const a = label(r.pts[i]), b = label(r.pts[i + 1]); await takeMine(x, `${gapName(gaps(x)[i])} from ${a} to ${b}.`, { journey: `${a.replace(" Airport", "")} to ${b.replace(" Airport", "")}` }); } return again(); }
    if (d.fly) { const x = byId(d.fly); if (x && x !== current()) await takeMine(x, `${x.f.code === current().f.code ? "Here it is." : `Flight changed to ${flightName(x.f)}.`}${x.f.bag || !S.rules.cases ? "" : "  Cases cost extra on this one, and the price isn't known."}`, { fly: true }); return closePop(); }
    if (d.remove) { closePop(); return removeStop(d.remove); }
    if (d.add) { const gap = popFor && popFor.arg; closePop(); return addStop(d.add, MORE[d.add], 0, gap); }
    if (d.open) return openSide(d.open);
    if (d.unmix) { const was = profile.mixes.slice(), m = was[+d.unmix], put = list => { profile.mixes = list; post("/api/save/profile", profile).catch(() => say("I couldn't save that.")); drawMatters(); }; put(was.filter(x => x !== m)); return say(`Removed “${m.name}”.`, "Put it back", () => put(was)); }
    if (d.mix) { const m = profile.mixes[+d.mix]; return m && change(s => { s.weights = clone(m.weights); }, { did: m.name + "." }).then(drawMatters); }
    if (d.act) return acts[d.act] && acts[d.act](b);
  });
  $("pop").addEventListener("change", async e => { if (e.target.id === "free-bed") { const p = e.target.dataset.p, on = e.target.checked; await change(s => { if (on) s.trip.free[p] = START.trip.free[p] || true; else delete s.trip.free[p]; }, { did: on ? "Free bed in " + label(p) + "." : "Hotel in " + label(p) + "." }); again(); } });
  $("pop").addEventListener("submit", e => {
    e.preventDefault(); const v = $("add-place").value.trim(), gap = popFor && popFor.arg; if (!v) return;
    const known = Object.keys(MORE).find(k => k.toLowerCase() === v.toLowerCase()) || Object.keys(MORE).find(k => k.toLowerCase().includes(v.toLowerCase()) && v.length > 3);
    closePop(); if (known) addStop(known, MORE[known], 2, gap); else { openSide("ask"); send(`Add a stop in ${v} for 2 nights.`); }
  });
  $("shade").onclick = () => { closePop(); closeSide(); };
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closePop(); closeSide(); } });

  /* ---------- turning a route down, and learning from it ---------- */
  const LEARN = { maxcost: "for the price", maxhours: "for taking too long", maxch: "for too many changes", noEarly: "for early starts", nonstop: "for stopovers", "ban:car": "for the driving", "ban:coach": "for the coach" };
  async function reject(k) {
    const r = byId(whyFor); whyFor = null; closePop(); if (!r) return draw();
    if (k === "own") { openSide("ask"); $("ask-text").value = `I don't want the ${gbp(r.total)} route because `; $("ask-text").focus(); drawCards(); return; }
    const last = { maxcost: "That's already the cheapest that fits" + (S.locks.length ? " what you've locked" : "") + ".  A free bed, fewer nights, or flights without a case in the price would bring it down.", maxhours: "Nothing that fits your wishes is quicker than that.", maxch: "Every other route has at least as many changes.", noEarly: "Every route that fits has an early start on the way home." }[k];
    const tighter = { maxcost: x => x.total < r.total - .01, maxhours: x => x.time < r.time, maxch: x => x.ch < r.ch }[k], left = tighter ? ranked.filter(tighter) : [];
    if (left.length && left.every(x => x.warn.length)) {
      const x = left.reduce((a, b) => (k === "maxcost" ? b.total < a.total : k === "maxhours" ? b.time < a.time : b.ch < a.ch) ? b : a);
      drawCards(); return say(`${{ maxcost: "That's the cheapest", maxhours: "That's the quickest", maxch: "That's the fewest changes" }[k]} without a catch.  There's one at ${gbp(x.total)}, ${hm(x.time)}, but ${x.warn[0].charAt(0).toLowerCase() + x.warn[0].slice(1)}.`, "Show me", () => takeMine(x, "Here it is."));
    }
    const ok = await change(s => {
      if (k === "just") s.rules.hidden.push(r.id);
      else if (k === "maxcost") s.rules.maxcost = Math.round(r.total) - .5;
      else if (k === "maxhours") s.rules.maxhours = Math.floor((r.time - 1) / .6) / 100;
      else if (k === "maxch") s.rules.maxch = r.ch - 1;
      else if (k.startsWith("ban:")) { if (!s.rules.ban.includes(k.slice(4))) s.rules.ban.push(k.slice(4)); }
      else s.rules[k] = true;
      if (k !== "just") s.log.push(k);
    }, { none: last, did: { just: "Hidden.", maxcost: `Hiding routes from ${gbp(r.total)} up.`, maxhours: `Hiding routes that take ${hm(r.time)} or longer.`, maxch: `Hiding routes with ${many(r.ch, "change")} or more.` }[k] || "Got it.", same: "Your trip stays as it is." });
    if (!ok) return drawCards();
    const n = S.log.filter(x => x === k).length;
    if (LEARN[k] && n >= 2 && !noticed && !(k in (profile.learned || {}))) { noticed = true; say(`${lastSaid}  I've noticed you've turned down ${n} routes ${LEARN[k]}.  ${ASK[k]}`, "Yes, remember", () => learn(k), true); }
  }
  const ASK = { maxcost: "Make cost count for more, now and on future trips?", maxhours: "Make travel time count for more, now and on future trips?", maxch: "Keep this limit on changes for future trips?", noEarly: "Avoid starts before 08:00 on future trips?", nonstop: "Look for nonstop flights only on future trips?", "ban:car": "Leave hire cars out of future trips?", "ban:coach": "Leave coaches out of future trips?" };
  /* Saves only the one thing it asked about. */
  async function learn(k) {
    const old = clone(profile), depth = undo.length;
    const w = { maxcost: "cost", maxhours: "time" }[k], p = profile, was = current(); p.learned = Object.assign({}, p.learned, { [k]: true }); p.rules = p.rules || {};
    if (w) { p.weights = Object.assign({}, START.weights, p.weights); p.weights[w] = Math.min(100, p.weights[w] + 20); await change(s => { s.weights[w] = Math.min(100, s.weights[w] + 20); }, { silent: true }); }
    else if (k.startsWith("ban:")) p.rules.ban = [...new Set([...(p.rules.ban || []), k.slice(4)])]; else p.rules[k] = S.rules[k];
    if (undo.length === depth) { undo.push(clone(S)); $("undo").disabled = false; } forget.set(undo[undo.length - 1], old);
    post("/api/save/profile", p).then(x => { const now = current(), m = was && now && was.id !== now.id ? `  ${gbp(was.total)} → ${gbp(now.total)}, ${moves(was, now).join(", ")}.` : ""; say((x.ok ? "Remembered for next time." : "I couldn't save that.") + m); }, () => say("I couldn't save that."));
  }
  function limits() {
    const r = S.rules, out = [];
    if (r.cases) out.push({ k: "cases", text: "a case each in the fare" });
    if (r.maxcost !== null) out.push({ k: "maxcost", text: "under " + gbp(r.maxcost + .5) });
    if (r.maxhours !== null) out.push({ k: "maxhours", text: "under " + hm(r.maxhours * 60) + " travelling" });
    if (r.maxch !== null) out.push({ k: "maxch", text: r.maxch ? "at most " + many(r.maxch, "change") : "no changes" });
    if (r.nonstop) out.push({ k: "nonstop", text: "nonstop flights" });
    if (r.noEarly) out.push({ k: "noEarly", text: "no start before 08:00" });
    if (S.locks.length) out.push({ k: "locks", text: many(S.locks.length, "lock") }); r.ban.forEach(m => out.push({ k: "ban", v: m, text: "no " + { train: "trains", coach: "coaches", car: "hire car" }[m] }));
    if (r.hidden.length) out.push({ k: "hidden", text: many(r.hidden.length, "hidden route") });
    return out;
  }
  function dropLimit(k, v) { return change(s => { if (k === "locks") s.locks = []; else if (k === "ban") s.rules.ban = s.rules.ban.filter(m => m !== v); else if (k === "hidden") s.rules.hidden = []; else s.rules[k] = ["cases", "nonstop", "noEarly"].includes(k) ? false : null; }).then(drawMatters); }
  function remember() {
    const r = S.rules; profile.weights = clone(S.weights); profile.rules = { cases: r.cases, noCarInLondon: r.noCarInLondon, nonstop: r.nonstop, noEarly: r.noEarly, ban: r.ban.slice(), maxch: r.maxch };
    post("/api/save/profile", profile).then(x => say(x.ok ? "Remembered for next time." : "I couldn't save that."), () => say("I couldn't save that."));
  }

  /* ---------- what matters ---------- */
  function drawMatters() {
    const w = S.weights, r = S.rules, total = E.MEASURES.reduce((s, m) => s + w[m.id], 0) || 1, tick = (k, text, sub) => `<label class="tick"><input type="checkbox" data-rule="${k}" ${r[k] ? "checked" : ""}><span>${text}${sub ? `<small>${sub}</small>` : ""}</span></label>`;
    const lim = limits().filter(l => ["maxcost", "maxhours", "maxch", "hidden"].includes(l.k));
    $("matters").innerHTML = `<h2>What matters most</h2>${E.MEASURES.map(m => `<div class="sl"><label for="w-${m.id}">${m.name}</label><output id="o-${m.id}">${Math.round(w[m.id] / total * 100)}%</output><input type="range" id="w-${m.id}" data-w="${m.id}" min="0" max="100" value="${w[m.id]}"><small>${m.help}</small></div>`).join("")}
      <div class="chips">${profile.mixes.map((m, i) => `<span class="mix"><button type="button" data-mix="${i}">${esc(m.name)}</button><button type="button" data-unmix="${i}" aria-label="Remove ${esc(m.name)}">×</button></span>`).join("")}</div>
      <form id="mix-form" class="row" style="flex-wrap:nowrap"><label class="hide" for="mix-name">Name for this mix</label><input type="text" id="mix-name" maxlength="24" placeholder="Name this mix"><button type="submit">Save mix</button></form>
      <h2>Wishes for this trip</h2>${tick("cases", "A checked case each in the fare", "Marcus: a must")}${tick("noCarInLondon", "No car in London", "Marcus: a must")}${tick("nonstop", "Nonstop flights only")}${tick("noEarly", "No start before 08:00 on the way home")}
      <h2>Ways to travel</h2>${["train", "coach", "car"].map(m => `<label class="tick"><input type="checkbox" data-mode="${m}" ${r.ban.includes(m) ? "" : "checked"}><span>${{ train: "Trains", coach: "Coaches", car: "Hire car" }[m]}${m === "train" && r.ban.includes(m) ? "<small>Airport trains into London stay in</small>" : ""}</span></label>`).join("")}
      ${lim.length ? `<h2>Limits from your choices</h2><div class="chips">${lim.map(l => `<span class="chip">${esc(l.text)}<button type="button" data-drop="${l.k}" aria-label="Drop ${esc(l.text)}">×</button></span>`).join("")}</div>` : ""}
      ${data.wishes.map(p => `<details><summary>${esc(p.who)}'s wish list</summary><ul>${p.list.map(x => `<li>${esc(x.text)} <small>(${esc(x.label.replace("label to confirm", "how strongly is still to check"))})</small></li>`).join("")}</ul></details>`).join("")}
      <div class="row"><button type="button" class="go" data-act="remember">Remember these for next time</button><button type="button" data-act="fresh">Start this trip again</button></div>
      <p class="note">Your trip is saved as you go.  Wishes only carry over to other trips when you tap Remember.</p>`;
  }
  let wBefore = null, wWas = null;
  $("matters").addEventListener("input", e => {
    const k = e.target.dataset.w; if (!k) return; if (!wBefore) { wBefore = clone(S); wWas = current(); }
    const v = +e.target.value; if (E.MEASURES.every(m => (m.id === k ? v : S.weights[m.id]) === 0)) { e.target.value = S.weights[k]; return; }
    S.weights[k] = v; if (S.sel !== "best") { S.sel = "best"; allView = false; $("show-all").setAttribute("aria-pressed", "false"); } settle(); drawDates(); drawLocks(); drawCards(); drawTrip(); drawMap();
    const t = E.MEASURES.reduce((s, m) => s + S.weights[m.id], 0); E.MEASURES.forEach(m => { $("o-" + m.id).textContent = Math.round(S.weights[m.id] / t * 100) + "%"; });
  });
  $("matters").addEventListener("change", async e => {
    const d = e.target.dataset;
    if (d.w) { if (wBefore) { undo.push(wBefore); wBefore = null; $("undo").disabled = false; const now = current(); if (now && wWas && now.id !== wWas.id) say(`Best fit for that mix: ${gbp(wWas.total)} → ${gbp(now.total)} (${plusMinus(Math.round(now.total) - Math.round(wWas.total), gbp)})${moves(wWas, now).map(x => ", " + x).join("")}.`); } save(); return; }
    if (d.rule) await change(s => { s.rules[d.rule] = e.target.checked; }, { none: "Nothing fits with that, so I've left it as it was." });
    if (d.mode) await change(s => { s.rules.ban = s.rules.ban.filter(m => m !== d.mode); if (!e.target.checked) s.rules.ban.push(d.mode); }, { none: `There's no way round without ${{ train: "trains", coach: "coaches", car: "a hire car" }[d.mode]}, given your other wishes.` });
    const id = d.rule ? `[data-rule=${d.rule}]` : `[data-mode=${d.mode}]`; if (d.rule || d.mode) { drawMatters(); $("matters").querySelector(id)?.focus({ preventScroll: true }); }
  });
  $("matters").addEventListener("submit", e => { e.preventDefault(); const n = $("mix-name").value.trim(); if (!n) return $("mix-name").focus(); profile.mixes = profile.mixes.filter(m => m.name !== n).concat({ name: n, weights: clone(S.weights) }); post("/api/save/profile", profile).then(() => say(`Saved “${n}”.`), () => say("I couldn't save that.")); drawMatters(); });
  const acts = {
    "close-pop": closePop, "free-order": async () => { await change(s => { s.trip.order = null; }, { did: "Trying every order." }); again(); }, "see-map": () => closeSide(), remember, "unlock-all": () => unlock(),
    "drop-mine": () => change(s => { s.mine = null; s.sel = "cheapest"; }),
    "show-caseless": () => { caseless = true; again(); },
    "reset-rules": () => change(s => { Object.assign(s.rules, { cases: false, nonstop: false, noEarly: false, maxch: null, maxcost: null, maxhours: null, ban: [], hidden: [] }); s.locks = []; }),
    fresh: () => change(s => { const f = clone(START); f.rules = Object.assign(f.rules, profile.rules); f.weights = Object.assign(f.weights, profile.weights || {}); Object.keys(s).forEach(k => delete s[k]); Object.assign(s, f); }, { did: "Back to the start.", reset: true }).then(drawMatters)
  };

  /* ---------- the side panel ---------- */
  function tab(id) { for (const t of ["ask", "matters"]) { $(t).hidden = t !== id; $("tab-" + t).setAttribute("aria-selected", t === id); } if (id === "matters") drawMatters(); }
  function openSide(id) { closePop(); tab(id); if (small.matches) { $("side").classList.add("open"); $("shade").hidden = false; } }
  function closeSide() { $("side").classList.remove("open"); if ($("pop").hidden) $("shade").hidden = true; }
  $("tab-ask").onclick = () => tab("ask"); $("tab-matters").onclick = () => tab("matters"); $("side-close").onclick = closeSide;

  /* ---------- talking to the agent ---------- */
  function bubble(text, cls) { const m = document.createElement("div"); m.className = "msg " + (cls || ""); m.textContent = text; $("talk").append(m); $("talk").scrollTop = 1e9; return m; }
  function hello() {
    bubble("I've put your trip on the map, cheapest first.  Tap a + to change something, or tell me what you'd like.");
    const box = document.createElement("div"); box.className = "chips"; box.id = "ideas";
    ["Make it cheaper", "3 nights in Shropshire, no trains", "Fit in an Arsenal game"].forEach(t => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => send(t); box.append(b); }); $("talk").append(box);
  }
  function snapshot() {
    const tell = c => ({ card: c.labels.map(l => l.id).join("+"), total: Math.round(c.r.total), estimated: !!c.r.est, hours: hm(c.r.time), changes: c.r.ch, order: c.r.order.map(p => p + " " + c.r.n[p]), flights: c.r.f.air + " " + c.r.f.a + "/" + c.r.f.b, legs: c.r.legs.map(l => `${l.a}-${l.b} ${l.how} £${Math.round(l.cost)} ${hm(l.min)}`), carHire: c.r.hired ? `£${Math.round(c.r.hired.cost)} for ${c.r.hired.days} days, on top of fuel` : "none", toTheDoor: c.r.doors.map(d => `${d.p} ${d.end} ${d.way} £${Math.round(d.cost)}`), beds: Object.entries(c.r.bed).map(([p, b]) => `${p} £${Math.round(b.cost)}`), dates: Object.entries(c.r.dates).map(([p, d]) => `${p} ${short(d[0])} to ${short(d[1])}`), warnings: c.r.warn });
    const sel = current();
    return { leave: day(S.trip.leave).toISOString().slice(0, 10), home: day(S.trip.leave + sumNights()).toISOString().slice(0, 10), nights: Object.fromEntries(S.trip.stops.map(p => [p, S.trip.nights[p]])), stops: S.trip.stops, orderFixed: S.trip.order, freeBeds: S.trip.free, wishes: S.rules, locked: S.locks.map(lockText), flights: data.flights.map(f => `${f.code}: ${flightName(f)}, £${f.price} for 27 March to 10 April, ${f.bag ? "cases included" : "no cases"}`), weights: S.weights, showing: S.sel, shown: sel && tell({ r: sel, labels: [{ id: S.sel }] }), cards: cards.map(tell), arsenalHomeGames: data.games.map(g => long(g.day) + " v " + g.who), pricesAreRealOnlyFor: "leave 27 March, home 10 April" };
  }
  let talking = false;
  async function send(text) {
    text = text.trim(); if (!text || talking) return; talking = true; $("ask-send").disabled = true; $("ideas")?.remove();
    const history = chat.slice(); chat.push({ me: true, text }); bubble(text, "me");
    const m = bubble("Thinking…"); let raw = "", full = null, err = null;
    const spoken = t => t.split("===CHANGES===")[0].replace(/=+[A-Z]*=*$/, "").trim();
    try {
      const res = await post("/api/chat", { message: text, history, map: snapshot() }); if (!res.ok || !res.body) throw 0;
      const rd = res.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf("\n")) >= 0) { const o = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (o.text) { raw += o.text; if (spoken(raw)) m.textContent = spoken(raw); if (raw.includes("===CHANGES===")) { $("working").hidden = false; $("working-text").textContent = "Working out your new routes…"; } $("talk").scrollTop = 1e9; } if (o.done) full = o.full; if (o.error) err = o.error; }
      }
      if (!full && !err) err = "The answer stopped halfway.  Try again.";
    } catch (e) { err = "I can't reach the agent.  Is the trip map still running on the laptop?"; }
    $("working").hidden = true;
    if (err) { m.textContent = err; m.classList.add("bad"); chat.pop(); }
    else {
      const [words, json] = full.split("===CHANGES==="); m.textContent = words.trim() || "Done."; chat.push({ me: false, text: words.trim() });
      if (json) { let ops = null; try { ops = JSON.parse(json.slice(json.indexOf("["), json.lastIndexOf("]") + 1)); } catch (e) { /* told below */ } if (Array.isArray(ops)) await apply(ops); else bubble("I couldn't turn that into changes, so the map hasn't moved.  Try putting it another way.", "bad"); }
    }
    talking = false; $("ask-send").disabled = false;
  }
  $("ask-form").onsubmit = e => { e.preventDefault(); const v = $("ask-text").value; if (v.trim() && !talking) { $("ask-text").value = ""; send(v); } };
  $("ask-text").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !small.matches) { e.preventDefault(); $("ask-form").requestSubmit(); } };

  /* Check each change the agent asks for, then make it, one at a time, so you can watch. */
  async function apply(ops) {
    const box = document.createElement("div"); box.className = "did"; $("talk").append(box);
    const place = p => { const k = String(p || "").toLowerCase(); return S.trip.stops.find(s => s.toLowerCase() === k || label(s).toLowerCase() === k); };
    const num = (v, lo, hi) => typeof v === "number" && isFinite(v) && v >= lo && v <= hi, before = clone(S), depth = undo.length, was = current();
    const start = [];
    for (const o of ops.slice(0, 12)) {
      if (!o || typeof o !== "object") continue;
      let did = null, ok = false; const p = place(o.place), go = (text, fn) => { did = text; return change(fn, { silent: true }); };
      if (o.op === "nights" && p && num(o.value, 1, 60)) { const n = Math.round(o.value); ok = S.trip.leave + sumNights() - S.trip.nights[p] + n <= LAST && await go(`${label(p)}: ${many(n, "night")}`, s => { s.trip.nights[p] = n; }); did = `${label(p)}: ${many(ok && current() ? current().n[p] : n, "night")}`; }
      else if (o.op === "order" && Array.isArray(o.value)) { const l = o.value.map(place); if (l.every(Boolean) && new Set(l).size === S.trip.stops.length) ok = await go("Order: " + l.map(label).join(", "), s => { s.trip.order = l; s.mine = null; if (s.sel === "mine") s.sel = "cheapest"; }); }
      else if (o.op === "anyorder") ok = await go("Any order", s => { s.trip.order = null; });
      else if (o.op === "door" && p && current()) { const w = E.doorWays(S.trip, p, current().bed[p]).find(x => x.way === o.way), mi = num(o.miles, 1, 30) ? Math.round(o.miles) : 0; ok = !!(w || mi) && await go(`${label(p)}: ${w ? DOOR[w.way].toLowerCase() : many(mi, "mile")} to the door`, s => { if (w) s.trip.door = Object.assign({}, s.trip.door, { [p]: w.way }); if (mi) s.trip.miles = Object.assign({}, s.trip.miles, { [p]: mi }); }); }
      else if (o.op === "freebed" && p) ok = await go(o.value ? `Free bed in ${label(p)}` : `Hotel in ${label(p)}`, s => { if (o.value) s.trip.free[p] = START.trip.free[p] || true; else delete s.trip.free[p]; });
      else if (o.op === "remove" && p && S.trip.stops.length > 1) { did = "Skip " + label(p); ok = await removeStop(p); }
      else if (o.op === "add" && typeof o.place === "string" && o.place.trim()) {
        const n = o.place.trim().slice(0, 40), known = ["London", "Chester", "Telford"].find(k => k.toLowerCase() === n.toLowerCase() || label(k).toLowerCase() === n.toLowerCase()); did = "Add " + n;
        if (!["__proto__", "constructor", "prototype"].includes(n) && !E.AIRPORTS.includes(n) && (known || num(o.lat, 49.5, 61) && num(o.lng, -11, 2.5))) ok = await addStop(known || n, [o.lat, o.lng], num(o.nights, 1, 7) ? Math.round(o.nights) : 2, null);
      }
      else if (o.op === "leave" && /^2027-0[345]-\d\d$/.test(o.value)) { const d = Math.round((Date.parse(o.value + "T00:00Z") - Date.UTC(2027, 2, 1)) / 864e5); did = "Leave " + long(d); const n = Math.min(sumNights(), LAST - d); if (d >= 0 && n >= least()) ok = await go(did, setDates(d, d + n)); }
      else if (o.op === "home" && /^2027-0[345]-\d\d$/.test(o.value)) { const d = Math.round((Date.parse(o.value + "T00:00Z") - Date.UTC(2027, 2, 1)) / 864e5); did = "Home " + long(d); if (d <= LAST && d - S.trip.leave >= least()) ok = await go(did, setDates(S.trip.leave, d)); }
      else if (o.op === "length" && num(o.value, 1, LAST)) { const n = Math.round(o.value), from = Math.min(S.trip.leave, LAST - n); did = many(n, "night") + " in all"; if (n >= least()) ok = await go(did, setDates(from, from + n)); }
      else if ((o.op === "ban" || o.op === "allow") && MODE[o.mode]) ok = await go((o.op === "ban" ? "No " : "Allow ") + { train: "trains", coach: "coaches", car: "hire cars" }[o.mode], s => { s.rules.ban = s.rules.ban.filter(m => m !== o.mode); if (o.op === "ban") s.rules.ban.push(o.mode); if (o.op === "ban" && s.sel === "mine") s.sel = "cheapest"; });
      else if (["maxchanges", "maxcost", "maxhours"].includes(o.op) && (o.value === null || num(o.value, 0, 20000))) { const k = o.op === "maxchanges" ? "maxch" : o.op; ok = await go(o.value === null ? "Limit dropped" : { maxch: `At most ${many(o.value, "change")}`, maxcost: "Up to " + gbp(o.value), maxhours: `Up to ${o.value} hours` }[k], s => { s.rules[k] = o.value; }); }
      else if (["noearly", "cases", "nonstop"].includes(o.op)) { const k = o.op === "noearly" ? "noEarly" : o.op; ok = await go({ noEarly: ["Early starts are fine", "No start before 08:00"], cases: ["Fares without cases too", "Cases in the fare"], nonstop: ["Stopovers are fine", "Nonstop only"] }[k][o.value ? 1 : 0], s => { s.rules[k] = !!o.value; }); }
      else if (o.op === "weights" && o.value && typeof o.value === "object") { const w = Object.assign({}, S.weights); for (const m of E.MEASURES) if (num(o.value[m.id], 0, 100)) w[m.id] = o.value[m.id]; if (E.MEASURES.some(m => w[m.id] > 0)) ok = await go("New balance of what matters", s => { s.weights = w; s.sel = "best"; }); }
      else if (o.op === "lock") {
        const c = current(), a = o.what === "journey" && c.pts.find(x => [x, label(x)].some(y => y.toLowerCase() === String(o.from).toLowerCase())), b = o.what === "journey" && c.pts[c.pts.indexOf(a) + 1];
        const l = o.what === "flight" && data.flights.some(f => f.code === o.code) ? { what: "flight", code: o.code } : o.what === "order" ? { what: "order", value: c.order } : a && b && MODE[o.mode] ? { what: "journey", a, b, mode: o.mode } : null;
        did = l ? "Locked: " + lockText(l) : "Lock"; ok = !!l && await lock(l, true);
      }
      else if (o.op === "unlock") { did = "Unlocked " + (o.what === "all" ? "everything" : o.what); ok = await change(s => { keep(s); s.locks = o.what === "all" ? [] : s.locks.filter(l => l.what !== o.what); }, { silent: true }); }
      else if (o.op === "show") { did = null; if (o.card === "all") { allView = true; $("show-all").setAttribute("aria-pressed", "true"); draw(); } else if (cards.some(c => c.labels.some(l => l.id === o.card))) choose(o.card); continue; }
      const tag = document.createElement("span"); tag.textContent = ok ? did : (did || "One change") + ": not possible"; if (!ok) tag.className = "no"; box.append(tag); $("talk").scrollTop = 1e9; start.push(ok);
      await new Promise(r => setTimeout(r, 380));
    }
    undo.length = Math.min(depth, undo.length); if (start.some(Boolean)) undo.push(before); $("undo").disabled = !undo.length;
    const now = current(); if (now && was && start.some(Boolean)) { const d = Math.round(now.total) - Math.round(was.total), note = document.createElement("div"); note.className = "now"; note.textContent = `Now ${priceOf(now)} for two${Math.abs(d) >= 1 ? ` (${plusMinus(d, gbp)})` : ", the same price"}, ${hm(now.time)} travelling${moves(was, now, { nights: true }).map(x => ", " + x).join("")}.`; $("talk").append(note); $("talk").scrollTop = 1e9; if (!$("matters").hidden) drawMatters(); }
    if (start.some(Boolean) && small.matches) { const b = document.createElement("button"); b.type = "button"; b.className = "go"; b.dataset.act = "see-map"; b.textContent = "See it on the map"; $("talk").append(b); $("talk").scrollTop = 1e9; }
  }

  /* ---------- go ---------- */
  hello(); await work(false); lookSoon();
  const g = new URLSearchParams(location.search).has("google-test") ? "" : data.googleKey || null;
  try { map = await TripMap.start($("map"), g, () => say("Google didn't accept the key in google-key.txt.  Check it, or empty the file to use the free map.")); $("map").dataset.kind = map.kind; map.moved(tidy); drawMap(); }
  catch (e) { $("map").innerHTML = '<p style="padding:90px 20px">The map needs the internet.  Everything else still works.</p>'; }
  small.addEventListener("change", () => { closePop(); closeSide(); draw(); });
  new ResizeObserver(() => { if (map) { map.resize(); lastFit = ""; drawMap(); } }).observe($("map"));
})();
