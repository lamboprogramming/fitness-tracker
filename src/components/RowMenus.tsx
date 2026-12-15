"use client";

// One ⋯ menu everywhere (owner, Dec 15, from the music app; first built Dec 10). A move: Add · Save · Share, then
// Superset it / Build a workout, How-to steps / Watch on YouTube, Your history. A workout: Start · Save · Share, then
// Edit / Add to calendar / Extend, then Add its moves / See the moves. Earlier (Dec 10): Exercise: Add to queue · Favourite · Share, then Do it next / Build a
// workout with this, then How to do it / Your history / More like this. Ready-made workout: Start · Save · Share,
// then Add its moves to my queue / Plan it for a day, then See the plan / More like this.
import { muscleNote } from "@/lib/parts";
import { useRouter } from "next/navigation";
import { keepReadyMade } from "@/lib/mine";
import { ActionMenu, MI } from "./ActionMenu";
import { shareLink } from "@/lib/share";
import { getData, update } from "@/lib/store";
import { inQueue, lastLifted, toggleQueue } from "@/lib/queue";
import { defaultFit, toWorkout, type LibWorkout } from "@/lib/library";
import { pairMoves, pairTip } from "@/lib/pairs";
import { videoUrl } from "@/lib/content/howto";
import { ScheduleSheet } from "./ScheduleSheet";
import { useState } from "react";
import { isSaved, toggleSaved } from "@/lib/routines";
import { todayKey } from "@/lib/dates";
import type { Data, Exercise } from "@/lib/types";

export function ExerciseMenu({ d, e }: { d: Data; e: Exercise }) {
  const router = useRouter();
  const queued = inQueue(d, e.id);
  const fav = d.favourites.includes(e.id);
  const last = lastLifted(d, e.id, e.equipment);
  const mate = pairTip(d, e)?.picks[0]?.ex;
  return (
    <ActionMenu
      label={e.name}
      top={[
        { icon: queued ? MI.added : MI.add, label: queued ? "Added" : "Add", on: queued, onClick: () => toggleQueue(e.id) },
        { icon: MI.bookmark(fav), label: fav ? "Saved" : "Save", on: fav, onClick: () => update((x) => { x.favourites = x.favourites.includes(e.id) ? x.favourites.filter((f) => f !== e.id) : [...x.favourites, e.id]; }) },
        { icon: MI.share, label: "Share", onClick: () => shareLink(e.name, `${window.location.origin}/exercises/${e.id}`) },
      ]}
      groups={[
        // Small menu (owner, Dec 15): 3 actions on top, at most 3 rows. Building happens from the bag after Add.
        [
          ...(mate ? [{ icon: MI.superset, label: "Superset it", sub: `With ${mate.name}`, onClick: () => { if (!inQueue(getData(), e.id)) toggleQueue(e.id); pairMoves(e.id, mate.id); return "Both added as a superset ✓"; } }] : []),
          { icon: MI.info, label: "How-to steps", sub: "Steps and a video", href: `/exercises/${e.id}` },
          { icon: MI.history, label: "Your history", sub: last ? `Last: ${last}` : "Not done yet", href: `/exercises/${e.id}` },
        ],
      ]}
    />
  );
}

export function WorkoutMenu({ d, w }: { d: Data; w: LibWorkout }) {
  const router = useRouter();
  const saved = isSaved(d, `l:${w.key}`);
  const [sched, setSched] = useState(false);
  return (
    <>
      {/* Three separate jobs, same icons everywhere (owner, Dec 15): Calendar = one day, Extend = several days or
          weeks, Save = keep for later. Then start it, make it yours, or send it. */}
      <ActionMenu
        label={w.name}
        top={[
          { icon: MI.calendar, label: "Calendar", onClick: () => setSched(true), close: true },
          { icon: MI.extend, label: "Extend", onClick: () => router.push(`/workout/browse/${w.key}?extend=1`), close: true },
          { icon: MI.bookmark(saved), label: saved ? "Saved" : "Save", on: saved, onClick: () => toggleSaved(`l:${w.key}`) },
        ]}
        groups={[[
          { icon: MI.play, label: "Start now", onClick: () => { const nw = toWorkout(w, defaultFit(getData()), todayKey(), "in_progress"); update((x) => { x.workouts[nw.id] = nw; }); router.push(`/workout/${nw.id}`); } },
          { icon: MI.edit, label: "Edit", sub: "Make it yours, then change anything", onClick: () => { const id = keepReadyMade(w.key); if (id) router.push(`/workout/new?routine=${id}&edit=1`); } },
          { icon: MI.share, label: "Share", onClick: () => shareLink(w.name, `${window.location.origin}/workout/browse/${w.key}`) },
        ]]}
      />
      {sched && <ScheduleSheet name={w.name} onClose={() => setSched(false)} onPick={(day) => { scheduleLib(w, day); setSched(false); }} />}
    </>
  );
}

/** A ready-made workout on ONE calendar day (owner, Dec 15). */
export function scheduleLib(w: LibWorkout, day: string) {
  const nw = toWorkout(w, defaultFit(getData()), day, "planned");
  update((x) => { x.workouts[nw.id] = nw; });
}

