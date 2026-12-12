"use client";

import { WorkoutsTabs } from "@/components/WorkoutsTabs";
import Link from "next/link";
import { PickField } from "@/components/FilterSheet";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Screen } from "@/components/Chrome";
import { CalendarIcon, SearchIcon } from "@/components/Icons";
import { LibRow } from "@/components/LibraryCards";
import { MoveRow } from "@/components/PartShelf";
import { RoutineRow, WorkoutRow, savedWorkoutRows } from "@/components/SavedRows";
import { QueueTray } from "@/components/QueueTray";
import { CategoryShelf, PartShelfRow, ShelfFor, dailyShuffle } from "@/components/Shelf";
import { RoutineSongRow, SentPlanRow } from "@/components/WorkoutsHub";
import { SentToYou } from "@/components/SentToYou";
import { keywordMatch } from "@/lib/queue";
import { allExercises } from "@/lib/workouts";
import { YourPlanCard, planState } from "@/components/PlanWeeks";
import { LIBRARY, category, defaultFit, libWorkout } from "@/lib/library";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences, routineParts, startRoutine } from "@/lib/routines";
import type { Data } from "@/lib/types";
import { update } from "@/lib/store";
import { getPlanFor, setPlanFor } from "@/lib/planFor";
import { STATUS_TEXT, sortedWorkouts } from "@/lib/workouts";

// Workout tab (3.4, changed Dec 10): browsing. Your plan if you have one, the shelves (Categories first), Your workouts, then
// Browse by Body part / Programs with one search. Building happens in one place (/workout/new); + here adds to it. Earlier:
// Your workouts as a 2-column tile grid (Saved / Scheduled / Completed / Made by me open their list here).
export default function WorkoutTab() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

type Tile = "saved" | "scheduled" | "completed" | "mine";
type Sort = "recent" | "part" | "used" | "az";
type Filter = "all" | "plan" | "saved" | "mine" | "sent";


