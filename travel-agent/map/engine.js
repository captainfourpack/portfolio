/* Works out every route, its price, and its ranking.  No drawing here.
   The route building follows make() in build-route-list.py line for line, so totals match the agent's own.
   Days are counted from 1 March 2027 = 0.  Times are minutes after midnight.  Prices are pounds for two people. */
const Engine = (function () {
  "use strict";
  const UK = {
    London: [51.5074, -0.2050], Chester: [53.1934, -2.8931], Telford: [52.6784, -2.4453],
    Heathrow: [51.4700, -0.4543], "Manchester Airport": [53.3588, -2.2727], "Birmingham Airport": [52.4524, -1.7435], Gatwick: [51.1537, -0.1821]
  };
  const AIRPORTS = ["Heathrow", "Manchester Airport", "Birmingham Airport", "Gatwick"];
  const MEASURES = [
    { id: "cost", name: "Cost", help: "The full price for two" },
    { id: "time", name: "Travel time", help: "Hours on the move, flights included" },
    { id: "ease", name: "Ease", help: "Fewer changes, early starts, and bags to haul" },
    { id: "comfort", name: "Comfort", help: "How pleasant the ride is" },
    { id: "people", name: "Time with people", help: "Waking hours at your stops" }
  ];
  /* The route cards, in order.  Add, remove, or reword them here. */
  const CARDS = [
    { id: "cheapest", name: "Cheapest", by: r => r.total },
    { id: "best", name: "Best fit", by: r => r.score },
    { id: "quickest", name: "Quickest", by: r => r.time },
    { id: "easiest", name: "Easiest", by: r => r.hassle },
    { id: "comfiest", name: "Comfiest", by: r => r.rough }
  ];
  const round = x => Math.round(x * 100) / 100;
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  let D, fitTrain, fitCar;

  function line(points) {            // least squares through [km, value]
    const n = points.length, mx = sum(points, p => p[0]) / n, my = sum(points, p => p[1]) / n;
    const b = sum(points, p => (p[0] - mx) * (p[1] - my)) / sum(points, p => (p[0] - mx) ** 2);
    return km => my + b * (km - mx);
  }
  function km(a, b) {
    const r = Math.PI / 180, dp = (b[0] - a[0]) * r, dl = (b[1] - a[1]) * r;
    const h = Math.sin(dp / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dl / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  function load(data) {
    D = data;
    const pts = (o, f) => Object.keys(o).map(k => { const [a, b] = k.split(">"); return [km(UK[a], UK[b]), f(o[k])]; });
    fitTrain = { min: line(pts(D.legs, l => l.min)), cost: line(pts(D.legs, l => l.cost)) };
    fitCar = { min: line(pts(D.car, l => l.min)), cost: line(pts(D.car, l => l.cost)) };
  }
  const where = (trip, p) => UK[p] || (trip.places[p] && [trip.places[p].lat, trip.places[p].lng]);

  /* ---------- one leg ---------- */
  function train(trip, a, b) {
    const g = D.legs[a + ">" + b], R = D.rules;
    if (!g) {
      if (!trip.places[a] && !trip.places[b]) return null;
      const d = km(where(trip, a), where(trip, b));
      return { a, b, how: "train", cost: Math.max(8, Math.round(fitTrain.cost(d))), min: Math.max(40, Math.round(fitTrain.min(d) / 5) * 5), ch: 1, adv: 0, est: true, guess: true };
    }
    const tube = (a === "London" || b === "London") && ![a, b].some(x => x === "Heathrow" || x === "Gatwick") ? R.tube : 0;
    let lost = g.kind === "Advance" ? g.cost : 0;
    const air = [a, b].find(x => x === "Heathrow" || x === "Gatwick");
    if (lost && air) lost -= D.flat[air] + R.tube;
    return { a, b, how: "train", cost: g.cost + tube, min: g.min, ch: g.ch, adv: round(Math.max(lost, 0)), est: g.est || !!tube, fare: g.kind, tube };
  }
  function drive(trip, a, b) {
    const g = D.car[a + ">" + b];
    if (g) return { a, b, how: "car", cost: g.cost, min: g.min, ch: 0, adv: 0, est: true };
    if (!trip.places[a] && !trip.places[b]) return null;
    const d = km(where(trip, a), where(trip, b));
    return { a, b, how: "car", cost: Math.max(2, Math.round(fitCar.cost(d))), min: Math.max(20, Math.round(fitCar.min(d) / 5) * 5), ch: 0, adv: 0, est: true, guess: true };
  }
  function coachFor(a, b, day, strict) {
    const all = D.coach.filter(c => c.a === a && c.b === b), exact = all.find(c => c.day === day);
    return exact ? { c: exact, est: false } : !strict && all.length ? { c: all[0], est: true } : null;
  }
  /* A hire day is 24 hours from pick-up, with 29 minutes' grace.  Bringing it back later in the day than you took it costs another day. */
  const hireDays = (pick, drop, from, to) => Math.max(1, Math.ceil(((drop - pick) * 1440 + to - from - 29) / 1440));
  function hireFor(p, q, pick, drop, strict, from, to) {
    if (!strict) return hireAny(p, q, pick, drop, hireDays(pick, drop, from, to));
    const need = Math.max(drop - pick, 1), all = D.hire.filter(h => h.a === p && h.b === q);
    const fit = all.filter(h => h.days ? h.days >= need : h.start <= pick && h.end >= drop);
    if (fit.length) { const h = fit.reduce((x, y) => y.cost < x.cost ? y : x); return { cost: h.cost, name: h.name, days: need, est: !!h.days }; }
    if (strict || !all.length) return null;
    /* other dates: the cheapest quote seen that's long enough, whole, just as on the checked dates */
    const span = h => h.days || h.end - h.start, enough = all.filter(h => span(h) >= need);
    if (enough.length) { const h = enough.reduce((x, y) => y.cost < x.cost ? y : x); return { cost: h.cost, name: h.name, days: need, est: true }; }
    const rate = Math.min(...all.map(h => h.cost / (h.days || h.end - h.start)));
    return { cost: Math.round(rate * need), name: need + " days, worked out from other dates", days: need, est: true };
  }

  /* The cheapest quote that's long enough.  "span" is how many days the quote covers, so the screen can say when it's longer than you need. */
  function hireAny(p, q, pick, drop, need) {
    const all = D.hire.filter(h => h.a === p && h.b === q); if (!all.length) return null;
    const span = h => h.days || h.end - h.start, low = l => l.reduce((x, y) => y.cost < x.cost ? y : x), out = (h, dated) => ({ cost: h.cost, name: h.name, days: need, span: span(h), dated, est: !dated || span(h) !== need });
    const fit = all.filter(h => span(h) >= need && (h.days || h.start <= pick && h.end >= drop)), enough = all.filter(h => span(h) >= need);
    if (fit.length) { const h = low(fit); return out(h, !h.days); }
    if (enough.length) return out(low(enough), false);
    const rate = Math.min(...all.map(h => h.cost / span(h)));
    return { cost: Math.round(rate * need), name: "worked out from shorter hires", days: need, span: need, est: true };
  }

  /* ---------- taxis, and the way from the station to the bed ---------- */
  const LONDON = ["London", "Heathrow", "Gatwick"], CAB = 75;            // a taxi for a whole journey is offered up to 75 minutes' drive
  const rateAt = p => (D.taxi || {})[p] || (D.taxi || {}).Elsewhere || { start: 5, mile: 2.6, est: true };
  function cab(trip, a, b) {
    const d = drive(trip, a, b); if (!d || d.min > CAB || !D.taxi) return null;
    const miles = km(where(trip, a), where(trip, b)) * 1.15 / 1.609, t = rateAt([a, b].some(x => LONDON.includes(x)) ? "London and its airports" : "Elsewhere");
    return { a, b, how: "taxi", cost: Math.round(t.start + t.mile * miles), min: d.min, ch: 0, adv: 0, est: true, miles: Math.round(miles) };
  }
  /* Every way to do the last stretch, best first.  A lift is free. */
  function doorWays(trip, p, bed) {
    const free = !!trip.free[p], far = free && (D.far || {})[p], miles = (trip.miles || {})[p] || (far ? far.miles : p === "Telford" && !free ? 1 : free ? 3 : 2), out = [];
    const rows = p === "London" ? (D.doors || []).filter(d => d.start === "Euston" && d.bed === (free && trip.free[p] !== true ? "London, Murray's" : "London, hotel")) : [];
    for (const d of rows) out.push({ way: d.way.toLowerCase(), cost: d.cost, min: d.min, est: d.est });
    if (!rows.length) {
      if (p === "Telford" && !free && bed && /Central/.test(bed.name)) out.push({ way: "walk", cost: 0, min: 0, near: true });
      else { const t = rateAt(p); out.push({ way: "taxi", cost: round(t.start + t.mile * miles), min: far ? Math.round(far.min * miles / far.miles) : Math.max(5, Math.round(miles * 3.3)), miles, est: true }); if (miles <= 2) out.push({ way: "walk", cost: 0, min: Math.round(miles * 20), miles }); }
    }
    if (free) out.push({ way: "lift", cost: 0, min: out[0].min });
    return out;
  }
  const doorOf = (trip, p, bed) => { const l = doorWays(trip, p, bed); return l.find(d => d.way === (trip.door || {})[p]) || l[0]; };

  /* ---------- beds ---------- */
  function rooms(place, first, n) {
    let best = null;
    const offer = (cost, gaps, name) => { if (!best || cost < best.cost || (cost === best.cost && gaps < best.gaps)) best = { cost, gaps, name }; };
    const known = place === "London" || place === "Telford", from = known ? place : "Telford";
    for (const [name, p] of Object.entries(D.hotels)) {
      if ((from === "Telford") !== name.startsWith("Telford")) continue;
      const v = Object.values(p), avg = sum(v, x => x) / v.length; let c = 0, gaps = 0;
      for (let i = 0; i < n; i++) { const x = known ? p[first + i] : undefined; if (x === undefined) { gaps++; c += avg; } else c += x; }
      offer(round(c), gaps, name.startsWith("Telford") ? "Premier Inn " + name : name === "London County Hall" ? "Premier Inn " + name : name);
    }
    const S = D.stays.filter(s => s.name.startsWith(from));
    if (S.length) {
      const exact = known && S.find(s => s.start === first && s.end === first + n), avg = sum(S, s => s.cost) / sum(S, s => s.end - s.start);
      let c = 0;
      if (exact) c = exact.cost;
      else for (let i = 0; i < n; i++) { const s = known && S.find(s => s.start <= first + i && first + i < s.end); c += s ? s.cost / (s.end - s.start) : avg; }
      offer(round(c), exact ? 0 : n, "Travelodge " + S[0].name);
    }
    if (!known) best = { cost: best.cost, gaps: n, name: "A hotel, priced like Telford's", guess: true };
    return best;
  }

  /* ---------- flight prices on other dates ---------- */
  /* Scales a price by how the cheapest flight moves with the leaving day.  London is column 1, Manchester 2, and Birmingham their average. */
  function scale(leave, port) {
    const S = D.byDate; if (!S || !S.length) return 1;
    const at = (d, c) => { let k = S.findIndex(s => s[0] >= d); if (k < 0) return S[S.length - 1][c]; if (!k || S[k][0] === d) return S[k][c]; const a = S[k - 1], b = S[k]; return a[c] + (b[c] - a[c]) * (d - a[0]) / (b[0] - a[0]); };
    const f = c => at(leave, c) / at(D.priced.leave, c);
    return port.startsWith("Manchester") ? f(2) : port.startsWith("Birmingham") ? (f(1) + f(2)) / 2 : f(1);
  }
  /* ---------- sample prices ---------- */
  /* Made-up search results, for trying out the interface.  look(key) says what has been "found" for these dates and stops. */
  let look = null;
  const sample = f => { look = f; };
  const wobble = text => { let h = 7; for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 9973; return .9 + h % 25 / 100; };
  /* ---------- one whole route ---------- */
  function make(trip, f, order, car, coach, opt) {
    const strict = opt && opt.strict, R = D.rules, land = trip.leave + f.late, home = opt && opt.home !== undefined ? opt.home : trip.leave + sum(order, s => trip.nights[s]);
    const n = {}; order.forEach(s => { n[s] = trip.nights[s]; });
    if (!strict && f.late) {          // landing a day later takes a night off the first stop, or the longest one
      const s = n[order[0]] > 1 ? order[0] : order.reduce((x, y) => n[y] > n[x] ? y : x);
      if (n[s] < 2) return null;
      n[s] -= 1;
    }
    const pts = [f.a, ...order, f.b], dates = {}, when = [land]; let d = land;
    for (const s of order) { dates[s] = [d, d + n[s]]; d += n[s]; when.push(d); }
    const out = [], warn = [], unknown = [], doors = [], bed = {}; let have = false, pick, drop;
    for (const s of order) if (!trip.free[s]) bed[s] = rooms(s, dates[s][0], n[s]);
    const homely = !strict && D.doors && trip.free.London && trip.free.London !== true ? D.doors.find(d => d.bed === "London, Murray's" && d.start === "Heathrow") : null; const charge = new Set(); let inLondon = false;
    for (let i = 0; i + 1 < pts.length; i++) {
      const go = (x, y) => {
        if (x === y) return true;
        let l;
        if (have) { l = drive(trip, x, y); if (x === "London" || y === "London") { charge.add(when[i]); inLondon = true; } }
        else {
          const c = coach[i] === true ? coachFor(x, y, when[i], strict) : null;
          if (coach[i] === "taxi") l = cab(trip, x, y);
          else if (c) { const tube = x === "London" && (strict || !D.doors) ? R.tube : 0; l = { a: x, b: y, how: "coach", cost: c.c.cost + tube, min: c.c.arr - c.c.dep, ch: 0, adv: 0, est: c.est || !!tube, dep: c.c.dep, arr: c.c.arr, tube }; }
          else l = train(trip, x, y);
          if (l && !strict && D.doors && l.how === "train" && l.tube) { l.cost = round(l.cost - l.tube); l.tube = 0; }        // the last stretch is counted on its own, below
          if (l && homely && l.how === "train" && [x, y].includes("Heathrow") && [x, y].includes("London")) { l.cost = homely.cost; l.min = homely.min; l.home = true; }
        }
        if (!l) return false;
        l.day = when[i]; l.gap = i; out.push(l); return true;
      };
      let here = pts[i]; const had = have;
      if (car && car.i === i) { if (!go(here, car.p)) return null; here = car.p; have = true; pick = when[i]; }
      if (car && car.j === i) { if (!go(here, car.q)) return null; here = car.q; have = false; drop = when[i]; }
      if (!go(here, pts[i + 1])) return null;
      if (!strict && D.doors) {
        const g = out.filter(l => l.gap === i), door = (p, end, l) => { if (l.how !== "taxi" && !l.home) doors.push(Object.assign({ gap: i, p, end }, doorOf(trip, p, bed[p]))); };
        if (i > 0 && !had && g.length) { door(pts[i], "from", g[0]); if (car && car.i === i && car.p === pts[i] && doors.length) doors[doors.length - 1].hire = true; }
        if (i < order.length && !have && g.length) door(pts[i + 1], "to", g[g.length - 1]);
      }
    }
    const usesCoach = out.some(l => l.how === "coach");
    if (coach.includes(true) && !usesCoach || coach.includes("taxi") && !out.some(l => l.how === "taxi")) return null;
    let hired = null;
    if (car) {
      const TEN = 600, from = car.i === 0 ? f.land + R.landing : TEN, to = car.j === pts.length - 2 && car.q === f.b ? Math.max(f.leaves - R.checkin, 0) : TEN;
      hired = hireFor(car.p, car.q, pick, drop, strict, from, to); if (!hired) return null;
      Object.assign(hired, { p: car.p, q: car.q, pick, drop, from, to, fuel: sum(out.filter(l => l.how === "car"), l => l.cost) });
      if (dates.London && pick <= dates.London[0] && drop >= dates.London[1]) { unknown.push("London parking"); inLondon = true; }
    }
    const first = out.filter(l => l.gap === 0), last = out.filter(l => l.gap === pts.length - 2), local = i => sum(doors.filter(d => d.gap === i), d => d.min);
    const arrive = f.land + R.landing + sum(first, l => l.min) + local(0), by = f.leaves - R.checkin;
    const clock = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    if (arrive >= R.late) warn.push("You'd arrive about " + clock(arrive) + " on landing day.  The last train isn't checked");
    const end = last[last.length - 1]; let start = by - sum(last, l => l.min) - local(pts.length - 2);
    if (end.how === "coach") { if (end.arr > by) return null; start = Math.min(start, end.dep - sum(last.slice(0, -1), l => l.min) - local(pts.length - 2)); }
    else if (start < R.early) warn.push("You'd leave about " + clock((start + 1440) % 1440) + " to fly home.  No train that early is checked");
    if (car && pick === land) warn.push("You'd drive straight after the flight");
    if (!f.bag) unknown.push("cases");
    const gmin = sum(out, l => l.min) + sum(doors, d => d.min), between = sum(out.concat(doors).filter(l => l.gap > 0 && l.gap < pts.length - 2), l => l.min), days = home - land;
    const fareEst = !(trip.leave === D.priced.leave && home === D.priced.home) || f.old;
    const key = strict || !look ? "" : look.key(trip), found = key && look.found[key];
    let sampled = false;
    if (found && found.other) { for (const l of out) if (l.guess) { l.cost = Math.round(l.cost * wobble(key + l.a + l.b + l.how)); sampled = true; } for (const s in bed) if (bed[s].gaps) { bed[s] = Object.assign({}, bed[s], { cost: Math.round(bed[s].cost * wobble(key + s)), sample: true }); sampled = true; } }
    let fare = strict || trip.leave === D.priced.leave ? f.price : Math.round(f.price * (scale(trip.leave, f.a) + scale(trip.leave, f.b)) / 2);
    const ground = round(sum(out, l => l.cost) + sum(doors, d => d.cost) + (hired ? hired.cost : 0) + R.charge * charge.size), beds = round(sum(Object.values(bed), b => b.cost));
    if (found && found.f.includes(f.code)) { fare = Math.round(fare * wobble(key + f.code)); sampled = true; }
    const r = {
      fare, sample: sampled, fareSample: !!(found && found.f.includes(f.code)), id: [f.code, order.join("-"), out.map(l => l.a[0] + l.b[0] + (l.how === "taxi" ? "x" : l.how[0])).join(""), hired ? hired.p + hired.q : ""].join("|"),
      f, order, pts, n, dates, legs: out, doors, cab: out.some(l => l.how === "taxi"), hired, car, bed, warn, unknown, inLondon, land, home, start, arrive, fareEst,
      charge: R.charge * charge.size, ground, beds, total: round(fare + ground + beds), time: f.fly + gmin, ch: sum(out, l => l.ch), adv: round(sum(out, l => l.adv)),
      awake: Math.max(0, 1380 - Math.max(480, arrive)) + (days - 1) * 900 + Math.max(0, Math.min(1380, start) - 480) - between
    };
    r.est = fareEst || out.some(l => l.est) || (hired && hired.est) || Object.values(bed).some(b => b.gaps);
    /* going far out of the way to fetch a car: priced, but never offered while anything sensible fits */
    r.detour = order.some((s, k) => { const legs = k + 1 < order.length ? out.filter(l => l.gap === k + 1) : []; if (legs.length < 2) return false; const t = train(trip, s, order[k + 1]), c = drive(trip, s, order[k + 1]), direct = Math.min(t ? t.min : Infinity, c ? c.min : Infinity); return sum(legs, l => l.min) > direct * 2.2 + 60; });
    r.hassle = r.ch + f.stops * 0.5 + out.length * 0.3 + warn.length * 1.5 + (hired ? 0.5 : 0) + (start < 420 && start >= R.early ? 1 : 0);
    r.rough = f.fly * (f.stops ? 1 : 0.6) + sum(out, l => l.min * ({ train: l.ch ? 1 : 0.7, coach: 1.2, car: 1, taxi: .8 })[l.how]) + warn.length * 60;
    return r;
  }

  /* ---------- every route ---------- */
  function orders(list) {
    if (list.length < 2) return [list];
    return list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map(o => [x, ...o]));
  }
  let ends;
  function cars(f, order) {
    if (!ends) ends = [...new Set(D.hire.map(h => h.a + ">" + h.b))].map(k => k.split(">"));
    const pts = [f.a, ...order, f.b], g = pts.length - 1, out = [null], air = x => AIRPORTS.includes(x);
    for (const [p, q] of ends) for (let i = 0; i < g; i++) for (let j = i + 1; j < g; j++)
      if ((i === 0 || !air(p) ? p === pts[i] : true) && (j === g - 1 && air(q) ? q === pts[g] : !air(q) ? q === pts[j] : true)) out.push({ p, i, q, j });
    return out;
  }
  function coaches(f, order, trip) {
    const pts = [f.a, ...order, f.b], can = [];
    for (let i = 0; i + 1 < pts.length; i++) if (D.coach.some(c => c.a === pts[i] && c.b === pts[i + 1])) can.push(i);
    let sets = [pts.map(() => false)];
    for (const i of can) sets = sets.concat(sets.map(s => s.map((v, k) => k === i ? true : v)));
    /* a taxi for any whole journey short enough, with or without the coaches */
    if (trip && D.taxi) for (let i = 0; i + 1 < pts.length; i++) if (cab(trip, pts[i], pts[i + 1])) sets = sets.concat(sets.filter(s => !s[i]).map(s => s.map((v, k) => k === i ? "taxi" : v)));
    return sets;
  }
  /* Gives back the routes for one flight and order at a time, so a big search can show its progress. */
  function* search(trip) {
    const os = trip.order ? [trip.order] : orders(trip.stops), all = D.flights.length * os.length; let k = 0;
    for (const f of D.flights) for (const o of os) {
      const seen = new Set(), out = [], cs = coaches(f, o, trip);
      for (const c of cars(f, o)) for (const s of cs) {
        const r = make(trip, f, o, c, s);
        if (r && !seen.has(r.id)) { seen.add(r.id); out.push(r); }
      }
      k++; yield { routes: out, done: k / all, f, order: o };
    }
  }

  /* ---------- wishes and ranking ---------- */
  /* How each journey between two stops is made: the longest part of it decides. */
  const modeAt = (r, i) => r.legs.filter(l => l.gap === i).reduce((x, y) => y.min > x.min ? y : x).how;
  const mixAt = (r, i) => { const l = r.legs.filter(l => l.gap === i), m = [...new Set(l.filter(l => l.min > 12).map(l => l.how))]; return (m.length ? m : [modeAt(r, i)]).join("+"); };
  /* Does a route keep something the traveller locked? */
  function holds(r, l) {
    if (l.what === "flight") return r.f.code === l.code;
    if (l.what === "order") { const now = r.order.filter(p => l.value.includes(p)); return now.join("|") === l.value.filter(p => now.includes(p)).join("|"); }
    return r.pts.some((p, i) => p === l.a && r.pts[i + 1] === l.b && (l.mix ? mixAt(r, i) === l.mix : modeAt(r, i) === l.mode));
  }
  const RULES = {
    noCarInLondon: r => !r.inLondon,
    cases: r => r.f.bag,
    nonstop: r => !r.f.stops,
    noEarly: r => r.start >= 480,
    maxch: (r, v) => r.ch <= v,
    maxcost: (r, v) => r.total <= v,
    maxhours: (r, v) => r.time <= v * 60,
    /* the Elizabeth line and Gatwick trains are airport links, so a ban on trains leaves them in */
    ban: (r, v) => !v.some(m => r.legs.some(l => l.how === m && l.fare !== "flat")),
    hidden: (r, v) => !v.includes(r.id),
    locks: (r, v) => v.every(l => holds(r, l))
  };
  const on = v => v !== null && v !== undefined && v !== false && !(Array.isArray(v) && !v.length);
  const broken = (r, rules) => Object.keys(RULES).filter(k => on(rules[k]) && !RULES[k](r, rules[k]));

  function rank(all, rules, weights) {
    let ok = all.filter(r => !broken(r, rules).length); const near = ok.filter(r => !r.detour); if (near.length) ok = near;
    if (!ok.length) return [];
    const parts = { cost: r => r.total, time: r => r.time, ease: r => r.hassle, comfort: r => r.rough, people: r => -r.awake };
    const total = sum(MEASURES, m => weights[m.id] || 0) || 1, range = {};
    for (const m of MEASURES) { let lo = Infinity, hi = -Infinity; for (const r of ok) { const v = parts[m.id](r); if (v < lo) lo = v; if (v > hi) hi = v; } range[m.id] = [lo, hi - lo || 1]; }
    for (const r of ok) r.score = sum(MEASURES, m => (weights[m.id] || 0) / total * (parts[m.id](r) - range[m.id][0]) / range[m.id][1]);
    return ok.sort((a, b) => a.score - b.score || a.total - b.total);
  }
  /* One card per route.  A route that wins twice carries both labels, and near-winners fill the gaps. */
  function cards(ranked, want) {
    const out = [];
    if (!ranked.length) return out;
    for (const c of CARDS) {
      let best = ranked[0]; for (const r of ranked) if (c.by(r) < c.by(best) - 1e-9) best = r;
      const have = out.find(x => x.r === best);
      if (have) have.labels.push(c); else out.push({ r: best, labels: [c] });
    }
    const worse = r => out.some(({ r: x }) => x.order.join() === r.order.join() && x.total <= r.total && x.time <= r.time && x.ch <= r.ch && x.start >= r.start && x.warn.length <= r.warn.length);
    for (const r of ranked) {
      if (out.length >= want) break;
      if (worse(r)) continue;
      if (!out.some(x => x.r === r || (x.r.f.code === r.f.code && x.r.order.join() === r.order.join()))) out.push({ r, labels: [{ id: "next" + out.length, name: "Also good" }] });
    }
    // with a lot locked, routes differ only in how you travel, so offer those too
    for (const r of ranked) { if (out.length >= want) break; if (!out.some(x => x.r === r) && !worse(r)) out.push({ r, labels: [{ id: "next" + out.length, name: "Also good" }] }); }
    return out;
  }
  /* The route closest to this one that meets a new demand, changing as little else as possible. */
  function nearest(all, base, test) {
    const modes = r => r.pts.slice(1).map((_, i) => r.legs.filter(l => l.gap === i).map(l => l.how).join());
    const b = modes(base); let best = null, bd = Infinity;
    for (const r of all) {
      if (!test(r)) continue;
      const m = modes(r), diff = (r.f.code !== base.f.code ? 10 : 0) + (r.order.join() !== base.order.join() ? 10 : 0) + m.filter((x, i) => x !== b[i]).length + Math.max(0, r.time - base.time) / 60 + Math.max(0, r.total - base.total) / 50 + r.total / 1e5;
      if (diff < bd) { bd = diff; best = r; }
    }
    return best;
  }
  return { doorWays, doorOf, load, make, search, rank, cards, nearest, broken, holds, mixAt, sample, where, km, UK, MEASURES, CARDS, AIRPORTS, orders, on };
})();
