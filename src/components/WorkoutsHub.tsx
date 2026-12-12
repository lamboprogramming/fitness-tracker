"use client";

// Workouts tab pieces (Master UI, Dec 12): the 2-column Quick & Mind-Body grid (gradient tiles, minutes pill,
// category label, short caption), Browse by Focus (muscle silhouettes), song-list routine rows (48px thumb, two
// lines, Start pill, ⋯: Send to Friend, Co-Train, Delete) and Sent & Shared plans (Preview Guided View, Co-Train).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { category, plan, type Fit } from "@/lib/library";
import { shelfList } from "@/lib/shelves";
import { routineParts, startRoutine } from "@/lib/routines";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import { uid, update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import type { Data, Routine, SentPlan, Workout } from "@/lib/types";
import type { LibWorkout } from "@/lib/content/library";
import { cardTags } from "./Shelf";
import { guidedUrl } from "./Assistant";
import { DotsIcon } from "./Icons";

const MOTIF: Record<string, string> = {
  mobility: "M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v8M8 12h8",
  pilates: "M3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5zM5 9c3 4 11 4 14 0",
  yoga: "M12 3c2 3 2 6 0 9-2-3-2-6 0-9zM12 12v9M5 14c3 0 5 1 7 3 2-2 4-3 7-3",
  stretch: "M12 6a2 2 0 100-4 2 2 0 000 4zM4 20c2-6 5-9 8-9s6 3 8 9",
};
const motifFor = (cat: string) => MOTIF[cat] ?? (cat === "hiit" ? "M13 2L4 14h7l-1 8 9-12h-7z" : cat === "running" ? "M4 18c4 0 6-12 10-12s4 8 6 8" : "M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12");

export function QuickGrid({ d, fit }: { d: Data; fit: Fit }) {
  const [more, setMore] = useState(false);
  const seen = new Set<string>();
  const list = [...shelfList("start", d, fit), ...shelfList("quick", d, fit)].filter((w) => plan(w, fit).minutes <= 20 && !seen.has(w.key) && seen.add(w.key));
  const shown = list.slice(0, more ? 10 : 4);
  if (!list.length) return null;
  return (
    <section className="stack" aria-label="Quick and mind-body">
      <span className="sec-label muted-label">Quick &amp; Mind-Body (20 min or less)</span>
      <div className="q-grid">
        {shown.map((w) => <QuickTile key={w.key} w={w} fit={fit} />)}
      </div>
      {list.length > 4 && <button className="link small" style={{ alignSelf: "center" }} onClick={() => setMore(!more)}>{more ? "Show fewer" : `Show ${Math.min(10, list.length) - 4} more`}</button>}
    </section>
  );
}

function QuickTile({ w, fit }: { w: LibWorkout; fit: Fit }) {
  const c = category(w.cat)!;
  const tags = cardTags(w);
  return (
    <Link href={`/workout/browse/${w.key}`} className="q-tile">
      <span className="q-art" style={{ "--from": c.from, "--to": c.to } as CSSProperties}>
        <span className="q-pill num">{plan(w, fit).minutes} min</span>
        <span className="q-cat">{c.name.split(" & ")[0]}</span>
        <svg className="q-motif" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={motifFor(w.cat)} /></svg>
      </span>
      <b className="q-name">{w.name}</b>
      <span className="q-sub">{[c.name.split(" & ")[0], ...tags].slice(0, 2).join(" · ")}</span>
    </Link>
  );
}

type Focus = { key: string; name: string; href: string; hl: ("chest" | "back" | "shoulders" | "arms" | "core" | "legs" | "glutes")[] };
const FOCUS: Focus[] = [
  { key: "upper", name: "Upper", href: "/coach?parts=Chest,Back,Shoulders,Arms", hl: ["chest", "shoulders", "arms"] },
  { key: "lower", name: "Lower", href: "/coach?parts=Legs,Glutes", hl: ["legs", "glutes"] },
  { key: "chest", name: "Chest", href: "/workout/browse?part=Chest", hl: ["chest"] },
  { key: "back", name: "Back", href: "/workout/browse?part=Back", hl: ["back"] },
  { key: "shoulders", name: "Shoulders", href: "/workout/browse?part=Shoulders", hl: ["shoulders"] },
  { key: "arms", name: "Arms", href: "/workout/browse?part=Arms", hl: ["arms"] },
  { key: "core", name: "Core", href: "/workout/browse?part=Core", hl: ["core"] },
  { key: "legs", name: "Legs", href: "/workout/browse?part=Legs", hl: ["legs"] },
  { key: "glutes", name: "Glutes", href: "/workout/browse?part=Glutes", hl: ["glutes"] },
];

/** A small body: the parts a focus trains light up lime. */
export function FocusFigure({ hl }: { hl: Focus["hl"] }) {
  const on = (k: Focus["hl"][number]) => (hl.includes(k) ? "#b8f227" : "#4b5563");
  return (
    <svg width="34" height="52" viewBox="0 0 34 52" aria-hidden>
      <circle cx="17" cy="5" r="4" fill="#6b7280" />
      <rect x="7" y="10" width="20" height="5" rx="2.5" fill={on("shoulders")} />
      <rect x="9" y="14" width="16" height="8" rx="2" fill={hl.includes("back") ? "#b8f227" : on("chest")} />
      <rect x="11" y="22" width="12" height="7" rx="2" fill={on("core")} />
      <rect x="2" y="12" width="4.5" height="17" rx="2.2" fill={on("arms")} />
      <rect x="27.5" y="12" width="4.5" height="17" rx="2.2" fill={on("arms")} />
      <rect x="10" y="29" width="14" height="5" rx="2" fill={on("glutes")} />
      <rect x="10" y="33" width="5.5" height="18" rx="2.5" fill={on("legs")} />
      <rect x="18.5" y="33" width="5.5" height="18" rx="2.5" fill={on("legs")} />
    </svg>
  );
}

export function FocusRow() {
  return (
    <section className="card focus-card" id="browse" aria-label="Browse by focus">
      <div className="between"><span className="sec-label muted-label">Browse by focus</span><Link className="link small" href="/workout/browse">All categories ›</Link></div>
      <div className="focus-row">
        {FOCUS.map((f) => (
          <Link key={f.key} href={f.href} className="focus-tile">
            <span className="focus-art"><FocusFigure hl={f.hl} /></span>
            <span className="focus-name">{f.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function RowMenu({ items }: { items: { label: string; danger?: boolean; go: () => void }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="row-menu">
      <button className="song-more" aria-label="More actions" aria-expanded={open} onClick={() => setOpen(!open)}><DotsIcon size={18} /></button>
      {open && (
        <span className="row-menu-pop" role="menu">
          {items.map((it) => <button key={it.label} role="menuitem" className={it.danger ? "danger" : ""} onClick={() => { setOpen(false); it.go(); }}>{it.label}</button>)}
        </span>
      )}
    </span>
  );
}

/** A routine as a song-list row: thumb, name + parts, Start, ⋯. */
export function RoutineSongRow({ d, r, onShared }: { d: Data; r: Routine; onShared: (msg: string) => void }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const n = r.blocks.reduce((t, b) => t + b.exercises.length, 0);
  return (
    <div className="song-row list">
      <span className="song-thumb" aria-hidden>{r.name[0]?.toUpperCase()}</span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="song-title">{r.name}</b>
        <span className="small muted song-sub">{routineParts(r) || r.kind} · {n} moves</span>
      </span>
      {sure ? (
        <span className="row" style={{ gap: 6 }}>
          <button className="btn tiny" onClick={() => setSure(false)}>Keep</button>
          <button className="btn tiny danger" onClick={() => update((x) => { delete x.routines[r.id]; x.schedules = x.schedules.filter((s) => s.routineId !== r.id); x.saved = x.saved.filter((k) => k !== `r:${r.id}`); })}>Delete</button>
        </span>
      ) : (
        <>
          <button className="start-pill" onClick={() => router.push(`/workout/${startRoutine(r.id)}`)}>Start</button>
          <RowMenu items={[
            { label: "Send to Friend", go: async () => onShared(await shareLink(r.name, shareUrl(workoutPayload(r, d.profile?.firstName)))) },
            { label: "Co-Train", go: () => router.push(`/workout/${startRoutine(r.id)}?cotrain=1`) },
            { label: "Delete", danger: true, go: () => setSure(true) },
          ]} />
        </>
      )}
    </div>
  );
}

/** A plan made for someone else: preview what they see, share again, or train it together. */
export function SentPlanRow({ p, d, onShared }: { p: SentPlan; d: Data; onShared: (msg: string) => void }) {
  const router = useRouter();
  const coTrain = () => {
    if (!p.workout) return;
    const now = Date.now();
    const blocks = structuredClone(p.workout.blocks).map((b) => ({ ...b, uid: uid(), exercises: b.exercises.map((e) => ({ ...e, uid: uid(), sets: e.sets.map((s) => ({ ...s, done: false })) })) }));
    const w: Workout = { id: uid(), name: p.workout.name, kind: p.workout.name, date: todayKey(), status: "in_progress", createdAt: now, startedAt: now, runningSince: now, elapsedMs: 0, blocks, extras: [], note: "" };
    update((x) => { x.workouts[w.id] = w; });
    router.push(`/workout/${w.id}?cotrain=1`);
  };
  return (
    <div className="song-row list">
      <span className="song-thumb shared" aria-hidden>{p.name[0]?.toUpperCase()}</span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="song-title">{p.name}&apos;s {p.summary.split(" ").slice(0, 4).join(" ")}</b>
        <span className="small muted song-sub">{[p.workout ? `${p.workout.blocks.reduce((t, b) => t + b.exercises.length, 0)} moves` : "", p.meals?.length ? `${p.meals.length} meals` : ""].filter(Boolean).join(" · ") || p.summary}</span>
      </span>
      <a className="start-pill ghost" href={guidedUrl(p, d.profile?.firstName)} target="_blank" rel="noreferrer">Preview</a>
      <RowMenu items={[
        { label: "Share link again", go: async () => onShared(await shareLink(`${p.name}'s plan`, guidedUrl(p, d.profile?.firstName))) },
        ...(p.workout ? [{ label: "Co-Train", go: coTrain }] : []),
        { label: "Delete", danger: true, go: () => update((x) => { x.sentPlans = (x.sentPlans ?? []).filter((y) => y.id !== p.id); }) },
      ]} />
    </div>
  );
}
