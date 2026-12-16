// Thin line icons for the stone look (Luchainz's mockups, Dec 16): one stroke weight, round ends, each drawn to look
// like the thing it names (a kettlebell is a kettlebell, a mat is a rolled mat). 24×24, currentColor.
import type { ReactNode } from "react";

const P: Record<string, ReactNode> = {
  stopwatch: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5" /></>,
  venus: <><circle cx="12" cy="9" r="5.5" /><path d="M12 14.5V22M8.5 18.5h7" /></>,
  mars: <><circle cx="10" cy="14" r="6" /><path d="M14.5 9.5L20 4M15 4h5v5" /></>,
  dumbbell: <g transform="rotate(-45 12 12)"><path d="M7 12h10" /><rect x="3.5" y="8" width="3.5" height="8" rx="1.2" /><rect x="17" y="8" width="3.5" height="8" rx="1.2" /><path d="M1.8 10.5v3M22.2 10.5v3" /></g>,
  athlete: <><circle cx="15" cy="4.5" r="2" /><path d="M10 21l2.5-5.5L10 12l3.5-4 3 3.5H20M12.5 15.5l3 1.5 1 4.5M13.5 8H9l-3 3" /></>,
  bandage: <><rect x="2.8" y="8" width="18.4" height="8" rx="4" transform="rotate(-45 12 12)" /><path d="M10.5 10.5h.01M13.5 13.5h.01M13.5 10.5h.01M10.5 13.5h.01" /></>,
  yoga: <><circle cx="12" cy="4.5" r="2" /><path d="M12 7.5v6M12 9.5l-5 2.5M12 9.5l5 2.5M12 13.5l-4.5 4 3 3M12 13.5l4.5 4-3 3" /></>,
  heartPulse: <><path d="M20.4 12.6A5 5 0 0012 6.1a5 5 0 00-8.4 6.5L12 21z" /><path d="M3.5 12.5h4l1.5-3 3 6 1.5-3h7" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  star: <path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />,
  sparkle: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" /></>,
  list: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r=".6" /><circle cx="4.5" cy="12" r=".6" /><circle cx="4.5" cy="18" r=".6" /></>,
  bowl: <><path d="M3.5 11h17a8.5 8.5 0 01-17 0z" /><path d="M8 20h8" /></>,
  run: <><circle cx="14" cy="4.5" r="1.6" /><path d="M8 21l3-6 3 2 1 4M6 12l3-3 4 1 2 3 3 1M11 15l2-5" /></>,
  pencil: <><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z" /><path d="M14.5 6.5l3 3" /></>,
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" />,
  fork: <><path d="M7 3v7a2 2 0 002 2M11 3v7a2 2 0 01-2 2v9M9 3v6" /><path d="M17 21V3c-2 0-3 3-3 7 0 2 1 3 3 3" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></>,
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />,
  playCircle: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l5.5-3.5z" /></>,
  clock: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M10 2.5h4" /></>,
  bars: <path d="M6 19v-4M12 19V9M18 19V5" />,
  noGear: <path d="M9 6a3 3 0 10-3 3h12a3 3 0 10-3-3v12a3 3 0 103-3H6a3 3 0 103 3z" />,
  kettlebell: <><path d="M8.5 9.5a3.5 3.5 0 117 0" /><path d="M7 11.5a6.5 6.5 0 1010 0c-.8-1-1.8-2-5-2s-4.2 1-5 2z" fill="currentColor" /></>,
  barbell: <><path d="M3 12h18" /><rect x="5" y="7.5" width="3" height="9" rx="1" /><rect x="16" y="7.5" width="3" height="9" rx="1" /><path d="M3 10v4M21 10v4" /></>,
  bench: <><path d="M3 11.5l12 3M5 12v6M13 14v4M3.5 18h3M11.5 18h3" /><path d="M15 14.5l5.5-6" /><circle cx="18.5" cy="6.5" r="1.5" /></>,
  band: <><path d="M5 18c0-6 4-12 7-12s7 6 7 12" /><path d="M3.5 18h3M17.5 18h3" /></>,
  pullup: <><path d="M3 4h18M6 4v16M18 4v16" /><path d="M10 4v3a2 2 0 004 0V4" /></>,
  jumprope: <><path d="M6 3.5h2.5v5.5H6zM15.5 3.5H18v5.5h-2.5z" /><path d="M7.2 9v4.5a4.8 4.8 0 009.6 0V9" /></>,
  mat: <><path d="M3 16.5c0-2.5 2-4.5 4.5-4.5H20v5H7.5A2.5 2.5 0 013 16.5z" /><circle cx="7.5" cy="14.5" r="2.5" /><path d="M10 12l6-6 3 3-3 3" /></>,
  roller: <><rect x="3" y="9" width="18" height="6" rx="3" /><path d="M7 9v6M17 9v6" /></>,
  box: <><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></>,
  machine: <><path d="M5 21V3h4v18M5 8h4M9 6h8l2 4v11" /><path d="M13 14h6M13 14v7" /></>,
  ball: <><circle cx="12" cy="12" r="8.5" /><path d="M4 9.5c5 2 11 2 16 0M5 16c4-1.5 10-1.5 14 0" /></>,
  strap: <path d="M4 7c4 0 4 10 8 10s4-10 8-10M4 7v0M20 7v0" />,
  cardio: <><path d="M3 12h4l2-5 4 10 2-5h6" /></>,
  bookOpen: <><path d="M3 5.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1v13c-3-1.2-6-1-9 1-3-2-6-2.2-9-1zM12 6.5v13" /></>,
  shield: <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3" /></>,
  atom: <><circle cx="8" cy="8" r="3.5" /><circle cx="16" cy="8" r="3.5" /><circle cx="12" cy="15.5" r="3.5" /></>,
  sliders: <path d="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" />,
  dots: <><circle cx="12" cy="12" r="9" /><path d="M8 12h.01M12 12h.01M16 12h.01" strokeWidth="2.6" /></>,
  swap: <path d="M7 4L3.5 7.5 7 11M3.5 7.5H18M17 13l3.5 3.5L17 20M20.5 16.5H6" />,
  wave: <path d="M3 12h1.5M6.5 9v6M9.5 5.5v13M12.5 8v8M15.5 4.5v15M18.5 9v6M21 12h0" />,
};