/**
 * A section's ⋯ (owner, Dec 15: "the same menu everywhere, and the options make sense"): the same card on a ready-made
 * workout, a planned or live workout and the builder. Top row: Add a move, Watch, Swap. Then change it (moves, rounds,
 * superset), move it, take it out. Anything a page can't do is left out; on a ready-made workout the changes open
 * your own copy (`viaCopy`), since curated workouts stay as they are.
 */
export function SectionMenu({ label, rounds, viaCopy, onAddMove, onWatch, onSwap, onEdit, onRounds, onSuperset, onUp, onDown, onRemove, onAddToMine, inMine }: {
  label: string; rounds?: number; viaCopy?: boolean;
  onAddMove?: () => unknown; onWatch?: () => unknown; onSwap?: () => unknown; onEdit?: () => unknown;
  onRounds?: (n: number) => unknown; onSuperset?: () => unknown; onUp?: () => unknown; onDown?: () => unknown; onRemove?: () => unknown;
  onAddToMine?: () => unknown; inMine?: boolean;
}) {
  const next = rounds ? (rounds >= 5 ? 1 : rounds + 1) : 1;
  const top = [
    onAddMove && { icon: MI.add, label: "Add a move", onClick: onAddMove, close: true },
    onWatch && { icon: MI.play, label: "Watch", onClick: onWatch, close: true },
    onSwap && { icon: MI.swap, label: "Swap", onClick: onSwap, close: true },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; onClick: () => unknown }[];
  const g = (xs: (false | undefined | { icon: React.ReactNode; label: string; sub?: string; onClick?: () => unknown })[]) => xs.filter(Boolean) as { icon: React.ReactNode; label: string; sub?: string; onClick?: () => unknown }[];
  return (
    <ActionMenu label={label} top={top}
      groups={viaCopy ? [g([
        onAddToMine && { icon: inMine ? MI.added : MI.queue, label: inMine ? "In my workout ✓" : "Add this part to my workout", sub: inMine ? "Tap to take it out" : "Mix it with your own moves", onClick: onAddToMine },
        onEdit && { icon: MI.edit, label: "Change it in my own copy", sub: "Moves, rounds, supersets", onClick: onEdit },
      ])] : [g([
        // Small menu (owner, Dec 15): at most 3 rows. Sets and reps change by tapping a move.
        onRounds && { icon: MI.rounds, label: `Rounds: ${rounds ?? 1}`, sub: `Tap for ${next}`, onClick: () => { onRounds(next); return `Now ${next === 1 ? "once through" : `${next} times`} ✓`; } },
        onSuperset && { icon: MI.superset, label: "Superset", sub: "Pair two moves back to back", onClick: onSuperset },
        onRemove && { icon: MI.remove, label: "Remove part", onClick: onRemove },
      ])]} />
  );
}

/** The one edit row's name follows the move (owner, Dec 15): weight for weighted moves, time for timed ones
 *  (planks, carries, cardio), reps for bodyweight. The same panel changes sets, reps or time, weight and rest. */
export function editLabel(e?: { kind?: string; equipment?: string; secs?: number | null } | null): string {
  if (!e) return "Edit sets & weight";
  if (e.kind === "timed" || e.secs) return "Edit sets & time";
  if (!e.equipment || /^(bodyweight|none|body)$/i.test(e.equipment)) return "Edit sets & reps";
  return "Edit sets & weight";
}

/** A move's ⋯ inside a section: Swap, How-to, YouTube on top; then edit and remove where the page allows. */
export function MoveMenu({ name, onSwap, onHowto, onEdit, onRemove, edit, onAddToMine, inMine }: { name: string; onSwap?: () => unknown; onHowto?: () => unknown; onEdit?: () => unknown; onRemove?: () => unknown; edit?: string; onAddToMine?: () => unknown; inMine?: boolean }) {
  return (
    <ActionMenu label={name}
      top={[
        ...(onSwap ? [{ icon: MI.swap, label: "Swap", onClick: onSwap, close: true }] : []),
        ...(onHowto ? [{ icon: MI.info, label: "How-to", onClick: onHowto, close: true }] : []),
        { icon: MI.play, label: "YouTube", onClick: () => { window.open(videoUrl(name), "_blank", "noopener"); }, close: true },
      ]}
      groups={[[
        // Borrow it (owner, Dec 15): any move can go into the workout you're building, grouped by body part there.
        ...(onAddToMine ? [{ icon: inMine ? MI.added : MI.queue, label: inMine ? "In my workout ✓" : "Add to my workout", sub: inMine ? "Tap to take it out" : "Mix it with your own moves", onClick: onAddToMine }] : []),
        ...(onEdit ? [{ icon: MI.edit, label: edit ?? "Edit sets & weight", onClick: onEdit }] : []),
        ...(onRemove ? [{ icon: MI.remove, label: "Remove move", onClick: onRemove }] : []),
      ]]} />
  );
}