function Body({ d }: { d: Data }) {
  const router = useRouter();
  const params = useSearchParams();
  const today = todayKey();
  const all = sortedWorkouts(d);
  const active = all.filter((w) => w.status === "in_progress" || w.status === "paused");
  const planned = all.filter((w) => w.status === "planned").sort((a, b) => (a.date < b.date ? -1 : 1));
  const upcoming = occurrences(d, today, addDays(today, 60));
  const completed = all.filter((w) => w.status === "completed" || w.status === "incomplete").reverse();
  const routines = Object.values(d.routines);
  const saved = d.saved.filter((k) => (k.startsWith("w:") ? d.workouts[k.slice(2)] : k.startsWith("p:") ? d.programs.find((p) => p.id === k.slice(2)) : k.startsWith("l:") ? libWorkout(k.slice(2)) : d.routines[k.slice(2)]));
  const fit = defaultFit(d);
  const myPlan = planState(d);

  const first = (params.get("tab") as Tile | null) ?? (planned.length || upcoming.length ? "scheduled" : completed.length ? "completed" : "scheduled");
  const [tile, setTile] = useState<Tile | null>(params.get("tab") ? first : null);
  const [, setShowAll] = useState(false);
  const [sort, setSort] = useState<Sort>("recent");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<"ex" | "w">("ex");
  const [filter, setFilter] = useState<Filter>(params.get("tab") === "sent" ? "sent" : params.get("tab") === "mine" ? "mine" : params.get("tab") === "saved" ? "saved" : params.get("tab") === "scheduled" ? "plan" : "all");
  const [searching, setSearching] = useState(false);
  const [shared, setShared] = useState("");
  useEffect(() => { if (params.get("by")) setTimeout(() => document.getElementById("browse")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); }, [params]);

  const sortedRoutines = [...routines].sort((a, b) =>
    sort === "az" ? a.name.localeCompare(b.name)
      : sort === "used" ? b.timesUsed - a.timesUsed
        : sort === "part" ? routineParts(a).localeCompare(routineParts(b))
          : (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);

  // Search under Browse by: exercises by keyword (with +) and ready-made workouts by name, focus or kit.
  const text = q.trim().toLowerCase();
  const exHits = text ? allExercises(d).filter((e) => keywordMatch(e, text)).slice(0, 12) : [];
  const wHits = text ? LIBRARY.filter((w) => [w.name, w.focus, w.equipment, w.format, category(w.cat)?.name ?? ""].join(" ").toLowerCase().includes(text.replace(/s$/, ""))).slice(0, 6) : [];


  const rows: React.ReactNode[] =
    tile === "saved"
      ? savedWorkoutRows(d, saved, fit, today, (id) => router.push(`/workout/${startRoutine(id)}`))
      : tile === "scheduled"
        ? [
          ...planned.map((w) => ({ date: w.date, node: <WorkoutRow key={w.id} d={d} w={w} today={today} /> })),
          ...upcoming.map((o) => ({
            date: o.date,
            node: (
              <div key={`${o.schedule.id}:${o.date}`} className="list-row">
                <span className="muted"><CalendarIcon size={18} /></span>
                <div className="grow">
                  <b>{o.routine.name}</b>
                  <div className="small muted">
                    {shortDate(o.date)}{o.date === today ? " · Today" : ""} · from My routines{o.schedule.repeat === "weekly" ? " · every week" : ""}
                  </div>
                </div>
                <button className="btn tiny primary" onClick={() => router.push(`/workout/${materialize(o)}`)}>{o.date === today ? "Start" : "Open"}</button>
              </div>
            ),
          })),
        ].sort((a, b) => (a.date < b.date ? -1 : 1)).map((x) => x.node)
        : tile === "completed"
          ? completed.map((w) => <WorkoutRow key={w.id} d={d} w={w} today={today} />)
          : tile === "mine" ? sortedRoutines.map((r) => <RoutineRow key={r.id} d={d} r={r} onStart={(id) => router.push(`/workout/${startRoutine(id)}`)} />) : [];

  const empty: Record<Tile, string> = {
    saved: "Nothing saved yet. Tap the bookmark on any workout to keep it here.",
    scheduled: "Nothing scheduled. Press + New and pick a day, or save a routine to a date.",
    completed: "No finished workouts yet. Start one, check off your sets, and press Finish.",
    mine: "No routines yet. Build a workout and press Save as routine.",
  };

  const sent = d.sentPlans ?? [];
  const filters: [Filter, string, number][] = [["all", "All", 0], ["plan", "My Plan", 0], ["mine", "Made by me", 0], ["sent", "Sent & Shared", sent.length]];
  const planRows = tile === "scheduled" ? rows : [];
  return (
    <>
      <WorkoutsTabs d={d} searching={searching} onSearch={() => { setSearching(!searching); if (searching) setQ(""); }} />

      <PlanForBanner />

      {searching && (
        <label className="search-field">
          <SearchIcon size={18} />
          <input id="browse-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search workouts, exercises, dumbbells…" aria-label="Search workouts and exercises" enterKeyHint="search" autoFocus />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}>✕</button>}
        </label>
      )}
      {text && (
        <div className="stack-sm">
          {/* Pick what you're searching for (owner, Dec 10): exercises (tap + to add) or ready-made workouts. */}
          <div className="seg search-scope" role="tablist" aria-label="Search in">
            <button role="tab" className={scope === "ex" ? "on" : ""} aria-selected={scope === "ex"} onClick={() => setScope("ex")}>Exercises <span className="num">{exHits.length}</span></button>
            <button role="tab" className={scope === "w" ? "on" : ""} aria-selected={scope === "w"} onClick={() => setScope("w")}>Workouts <span className="num">{wHits.length}</span></button>
          </div>
          {scope === "w" && wHits.map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} />)}
          {scope === "ex" && exHits.map((e) => <MoveRow key={e.id} d={d} e={e} />)}
          {(scope === "ex" ? !exHits.length : !wHits.length) && (
            <span className="small muted">No {scope === "ex" ? "exercises" : "workouts"} for “{q.trim()}”.{(scope === "ex" ? wHits.length : exHits.length) ? ` See ${scope === "ex" ? "Workouts" : "Exercises"} above.` : " Try a body part, a move, or equipment like dumbbell."}</span>
          )}
        </div>
      )}

      {!text && (
        <div className="filter-strip" role="tablist" aria-label="Show">
          {filters.map(([k, label, n]) => (
            <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? "on" : ""} onClick={() => { setFilter(k); setTile(k === "plan" ? "scheduled" : k === "saved" ? "saved" : k === "mine" ? "mine" : null); setShowAll(true); }}>
              {label}{n > 0 && <i className="num">{n}</i>}
            </button>
          ))}
        </div>
      )}
      {shared && <span className="small accent" role="status">{shared}</span>}

      {active.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="card featured">
          <span className="label accent">{STATUS_TEXT[w.status]}</span>
          <span className="between"><span className="card-title">{w.name}</span><span className="link">Continue ›</span></span>
        </Link>
      ))}

      {!text && filter === "all" && <>
        <SentToYou />
        {/* The shelves as they were (owner, Dec 12): same cards, 4 a row, then Show all. The middle rows take turns
            each day so the page doesn't look the same every visit. */}
        {/* Where are you starting? (owner, Dec 12): never worked out, or trained before. Asked once; your track's
            shelf then leads the page. Change it in Settings. */}
        {!d.track ? <StartPick /> : <ShelfFor k={d.track === "new" ? "basics" : "athlete"} d={d} fit={fit} />}
        <CategoryShelf />
        <ShelfFor k="quick" d={d} fit={fit} />
        {dailyShuffle((d.track === "athlete" ? ["start", "calm"] : d.track === "new" ? ["start", "calm", "athlete"] : ["athlete", "start", "calm"]) as ("athlete" | "start" | "calm")[], 3).map((k) => <ShelfFor key={k} k={k} d={d} fit={fit} />)}
        <ShelfFor k="again" d={d} fit={fit} sub="Done before · go again" />
        <PartShelfRow d={d} />
        <section className="stack-sm" aria-label="Your routines">
          <div className="between"><span className="sec-label muted-label">Your routines</span>{routines.length > 4 && <button className="link small" onClick={() => { setFilter("mine"); setTile("mine"); }}>See all {routines.length}</button>}</div>
          {routines.length
            ? <div className="card song-list">{sortedRoutines.slice(0, 4).map((r) => <RoutineSongRow key={r.id} d={d} r={r} onShared={setShared} />)}</div>
            : <span className="small muted">Build a workout or ask the assistant, then Save to Routines.</span>}
        </section>
      </>}

      {!text && filter === "plan" && <>
        {myPlan && <YourPlanCard d={d} />}
        <section className="card" style={{ gap: 0 }}>
          {planRows.length ? planRows : <span className="muted small">Nothing scheduled. Tap + on Home&apos;s week to plan a day.</span>}
        </section>
      </>}

      {!text && filter === "saved" && (
        <section className="card" style={{ gap: 0 }}>
          {rows.length ? rows : <span className="muted small">{empty.saved}</span>}
          <Link className="link small" style={{ paddingTop: 10 }} href="/saved">Saved exercises ›</Link>
        </section>
      )}

      {!text && filter === "mine" && (
        <section className="stack-sm">
          {routines.length > 1 && <PickField label="Sort" value={[sort]} options={[["recent", "Recent"], ["part", "Body part"], ["used", "Most used"], ["az", "A–Z"]]} onChange={(v) => v[0] && setSort(v[0] as typeof sort)} />}
          {routines.length ? <div className="card song-list">{sortedRoutines.map((r) => <RoutineSongRow key={r.id} d={d} r={r} onShared={setShared} />)}</div> : <span className="muted small">{empty.mine}</span>}
          {completed.length > 0 && <span className="between small"><span className="muted">{completed.length} workouts finished</span><Link className="link" href="/achievements">Achievements ›</Link></span>}
        </section>
      )}

      {!text && filter === "sent" && (
        <section className="stack-sm">
          {sent.length
            ? <div className="card song-list">{sent.map((p) => <SentPlanRow key={p.id} p={p} d={d} onShared={setShared} />)}</div>
            : <span className="muted small">Plans you build for friends or clients land here. Ask the assistant: “Build a 12-week plan for my client, 140 lb trying to reach 165 lb, no meat, healing hamstring.”</span>}
          <SentToYou />
        </section>
      )}

      <QueueTray d={d} />
    </>
  );
}

