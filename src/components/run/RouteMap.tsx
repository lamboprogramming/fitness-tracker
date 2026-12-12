"use client";

// Route map for runs: street map tiles (OpenStreetMap data, CARTO tiles; free with credit) with the route drawn on
// top, coloured by pace (lime = your quicker stretches, coral = slower), a dot at the start and finish, and a
// marker at every mile, so you can see "I crossed the bridge at mile 2". No map library: the tiles are plain
// images placed with Web Mercator maths, which keeps the app light.
import { useEffect, useRef, useState } from "react";
import type { RunPoint } from "@/lib/types";
import { hav } from "@/lib/run";

const TILE = 256;
const project = (lat: number, lng: number, z: number) => {
  const n = TILE * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
};

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
const paceColor = (t: number) => (t < 0.5 ? mix("#9fd61c", "#f2a93b", t * 2) : mix("#f2a93b", "#ef5a4c", (t - 0.5) * 2));

export function RouteMap({ points, height = 260, follow = false, dark = false }: { points: RunPoint[]; height?: number; follow?: boolean; dark?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(360);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 360));
    ro.observe(el);
    setW(el.clientWidth || 360);
    return () => ro.disconnect();
  }, []);

  if (points.length === 0) {
    return (
      <div ref={box} className="route-map empty" style={{ height }}>
        <span className="small muted">Your route draws here as you move.</span>
      </div>
    );
  }

  // Fit the whole route with some padding.
  const lats = points.map((p) => p[0]), lngs = points.map((p) => p[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const pad = 36;
  let z = 17;
  for (; z > 3; z--) {
    const a = project(maxLat, minLng, z), b = project(minLat, maxLng, z);
    if (b.x - a.x <= w - pad * 2 && b.y - a.y <= height - pad * 2) break;
  }
  const c = project((minLat + maxLat) / 2, (minLng + maxLng) / 2, z);
  const ox = c.x - w / 2, oy = c.y - height / 2;
  const xy = (p: RunPoint) => { const q = project(p[0], p[1], z); return [q.x - ox, q.y - oy] as const; };

  // Tiles covering the box.
  const tiles: { key: string; src: string; left: number; top: number }[] = [];
  const n = 2 ** z;
  const style = dark ? "dark_all" : "rastertiles/voyager";
  for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + w) / TILE); tx++) {
    for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + height) / TILE); ty++) {
      if (ty < 0 || ty >= n) continue;
      const wx = ((tx % n) + n) % n;
      const sub = "abcd"[(wx + ty) % 4];
      tiles.push({ key: `${z}/${tx}/${ty}`, src: `https://${sub}.basemaps.cartocdn.com/${style}/${z}/${wx}/${ty}@2x.png`, left: tx * TILE - ox, top: ty * TILE - oy });
    }
  }

  // Segments coloured by pace, and a marker at each mile.
  const segs: { x1: number; y1: number; x2: number; y2: number; pace: number }[] = [];
  const marks: { x: number; y: number; n: number }[] = [];
  let dist = 0, nextMile = 1;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const d = hav([a[0], a[1]], [b[0], b[1]]);
    const [x1, y1] = xy(a), [x2, y2] = xy(b);
    const secs = (b[2] - a[2]) / 1000;
    segs.push({ x1, y1, x2, y2, pace: d > 0 ? secs / d : 0 });
    while (dist + d >= nextMile && d > 0) {
      const f = (nextMile - dist) / d;
      marks.push({ x: x1 + (x2 - x1) * f, y: y1 + (y2 - y1) * f, n: nextMile });
      nextMile++;
    }
    dist += d;
  }
  const paces = segs.map((s) => s.pace).filter((p) => p > 0).sort((a, b) => a - b);
  const lo = paces[Math.floor(paces.length * 0.1)] ?? 0, hi = paces[Math.floor(paces.length * 0.9)] ?? 1;
  const [sx, sy] = xy(points[0]);
  const [ex, ey] = xy(points[points.length - 1]);

  return (
    <div ref={box} className="route-map" style={{ height }}>
      {tiles.map((t) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={t.key} src={t.src} alt="" width={TILE} height={TILE} style={{ left: t.left, top: t.top }} loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
      ))}
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-label={`Route map, ${dist.toFixed(2)} miles`} role="img">
        <polyline points={segs.map((s) => `${s.x1},${s.y1}`).concat(segs.length ? [`${segs[segs.length - 1].x2},${segs[segs.length - 1].y2}`] : []).join(" ")}
          fill="none" stroke="#0b0d0b" strokeOpacity=".35" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        {segs.map((s, i) => (
          <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} strokeWidth="5.5" strokeLinecap="round"
            stroke={paceColor(hi > lo ? Math.min(1, Math.max(0, (s.pace - lo) / (hi - lo))) : 0)} />
        ))}
        {!follow && <circle cx={sx} cy={sy} r="7" fill="#9fd61c" stroke="#fff" strokeWidth="3" />}
        <circle cx={ex} cy={ey} r="7" fill={follow ? "#3b82f6" : "#ef5a4c"} stroke="#fff" strokeWidth="3" />
      </svg>
      {marks.map((m) => (
        <span key={m.n} className="mile-mark" style={{ left: m.x, top: m.y }}>{m.n} mi</span>
      ))}
      <span className="map-credit">© OpenStreetMap · © CARTO</span>
    </div>
  );
}
