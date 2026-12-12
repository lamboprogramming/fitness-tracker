"use client";

// Before you start (owner, Dec 12): how you feel today, in one tap. Low energy makes it easier (a set less on each
// move, about 10% lighter) with one tap back to as written. Low on water today? A nudge and +16 oz, right here.
import { update, uid } from "@/lib/store";
import { blankEntry } from "@/lib/journal";
import { todayKey } from "@/lib/dates";
import { waterOzOf } from "@/lib/gid";
import type { Block, Data, Workout } from "@/lib/types";

const FEELS = [
  { v: "low", e: "😴", t: "Low energy" },
  { v: "ok", e: "🙂", t: "Good" },
  { v: "great", e: "💪", t: "Great" },
] as const;

const lighter = (w: string) => { const n = Number(w); return w.trim() && n > 0 ? String(Math.max(0, Math.round((n * 0.9) / 5) * 5) || n) : w; };
export function easier(blocks: Block[]): Block[] {
  return blocks.map((b) => ({ ...b, exercises: b.exercises.map((e) => ({
    ...e, sets: (e.sets.length > 2 ? e.sets.slice(0, -1) : e.sets).map((s) => ({ ...s, weight: lighter(s.weight) })),
  })) }));
}

export function FeelCheck({ d, w }: { d: Data; w: Workout }) {
  const today = todayKey();
  if (w.date !== today || w.status !== "planned") return null;
  const water = waterOzOf(d, today);
  const pick = (v: "low" | "ok" | "great") => update((x) => {
    const ww = x.workouts[w.id]; if (!ww) return;
    if (ww.easedFrom && v !== "low") { ww.blocks = ww.easedFrom; delete ww.easedFrom; }
    if (v === "low" && !ww.easedFrom) { ww.easedFrom = structuredClone(ww.blocks); ww.blocks = easier(ww.blocks); }
    ww.preFeel = ww.preFeel === v ? undefined : v;
    if (!ww.preFeel && ww.easedFrom) { ww.blocks = ww.easedFrom; delete ww.easedFrom; }
  });
  const drink = () => update((x) => {
    const j = (x.journal[today] ??= blankEntry(today));
    j.waterOz = (j.waterOz ?? Math.round((j.water ?? 0) * 8)) + 16;
    const t = new Date();
    j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz: 16, time: `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}` }];
    j.updatedAt = Date.now();
  });
  return (
    <section className="card feel-check" aria-label="How do you feel today?">
      <b>How do you feel today?</b>
      <div className="feel-row">
        {FEELS.map((f) => (
          <button key={f.v} className={`feel-btn ${w.preFeel === f.v ? "on" : ""}`} aria-pressed={w.preFeel === f.v} onClick={() => pick(f.v)}>
            <span aria-hidden>{f.e}</span><small>{f.t}</small>
          </button>
        ))}
      </div>
      {w.preFeel === "low" && <span className="small">Made it easier: one set less on each move and a bit lighter. Still counts.</span>}
      {w.preFeel === "great" && <span className="small">Let&apos;s go. If a set feels easy, add 5 lb next time.</span>}
      {water < 16 && (
        <div className="row" style={{ alignItems: "center", gap: 10 }}>
          <span className="small grow">💧 {water ? `Only ${water} oz of water so far.` : "No water logged yet."} Drink some before you start.</span>
          <button className="btn tiny primary" onClick={drink}>+16 oz</button>
        </div>
      )}
    </section>
  );
}