/** Two tracks for people new to GIDDIT (owner, Dec 12). Never worked out: stretching and form-first moves at
 *  Beginner. Trained before: real workouts at Intermediate. Either way the level can change any time. */
function StartPick() {
  const pick = (t: "new" | "athlete") => update((x) => {
    x.track = t;
    if (x.profile) x.profile.level = t === "new" ? 0 : Math.max(1, x.profile.level) as 1 | 2;
  });
  return (
    <section className="card start-pick" aria-label="Where are you starting?">
      <b>New here? Where are you starting?</b>
      <div className="start-opts">
        <button onClick={() => pick("new")}><b>I&apos;ve never really worked out</b><span className="small muted">Stretching, learning the moves, lots of easy reps. Form first, no getting hurt.</span></button>
        <button onClick={() => pick("athlete")}><b>I&apos;ve trained before</b><span className="small muted">Real workouts at your level. Athletes, this is you.</span></button>
      </div>
    </section>
  );
}

/** "Picking a workout for Sat, Dec 12" after + Add → A ready-made workout on Home (owner, Dec 10). */
function PlanForBanner() {
  const [pf, setPf] = useState<string | null>(null);
  useEffect(() => { setPf(getPlanFor()); }, []);
  if (!pf) return null;
  return (
    <div className="planfor-banner" role="status">
      <span className="grow">Pick a workout for <b>{shortDate(pf)}</b>, then tap <b>Plan for</b>.</span>
      <button className="link small" onClick={() => { setPlanFor(null); setPf(null); }}>Cancel</button>
    </div>
  );
}
