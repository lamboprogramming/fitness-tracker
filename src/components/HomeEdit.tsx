"use client";

// Customize Home (owner, Dec 12): "some people don't care about food, so they can take it off their screen". Home
// shows This week, Today's workout and Fuel & water by default (plus the meal plan when there is one); Edit Home
// switches any of them off and adds extras. Saved with your data, so it follows your account.
import Link from "next/link";
import { update } from "@/lib/store";
import { clock } from "@/lib/dates";
import { runsOf, weekMiles } from "@/lib/run";
import type { Data } from "@/lib/types";
import { XIcon } from "./Icons";

export const HOME_CARDS: { k: string; name: string; sub: string; on: boolean }[] = [
  { k: "week", name: "This week", sub: "Your 7 days and what's coming up", on: true },
  { k: "today", name: "Today's workout", sub: "Start, continue or see what you did", on: true },
  { k: "fuel", name: "Fuel & water", sub: "Calories and protein left, water", on: true },
  { k: "meals", name: "Meal plan", sub: "Today's meals, when you have a plan", on: true },
  { k: "program", name: "Program progress", sub: "Where you are in your plan", on: false },
  { k: "weight", name: "Weight goal", sub: "Your weigh-ins and goal", on: false },
  { k: "runs", name: "Runs", sub: "Miles this week and your last run", on: false },
  { k: "journal", name: "Journal", sub: "A quick \"how did today go?\"", on: false },
];

export const homeCards = (d: Data) => d.homeCards ?? HOME_CARDS.filter((c) => c.on).map((c) => c.k);

export function HomeEditSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const on = homeCards(d);
  const flip = (k: string) => update((x) => { const cur = x.homeCards ?? HOME_CARDS.filter((c) => c.on).map((c) => c.k); x.homeCards = cur.includes(k) ? cur.filter((c) => c !== k) : [...cur, k]; });
  const row = (c: (typeof HOME_CARDS)[number]) => (
    <div key={c.k} className="switch-row">
      <span><b>{c.name}</b><span className="small muted" style={{ display: "block" }}>{c.sub}</span></span>
      <button role="switch" aria-checked={on.includes(c.k)} aria-label={`Show ${c.name} on Home`} className={`switch ${on.includes(c.k) ? "on" : ""}`} onClick={() => flip(c.k)}><i /></button>
    </div>
  );
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Edit Home" onClick={(e) => e.stopPropagation()}>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>Edit Home</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        <span className="small muted">Show only what you use. Everything else is still in the app.</span>
        <span className="sec-label">On your Home</span>
        {HOME_CARDS.filter((c) => on.includes(c.k)).map(row)}
        {HOME_CARDS.some((c) => !on.includes(c.k)) && <span className="sec-label">+ Add a card</span>}
        {HOME_CARDS.filter((c) => !on.includes(c.k)).map(row)}
        <button className="btn primary block" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

/** Runs card: miles this week and the last run. */
export function RunsCard({ d }: { d: Data }) {
  const last = runsOf(d)[0];
  return (
    <Link href={last ? `/run/${last.id}` : "/run"} className="card home-mini">
      <span className="hm-ic" aria-hidden>🏃</span>
      <span className="grow"><b>{weekMiles(d).toFixed(1)} mi this week</b><span className="small muted">{last ? `Last: ${last.name} · ${last.miles.toFixed(2)} mi · ${clock(Math.round(last.ms / 1000))}` : "No runs yet. Tap to go for one."}</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}

/** Journal card: a nudge to write today's entry. */
export function JournalCard({ d, today }: { d: Data; today: string }) {
  const e = d.journal[today];
  return (
    <Link href="/journal" className="card home-mini">
      <span className="hm-ic" aria-hidden>📓</span>
      <span className="grow"><b>{e?.notes?.trim() ? "Today's journal" : "How did today go?"}</b><span className="small muted">{e?.notes?.trim() ? e.notes.trim().slice(0, 70) : "Sleep, mood, a note. Takes a minute."}</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}
