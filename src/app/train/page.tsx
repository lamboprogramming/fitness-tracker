"use client";


import { TourButton } from "@/components/Tour";

// Train (owner, Dec 10): the middle button when no workout is running. Today's card first (Start what's planned, or
// Done ✓), a run, then one row to choose another (Dec 12: Ask Gid, Browse, Build my own; programs live in Workouts). Once a workout starts, the middle button is
// all about it (with its timer) until you finish it; then it comes back here.
import { AppHeader } from "@/components/Brand";
import Link from "next/link";
import { Suspense } from "react";
import { TodayCard } from "@/components/TodayCard";
import { Screen } from "@/components/Chrome";
import { todayKey } from "@/lib/dates";
import { sortedWorkouts } from "@/lib/workouts";
import type { Data } from "@/lib/types";

export default function Train() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const active = d.programs.find((p) => p.status === "active");
  const today = todayKey();
  const all = sortedWorkouts(d);
  const anyToday = all.some((w) => w.date === today && w.status !== "incomplete");
  return (
    <>
      <AppHeader d={d} />
      <div className="stack-sm" style={{ gap: 2 }}>
        <h1 className="title">Train <TourButton page="train" /></h1>
        <span className="small muted">{anyToday ? "Today's workout is ready." : "Nothing planned today."}</span>
      </div>
      {/* Today's workout first, right here (owner, Dec 10: Train shouldn't send you back to Home to start it). */}
      <TodayCard d={d} all={all} today={today} />
      {/* Runs (owner, Dec 12): outside with GPS or on a treadmill. */}
      <Link href="/run" className="train-run">
        <span className="tr-ic" aria-hidden>🏃</span>
        <span className="grow"><b>Go for a run</b><span className="small">Outdoor with GPS, or treadmill with a stopwatch and laps</span></span>
        <span className="tr-go">Run ›</span>
      </Link>
      {/* Train's jobs (owner, Dec 12): today's workout (or a pick if nothing's planned) and a run. Gid is in the header,
          so no second Ask Gid card here. */}
      {!anyToday && <GoAgain d={d} />}
      {active && <Link className="link small" href="/progress">Following {active.name} ›</Link>}
    </>
  );
}

/** Nothing planned today (owner, Dec 12, instead of a "today's pick"): your last few workouts, one tap to go again. */
function GoAgain({ d }: { d: Data }) {
  const seen = new Set<string>();
  const last = sortedWorkouts(d).filter((w) => w.status === "completed").reverse()
    .filter((w) => { const k = (w.name || "").toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
  if (!last.length) return null;
  return (
    <section className="card" style={{ gap: 0 }} aria-label="Go again">
      <span className="sec-label" style={{ paddingBottom: 6 }}>Go again</span>
      {last.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="set-row saved-link">
          <span className="grow"><b style={{ display: "block" }}>{w.name || "Workout"}</b><span className="small muted">{[...new Set(w.blocks.map((b) => b.part))].join(" · ")} · last {new Date(`${w.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></span>
          <span aria-hidden>›</span>
        </Link>
      ))}
    </section>
  );
}
