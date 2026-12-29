/* Stands in for the trip map's small server, so the map runs from a plain web page.  Changes stay in the visitor's browser. */
(function () {
  "use strict";
  const real = window.fetch.bind(window), data = real("data.json").then(r => r.json()), reply = o => new Response(JSON.stringify(o) + "\n", { headers: { "Content-Type": "application/json" } });
  const on = d => new Date(Date.UTC(2027, 2, 1 + d)), iso = d => on(d).toISOString().slice(0, 10), words = d => on(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  /* The same three ready-made answers as guest_reply() in server.py. */
  function answer(body, d) {
    const said = String(body.message || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim(), now = body.map || {}, stops = (now.stops || []).filter(s => typeof s === "string");
    let text = "", ops = [];
    if (said === "make it cheaper") {
      const best = d.byDate.reduce((a, b) => b[1] < a[1] ? b : a)[0];
      text = words(best) + " has the cheapest London flights of the dates checked, so I'm moving the trip there."; ops = [{ op: "leave", value: iso(best) }, { op: "show", card: "cheapest" }];
    } else if (said === "3 nights in shropshire no trains") {
      text = "Three nights in Shropshire, and no trains.  Here's how that works out."; ops = [{ op: "nights", place: "Telford", value: 3 }, { op: "ban", mode: "train" }];
    } else if (said === "fit in an arsenal game") {
      const leave = Math.round((Date.parse(now.leave) - Date.UTC(2027, 2, 1)) / 864e5) || 0, games = d.games.filter(g => g.day >= 3);
      if (!stops.includes("London") || !games.length) text = "London isn't on this trip, so there's no Arsenal game to fit in.  Add London first.";
      else {
        const g = games.find(g => g.day >= leave + 3) || games[games.length - 1], n = (now.nights || {}).London;
        text = `I'm putting London first, so you're there for ${g.who} on ${words(g.day)}.`;
        ops = [{ op: "nights", place: "London", value: Math.max(4, Number.isInteger(n) ? n : 4) }, { op: "order", value: ["London", ...stops.filter(s => s !== "London")] }, { op: "leave", value: iso(g.day - 3) }];
      }
    }
    if (!text) return 'The chat is only a taster in this copy.  Type "Make it cheaper", "3 nights in Shropshire, no trains", or "Fit in an Arsenal game".  Everything else on the map works.';
    return "(Ready-made answer)  " + text + (ops.length ? "\n===CHANGES===\n" + JSON.stringify(ops) : "");
  }
  window.fetch = async (url, o) => {
    if (url === "/api/data") return reply(await data);
    if (url === "/api/chat") return reply({ done: true, full: answer(JSON.parse(o.body), await data) });
    if (String(url).startsWith("/api/")) return reply({ ok: true });
    return real(url, o);
  };
})();