export function Li({ k, size = 20, sw = 1.7 }: { k: string; size?: number; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="li">
      {P[k] ?? P.dumbbell}
    </svg>
  );
}

/** Gear id (lib/places GEAR) → the icon that looks like it. */
export const GEAR_ICON: Record<string, string> = {
  dumbbells: "dumbbell", kettlebells: "kettlebell", barbell: "barbell", bench: "bench", medball: "ball", ball: "ball",
  bands: "band", minibands: "band", jumprope: "jumprope", battleropes: "strap", dipbars: "pullup", pullupbar: "pullup",
  mat: "mat", strap: "strap", foamroller: "roller", abwheel: "roller", box: "box", cable: "machine", treadmill: "cardio",
  bike: "cardio", rower: "cardio", stairmaster: "cardio",
};
export const gearIcon = (id: string) => GEAR_ICON[id] ?? (id.startsWith("m-") ? "machine" : "dumbbell");

/** Curated category → its line icon and one-word subtitle (mockup). */
export const CURATED_LOOK: Record<string, { ic: string; sub: string; tint: string; short?: string }> = {
  quick: { ic: "stopwatch", sub: "15-20 min", tint: "quick" },
  women: { ic: "venus", sub: "Targeted programs", tint: "women" },
  men: { ic: "mars", sub: "Hypertrophy", tint: "men" },
  athlete: { ic: "athlete", sub: "Performance", tint: "athlete" },
  rehab: { ic: "bandage", sub: "Mobility", tint: "rehab" },
  stretch: { ic: "yoga", sub: "Flexibility", tint: "stretch", short: "Stretch & Yoga" },
  cardio: { ic: "heartPulse", sub: "Endurance", tint: "cardio", short: "Cardio" },
};

/** Old emoji badges → line icons (stone look, Dec 16: "monochrome icons, no emoji"). Unknown ones stay as they are. */
const EMOJI: Record<string, string> = { "★": "star", "⭐": "star", "✨": "sparkle", "📋": "list", "🥣": "bowl", "✏️": "pencil", "🕑": "clock", "🕘": "clock", "📅": "calendar", "🗓": "calendar", "💪": "dumbbell", "🏃": "run", "💧": "drop", "🍽": "fork", "🔥": "heartPulse", "🎯": "atom" };
export function Em({ e, size = 20 }: { e: string; size?: number }) {
  const k = EMOJI[e];
  return k ? <Li k={k} size={size} /> : <>{e}</>;
}
