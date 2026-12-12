"use client";

// Train (owner, Dec 10): the middle button when no workout is running. Today's card first (Start what's planned, or
// Done ✓), a run, then one row to choose another (Dec 12: Ask Git, Browse, Build my own; programs live in Workouts). Once a workout starts, the middle button is
// all about it (with its timer) until you finish it; then it comes back here.
import { AppHeader } from "@/components/Brand";
import Link from "next/link";
import { Suspense } from "react";
import { TodayCard } from "@/components/TodayCard";
import { Sparkle, openAssistant } from "@/components/Assistant";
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
        <h1 className="title">Train</h1>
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
      {/* Simplified (owner, Dec 12): Ask Git (the floating button) builds anything; the rest are plain links. */}
      <section className="train-links">
        <button className="train-ask" onClick={() => openAssistant()}><Sparkle size={18} /><span className="grow"><b>Ask Git for a workout</b><span className="small">Tap a body part and a time, or just say it</span></span>›</button>
        <div className="row wrap" style={{ gap: 8 }}>
          <Link className="chip" href="/workout">Browse workouts</Link>
          <Link className="chip" href="/workout/new">Build my own</Link>
          <Link className="chip" href="/programs">Programs</Link>
        </div>
        {active && <Link className="link small" href="/programs">Following {active.name} ›</Link>}
      </section>
    </>
  );
}
