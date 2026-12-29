/* Draws lines and markers.  Uses Google Maps when google-key.txt holds a key, and a free OpenStreetMap map when it doesn't.
   Both sides offer the same four things: draw, fit, resize, kind. */
const TripMap = (function () {
  "use strict";
  const BKK = [13.69, 100.75];
  const HUBS = { "Oman Air": ["Muscat", 23.59, 58.28], "China Southern": ["Guangzhou", 23.39, 113.3], Etihad: ["Abu Dhabi", 24.44, 54.65], "Gulf Air": ["Bahrain", 26.27, 50.63], KLM: ["Amsterdam", 52.31, 4.76], Emirates: ["Dubai", 25.25, 55.36], Qatar: ["Doha", 25.27, 51.61], Lufthansa: ["Germany", 50.03, 8.57], "Turkmenistan Airlines": ["Ashgabat", 37.99, 58.36], "Air Arabia": ["Sharjah", 25.33, 55.52] };
  /* Rough railway and road shapes, so lines follow the real corridors. */
  const N = {
    Watford: [51.663, -0.396], MK: [52.034, -0.774], Rugby: [52.379, -1.25], Coventry: [52.401, -1.514], Birmingham: [52.478, -1.899], Wolverhampton: [52.588, -2.119], Stafford: [52.804, -2.122], Crewe: [53.089, -2.433], Shrewsbury: [52.711, -2.75], Gobowen: [52.893, -3.037], Wrexham: [53.05, -3.003], Warrington: [53.386, -2.602], Piccadilly: [53.477, -2.231],
    Wycombe: [51.62, -0.79], Oxford: [51.74, -1.1], Banbury: [52.07, -1.31], Warwick: [52.27, -1.6], M6: [52.56, -1.93], Knutsford: [53.3, -2.42], Whitchurch: [52.969, -2.682], M25: [51.27, -0.5]
  };
  const RAIL = "London-Watford-MK-Rugby-Stafford-Crewe-Chester,Rugby-Coventry-Birmingham Airport-Birmingham-Wolverhampton-Telford-Shrewsbury-Gobowen-Wrexham-Chester,Wolverhampton-Stafford,Heathrow-London-Gatwick,Manchester Airport-Piccadilly-Warrington-Chester,Manchester Airport-Crewe-Shrewsbury";
  const ROAD = "London-Wycombe-Oxford-Banbury-Warwick-Birmingham Airport-M6-Telford-Whitchurch-Chester,M6-Stafford-Crewe-Knutsford-Manchester Airport,Knutsford-Chester,Crewe-Chester,Heathrow-Wycombe,Heathrow-M25-Gatwick,London-Heathrow,Stafford-Telford";
  function graph(text) {
    const g = {};
    text.split(",").forEach(l => l.split("-").reduce((a, b) => { (g[a] = g[a] || []).push(b); (g[b] = g[b] || []).push(a); return b; }));
    return g;
  }
  const G = { train: graph(RAIL), car: graph(ROAD) }; G.coach = G.taxi = G.car;
  const at = n => N[n] || Engine.UK[n];
  function path(how, a, b, pa, pb) {
    const g = G[how], near = p => Object.keys(g).reduce((x, y) => Engine.km(p, at(y)) < Engine.km(p, at(x)) ? y : x);
    const s = g[a] ? a : near(pa), t = g[b] ? b : near(pb), dist = { [s]: 0 }, prev = {}, todo = new Set(Object.keys(g));
    while (todo.size) {
      let u = null; for (const x of todo) if (dist[x] !== undefined && (u === null || dist[x] < dist[u])) u = x;
      if (u === null || u === t) break;
      todo.delete(u);
      for (const v of g[u]) { const d = dist[u] + Engine.km(at(u), at(v)); if (dist[v] === undefined || d < dist[v]) { dist[v] = d; prev[v] = u; } }
    }
    const mid = []; for (let x = t; x; x = prev[x]) mid.unshift(at(x));
    const pts = [pa, ...mid, pb].filter((p, i, all) => !i || Engine.km(p, all[i - 1]) > 1);
    // a place off the network goes straight there when the detour is silly
    let len = 0; for (let i = 1; i < pts.length; i++) len += Engine.km(pts[i - 1], pts[i]);
    return (!g[a] || !g[b]) && len > 1.5 * Engine.km(pa, pb) ? [pa, pb] : pts;
  }
  function arc(a, b) {                                   // the shortest way round the globe
    const r = Math.PI / 180, v = p => [Math.cos(p[0] * r) * Math.cos(p[1] * r), Math.cos(p[0] * r) * Math.sin(p[1] * r), Math.sin(p[0] * r)];
    const A = v(a), B = v(b), w = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]), out = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, x = Math.sin((1 - t) * w) / Math.sin(w), y = Math.sin(t * w) / Math.sin(w), p = A.map((q, k) => q * x + B[k] * y); out.push([Math.atan2(p[2], Math.hypot(p[0], p[1])) / r, Math.atan2(p[1], p[0]) / r]); }
    return out;
  }
  function hub(name) { return HUBS[Object.keys(HUBS).find(k => name.trim().startsWith(k))]; }
  function flight(f, way) {
    const names = f.air.split(","), h = f.stops ? hub(names[way === "in" ? 0 : names.length - 1]) : null, uk = Engine.UK[way === "in" ? f.a : f.b];
    const pts = h ? [...arc(BKK, [h[1], h[2]]), ...arc([h[1], h[2]], uk).slice(1)] : arc(BKK, uk);
    return { pts, hub: h && h[0] };
  }

  function free(el) {
    const map = L.map(el, { zoomControl: false, attributionControl: true, zoomSnap: 0.25 }).setView([52.6, -1.8], 7);
    map.attributionControl.setPrefix(false); if (matchMedia("(min-width:801px)").matches) L.control.zoom({ position: "bottomright" }).addTo(map);
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, className: "pale", referrerPolicy: "strict-origin-when-cross-origin", attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    /* OpenStreetMap turns away browsers that hide which page is asking, with a picture marked no-cache.  Those get the map through this server. */
    fetch("https://tile.openstreetmap.org/5/15/10.png", { referrerPolicy: "strict-origin-when-cross-origin" }).then(r => { if (/no-cache/.test(r.headers.get("cache-control") || "")) tiles.setUrl("/tiles/{z}/{x}/{y}.png"); }).catch(() => { });
    const layer = L.layerGroup().addTo(map);
    return {
      kind: "free",
      draw(lines, marks) {
        layer.clearLayers();
        for (const l of lines) {
          const base = { color: l.color, weight: l.weight, opacity: l.opacity, dashArray: l.dash ? l.dash.join(" ") : null, lineCap: "round", interactive: false };
          if (l.halo) L.polyline(l.pts, { color: "#fff", weight: l.weight + 5, opacity: 0.9, interactive: false }).addTo(layer);
          L.polyline(l.pts, base).addTo(layer);
          if (l.click) L.polyline(l.pts, { color: "#000", opacity: 0, weight: 22 }).on("click", l.click).addTo(layer);
        }
        for (const m of marks) L.marker(m.at, { icon: L.divIcon({ html: m.el, className: "mark", iconSize: null }), zIndexOffset: m.z || 0, keyboard: false }).addTo(layer);
      },
      fit(pts, pad) { map.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [pad.left, pad.top], paddingBottomRight: [pad.right, pad.bottom], animate: !matchMedia("(prefers-reduced-motion: reduce)").matches, maxZoom: 11 }); },
      resize() { map.invalidateSize(); },
      moved(fn) { map.on("moveend zoomend", fn); }
    };
  }

  function google(el) {
    const g = window.google.maps, ll = p => ({ lat: p[0], lng: p[1] });
    const map = new g.Map(el, { center: ll([52.6, -1.8]), zoom: 7, disableDefaultUI: true, zoomControl: matchMedia("(min-width:801px)").matches, gestureHandling: "greedy", clickableIcons: false,
      styles: [{ stylers: [{ saturation: -75 }, { lightness: 25 }] }, { featureType: "poi", stylers: [{ visibility: "off" }] }, { featureType: "transit", stylers: [{ visibility: "off" }] }, { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] }] });
    class Mark extends g.OverlayView {
      constructor(m) { super(); this.m = m; this.box = document.createElement("div"); this.box.className = "mark"; this.box.style.position = "absolute"; this.box.style.zIndex = m.z || 0; this.box.append(m.el); g.OverlayView.preventMapHitsAndGesturesFrom(this.box); }
      onAdd() { this.getPanes().floatPane.append(this.box); }
      draw() { const p = this.getProjection().fromLatLngToDivPixel(new g.LatLng(this.m.at[0], this.m.at[1])); this.box.style.left = p.x + "px"; this.box.style.top = p.y + "px"; }
      onRemove() { this.box.remove(); }
    }
    let shown = [];
    return {
      kind: "google",
      draw(lines, marks) {
        shown.forEach(s => s.setMap(null)); shown = [];
        const add = o => { const p = new g.Polyline(Object.assign({ map }, o)); shown.push(p); return p; };
        for (const l of lines) {
          const path = l.pts.map(ll);
          if (l.halo) add({ path, strokeColor: "#fff", strokeWeight: l.weight + 5, strokeOpacity: 0.9, clickable: false });
          if (l.dash) add({ path, strokeOpacity: 0, clickable: false, icons: [{ icon: { path: "M 0,0 0," + (l.dash[0] / l.weight).toFixed(2), strokeOpacity: l.opacity, strokeColor: l.color, scale: l.weight }, offset: "0", repeat: l.dash[0] + l.dash[1] + "px" }] });
          else add({ path, strokeColor: l.color, strokeWeight: l.weight, strokeOpacity: l.opacity, clickable: false });
          if (l.click) add({ path, strokeOpacity: 0, strokeWeight: 22 }).addListener("click", e => l.click({ originalEvent: e.domEvent }));
        }
        for (const m of marks) { const k = new Mark(m); k.setMap(map); shown.push(k); }
      },
      fit(pts, pad) { const b = new g.LatLngBounds(); pts.forEach(p => b.extend(ll(p))); map.fitBounds(b, pad); },
      resize() { },
      moved(fn) { map.addListener("idle", fn); }
    };
  }
  function script(src, extra) { return new Promise((ok, no) => { const s = document.createElement("script"); Object.assign(s, extra, { src, onload: ok, onerror: () => no(new Error("no map")) }); document.head.append(s); }); }
  async function start(el, key, onFail) {
    const useFree = async () => {
      const css = document.createElement("link"); Object.assign(css, { rel: "stylesheet", href: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", integrity: "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=", crossOrigin: "" }); document.head.append(css);
      await script("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", { integrity: "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=", crossOrigin: "" }); return free(el);
    };
    if (key === null) return useFree();
    try {
      window.gm_authFailure = onFail;                       // Google calls this when it turns the key down
      await new Promise((ok, no) => { window.tripMapReady = ok; script("https://maps.googleapis.com/maps/api/js?v=quarterly&loading=async&callback=tripMapReady" + (key ? "&key=" + encodeURIComponent(key) : "")).catch(no); setTimeout(() => no(new Error("slow")), 12000); });
      return google(el);
    } catch (e) { el.replaceChildren(); return useFree(); }
  }
  return { start, path, flight, BKK };
})();
