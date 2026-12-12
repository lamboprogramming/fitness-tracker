"use client";

// GIDDIT Master UI (Dec 12, owner): the barbell app badge, the inline wordmark, the Light / Gym Dark toggle and the
// header that pairs them with the activity ring and the avatar (which opens the Profile & Account sheet).
import Link from "next/link";
import { useState } from "react";
import { update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";
import { ProfileSheet } from "./ProfileSheet";

/**
 * The GIDDIT badge: the owner's own artwork (public/giddit-logo.png, Dec 12), the G and barbell over the GIDDIT
 * wordmark on an obsidian squircle with a lime glow. At header size the in-badge wordmark is too small to read, so
 * the header still pairs it with the inline wordmark.
 */
export function BarbellBadge({ size = 36 }: { size?: number; big?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/giddit-logo.png" width={size} height={size} alt="" aria-hidden className="bb-badge" draggable={false} />;
}

/** Badge + inline wordmark (font-weight 900, letter-spacing −0.04em), top-left of Home. */
export function Logo() {
  return (
    <span role="img" aria-label="GIDDIT" className="brand">
      <BarbellBadge />
      <span className="brand-word" aria-hidden>GIDDI<span>T</span></span>
    </span>
  );
}

const Sun = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
  </svg>
);
const Moon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
  </svg>
);

export const setMode = (mode: "light" | "dark") => update((x) => { x.mode = mode; });

/** Light / Gym Dark in one tap. */
export function ModeToggle({ d, wide = false }: { d: Data; wide?: boolean }) {
  const dark = (d.mode ?? "light") === "dark";
  if (wide) {
    return (
      <div className="seg mode-seg" role="radiogroup" aria-label="Appearance">
        <button role="radio" aria-checked={!dark} className={!dark ? "on" : ""} onClick={() => setMode("light")}><Sun /> Light</button>
        <button role="radio" aria-checked={dark} className={dark ? "on" : ""} onClick={() => setMode("dark")}><Moon /> Gym Dark</button>
      </div>
    );
  }
  return (
    <button className="hdr-btn" onClick={() => setMode(dark ? "light" : "dark")} aria-label={dark ? "Switch to light mode" : "Switch to gym dark mode"}>
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}

const USUAL_WEEK: Record<string, number> = { "0-1": 2, "2-4": 3, "5+": 5 };

/** Small activity ring: this week's workouts against the usual week (taps through to Progress). */
function MiniRing({ d }: { d: Data }) {
  const today = todayKey();
  const t = new Date(`${today}T12:00:00`); t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const mon = t.toISOString().slice(0, 10);
  const done = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date >= mon && w.date <= today).length;
  const goal = USUAL_WEEK[d.profile?.workoutsAWeek ?? "2-4"] ?? 3;
  const pct = Math.min(1, done / goal), r = 13, c = 2 * Math.PI * r;
  return (
    <Link href="/progress" className="hdr-btn ring" aria-label={`${done} of ${goal} workouts this week`}>
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
        <circle cx="17" cy="17" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="4" />
        <circle cx="17" cy="17" r={r} fill="none" stroke="var(--accent-fill)" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={`${pct * c} ${c}`} transform="rotate(-90 17 17)" />
        <text x="17" y="21" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--text)" className="num">{done}</text>
      </svg>
    </Link>
  );
}

/** Home header: badge + wordmark on the left; mode toggle, activity ring and avatar (→ Profile & Account sheet). */
export function AppHeader({ d }: { d: Data }) {
  const [open, setOpen] = useState(false);
  const initial = (d.profile?.firstName[0] ?? "?").toUpperCase();
  return (
    <div className="app-hdr">
      <Logo />
      <span className="row" style={{ gap: 8 }}>
        <ModeToggle d={d} />
        <MiniRing d={d} />
        <button className="avatar-wrap" aria-label="Profile and account" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <span className="avatar">{initial}</span>
        </button>
      </span>
      {open && <ProfileSheet d={d} onClose={() => setOpen(false)} />}
    </div>
  );
}
