"use client";

import { TourButton } from "@/components/Tour";

// Saved (owner, Dec 10): every workout and exercise you bookmarked, in one place: the bookmark in the app header (Dec 12). Saving never
// runs out: using a saved workout or adding a saved exercise to your workout keeps it here until you unsave it.
// Exercises have + like everywhere else (adds to the workout you're building), plus "Add all" to start a new one.
import { AppHeader } from "@/components/Brand";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CategoryIcon } from "@/components/CategoryIcons";
import { NoteBar, SavedItem, takeNote, type Note } from "@/components/SavedMenu";
import { MI } from "@/components/ActionMenu";
import { newPlan, planColor } from "@/lib/mine";
import { collectionRoutines, collectionsOf, looseRoutines, newCollection, tintOf } from "@/lib/collections";
import { Screen } from "@/components/Chrome";
import { MoveRow } from "@/components/PartShelf";
import { savedWorkoutKeys } from "@/components/SavedRows";
import { inQueue } from "@/lib/queue";
import { update } from "@/lib/store";
import type { Data, Exercise } from "@/lib/types";
import { findExercise } from "@/lib/workouts";

export default function SavedPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  // Saved › Workouts = what others made that you kept (owner, Dec 15); what you built lives in Made by me.
  const keys = savedWorkoutKeys(d).filter((k) => !k.startsWith("r:"));
  const exercises = d.favourites.map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e);
  const [tab, setTab] = useState<"w" | "mine" | "ex">(params.get("tab") === "mine" ? "mine" : keys.length || !exercises.length ? "w" : "ex");
  const [note, setNote] = useState<Note | null>(() => takeNote());
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t); }, [note]);
  const notQueued = exercises.filter((e) => !inQueue(d, e.id));
  const addAll = () => update((x) => { x.picks = [...x.picks, ...notQueued.map((e) => e.id).filter((id) => !x.picks.includes(id))]; });

  return (
    <>
      <AppHeader d={d} />
      <h1 className="title page-title">Saved <TourButton page="saved" /></h1>

      <div className="seg search-scope three" role="tablist" aria-label="Saved">
        <button role="tab" className={tab === "w" ? "on" : ""} aria-selected={tab === "w"} onClick={() => setTab("w")}>Workouts</button>
        <button role="tab" className={tab === "mine" ? "on" : ""} aria-selected={tab === "mine"} onClick={() => setTab("mine")}>Made by me</button>
        <button role="tab" className={tab === "ex" ? "on" : ""} aria-selected={tab === "ex"} onClick={() => setTab("ex")}>Exercises</button>
      </div>

      {tab === "w" ? (
        keys.length ? (
          <section className="stack-sm">
            {keys.map((k) => <SavedItem key={k} d={d} k={k} onNote={setNote} />)}
          </section>
        ) : (
          <div className="card" style={{ gap: 8 }}>
            <b>No saved workouts yet</b>
            <span className="small muted">Tap the bookmark on any workout to keep it here. It stays saved after you use it.</span>
            <Link className="btn small" href="/workout">Find a workout</Link>
          </div>
        )
      ) : tab === "mine" ? (
        <MadeByMe d={d} onNote={setNote} />
      ) : exercises.length ? (
        <section className="stack-sm">
          {notQueued.length > 0 && (
            <button className="btn primary block" onClick={addAll}>
              Add {notQueued.length === exercises.length ? `all ${exercises.length}` : `the other ${notQueued.length}`} to my workout
            </button>
          )}
                    {exercises.map((e) => <MoveRow key={e.id} d={d} e={e} />)}
        </section>
      ) : (
        <div className="card" style={{ gap: 8 }}>
          <b>No saved exercises yet</b>
          <span className="small muted">On any exercise, tap ⋯ then Save (or the bookmark on its page).</span>
          <Link className="btn small" href="/exercises">Browse exercises</Link>
        </div>
      )}

      {/* Everything else that's yours, in one place (restructure, Dec 12). */}
      <section className="card song-list" aria-label="Also yours" style={{ gap: 0 }}>
        <Link className="set-row saved-link" href="/workout?tab=sent"><b>Sent &amp; shared</b><span className="grow" /><span aria-hidden>›</span></Link>
        <Link className="set-row saved-link" href="/food/plan"><b>Meal plan</b><span className="grow" /><span aria-hidden>›</span></Link>
      </section>

      {note && <NoteBar note={note} onClose={() => setNote(null)} />}
    </>
  );
}

/** Made by me (owner, Dec 15): your collections as Curated-style cards, then your workouts that sit on their own. */
function MadeByMe({ d, onNote }: { d: Data; onNote: (n: Note) => void }) {
  const router = useRouter();
  const cols = collectionsOf(d);
  const loose = looseRoutines(d);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const make = () => { const id = newCollection(name); setNaming(false); setName(""); router.push(`/saved/collection?id=${id}`); };
  return (
    <section className="stack-sm">
      <div className="cur-grid">
        {cols.map((c) => {
          const n = collectionRoutines(d, c).length;
          return (
            <Link key={c.id} href={`/saved/collection?id=${c.id}`} className="cur-card col-card" style={{ "--from": tintOf(c).from, "--to": tintOf(c).to } as React.CSSProperties}>
              <span className="cur-ic" aria-hidden><CategoryIcon k="build" size={30} /></span>
              <b>{c.name}</b>
              <span className="small">{n} workout{n === 1 ? "" : "s"}</span>
            </Link>
          );
        })}
        <button className="cur-card col-new" onClick={() => setNaming(true)}>
          <span className="cur-ic" aria-hidden>+</span>
          <b>New collection</b>
        </button>
      </div>
      {naming && (
        <div className="card" style={{ gap: 8 }}>
          <b>Name your collection</b>
          <input className="input" autoFocus value={name} placeholder="e.g. Summer cut" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && make()} aria-label="Collection name" />
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small grow" onClick={() => { setNaming(false); setName(""); }}>Cancel</button>
            <button className="btn small primary grow" onClick={make}>Make it</button>
          </div>
        </div>
      )}
      {(d.myPlans ?? []).length > 0 && <div className="between" style={{ marginTop: 6 }}><h2 className="shelf-title">Plans</h2><button className="link small" onClick={() => router.push(`/programs/mine?id=${newPlan()}`)}>+ New plan</button></div>}
      {(d.myPlans ?? []).map((p) => (
        <Link key={p.id} href={`/programs/mine?id=${p.id}`} className="list-item">
          <span className="li-art lg" aria-hidden style={{ "--from": planColor(p), "--to": "#111418" } as React.CSSProperties}><span className="min-art">{MI.calendar}</span></span>
          <span className="li-txt"><b>{p.name || "My plan"}</b><span className="num"><span className="mini-tag plan">Plan</span>{p.days.filter((x) => x.length).length} days a week</span></span>
          <span aria-hidden className="muted">›</span>
        </Link>
      ))}
      {loose.length > 0 && <h2 className="shelf-title" style={{ marginTop: 6 }}>{cols.length ? "On their own" : "Your workouts"}</h2>}
      {loose.map((r) => <SavedItem key={r.id} d={d} k={`r:${r.id}`} mine onNote={onNote} />)}
      {!loose.length && !cols.length && (
        <div className="card" style={{ gap: 8 }}>
          <b>Nothing made yet</b>
          <span className="small muted">Build a workout, then tap the bookmark to name it and keep it here.</span>
          <Link className="btn small" href="/workout/categories">Build my own</Link>
        </div>
      )}
    </section>
  );
}
