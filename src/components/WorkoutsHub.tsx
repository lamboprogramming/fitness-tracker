"use client";

// Workouts tab pieces (Master UI, Dec 12): song-list routine rows (48px thumb, two lines, Start pill, ⋯: Send to
// Friend, Co-Train, Delete) and Sent & Shared plans (Preview Guided View, Co-Train).
import { useRouter } from "next/navigation";
import { useState } from "react";
import { routineParts, startRoutine } from "@/lib/routines";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import { uid, update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import type { Data, Routine, SentPlan, Workout } from "@/lib/types";
import { guidedUrl } from "./Assistant";
import { DotsIcon } from "./Icons";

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
