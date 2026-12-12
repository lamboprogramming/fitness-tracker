"use client";

// Progress, Master UI (Dec 12): the 12-week program timeline (Month 1 Foundation → Month 2 Overload → Month 3 Peak)
// and one row of unified metrics: weight trend, nutrition adherence and lift progression, all from what's logged.
import Link from "next/link";
import { addDays, fromKey, shortDate, todayKey } from "@/lib/dates";
import { totals } from "@/lib/food";
import { weighIns } from "@/lib/journal";
import { records } from "@/lib/progress";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

const PHASES = [
  { name: "Foundation", weeks: [1, 4], what: "Learn the moves, find your weights, 3 days a week." },
  { name: "Overload", weeks: [5, 8], what: "Add 5 lb or a rep each week. Push the last set." },
  { name: "Peak", weeks: [9, 12], what: "Heavier, fewer reps. Test your best lifts in week 12." },
] as const;

const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000);

/** Day 1: the date you set, else your active program's start, else your first workout in the last 12 weeks. */
export function programStart(d: Data): string {
  const today = todayKey();
  if (d.programStart) return d.programStart;
  const run = d.programs.find((p) => p.status === "active" && p.startDate);
  if (run?.startDate) return run.startDate;
  const cutoff = addDays(today, -83);
  const first = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date >= cutoff).map((w) => w.date).sort()[0];
  return first ?? today;
}

export function ProgramTimeline({ d }: { d: Data }) {
  const today = todayKey();
  const start = programStart(d);
  const week = Math.min(12, Math.max(1, Math.floor(daysBetween(start, today) / 7) + 1));
  const over = daysBetween(start, today) >= 84;
  const phase = PHASES.findIndex((p) => week >= p.weeks[0] && week <= p.weeks[1]);
  const done = new Set(Object.values(d.workouts).filter((w) => w.status === "completed").map((w) => w.date));
  const weekDone = (n: number) => { let c = 0; for (let i = 0; i < 7; i++) if (done.has(addDays(start, (n - 1) * 7 + i))) c++; return c; };
  const restart = () => update((x) => { x.programStart = today; });
  return (
    <section className="card program-card">
      <div className="between">
        <span className="sec-label">12-week program</span>
        <span className="small muted">Started {shortDate(start)}</span>
      </div>
      <b className="program-head">{over ? "12 weeks done 🎉" : <>Week {week} of 12 · <span className="accent">{PHASES[phase].name}</span></>}</b>
      <div className="program-weeks" role="img" aria-label={`Week ${week} of 12`}>
        {Array.from({ length: 12 }, (_, i) => {
          const n = i + 1, c = weekDone(n);
          return <span key={n} className={`pw ${n < week || over ? "past" : n === week ? "now" : ""} ${c >= 3 ? "full" : c > 0 ? "some" : ""}`} title={`Week ${n}: ${c} workouts`} />;
        })}
      </div>
      <div className="program-phases">
        {PHASES.map((p, i) => (
          <div key={p.name} className={`pp ${i === phase && !over ? "on" : ""}`}>
            <span className="label">Month {i + 1}</span>
            <b>{p.name}</b>
            <span className="small muted">{p.what}</span>
          </div>
        ))}
      </div>
      <div className="between">
        <span className="small muted">{weekDone(week)} of 3 workouts this week</span>
        <button className="sec-link" style={{ background: "none", border: 0, padding: 0 }} onClick={restart}>{over ? "Start a new 12 weeks" : "Restart at week 1"}</button>
      </div>
    </section>
  );
}

export function UnifiedMetrics({ d }: { d: Data }) {
  const today = todayKey();
  const start = programStart(d);
  // Weight trend: first weigh-in since day 1 vs the latest.
  const w = weighIns(d).filter((x) => x.date >= start);
  const dw = w.length > 1 ? Math.round((w[w.length - 1].y - w[0].y) * 10) / 10 : null;
  // Nutrition adherence: last 28 days with food logged, share within 10% of the calorie goal (or just logged).
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, -i));
  const logged = days.map((k) => d.journal[k]).filter((e) => e && e.meals.some((m) => m.text.trim()));
  const goal = d.foodGoal?.kcal;
  const hit = goal ? logged.filter((e) => Math.abs(totals(e!.meals).kcal - goal) <= goal * 0.1).length : logged.length;
  const pct = goal ? (logged.length ? Math.round((hit / logged.length) * 100) : null) : Math.round((logged.length / 28) * 100);
  // Lift progression: personal records since day 1.
  const prs = records(d).filter((r) => r.date >= start);
  const last = prs[prs.length - 1];
  return (
    <section className="metrics-row" aria-label="Your 12-week numbers">
      <Link href="/goals" className="card metric">
        <span className="label">Weight</span>
        <b className="num">{dw === null ? "—" : `${dw > 0 ? "+" : ""}${dw} lb`}</b>
        <span className="small muted">{w.length ? `${w[w.length - 1].y} lb now` : "Weigh in on Home"}</span>
      </Link>
      <Link href="/journal" className="card metric">
        <span className="label">Nutrition</span>
        <b className="num">{pct === null ? "—" : `${pct}%`}</b>
        <span className="small muted">{goal ? "on target, 28 days" : "days logged, 28 days"}</span>
      </Link>
      <div className="card metric">
        <span className="label">Lifts</span>
        <b className="num">{prs.length} PR{prs.length === 1 ? "" : "s"}</b>
        <span className="small muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{last ? `${last.name} ${last.text}` : "since week 1"}</span>
      </div>
    </section>
  );
}
