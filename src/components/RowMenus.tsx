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
import { isSaved, toggleSaved } from "@/lib/routines";
import { findExercise } from "@/lib/workouts";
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
        // Build with it (owner, Dec 15: superset from the same menu).
        [
          ...(mate ? [{ icon: MI.superset, label: "Superset it", sub: `With ${mate.name}`, onClick: () => { if (!inQueue(getData(), e.id)) toggleQueue(e.id); pairMoves(e.id, mate.id); return "Both added as a superset ✓"; } }] : []),
          { icon: MI.build, label: "Build a workout with this", onClick: () => { if (!inQueue(getData(), e.id)) toggleQueue(e.id); router.push("/workout/new"); } },
        ],
        // Learn it: the same two buttons as the move page.
        [
          { icon: MI.info, label: "How-to steps", sub: `Works ${muscleNote(e.body_part, e.target) || e.body_part.toLowerCase()}`, href: `/exercises/${e.id}` },
          { icon: MI.play, label: "Watch on YouTube", onClick: () => { window.open(videoUrl(e.name), "_blank", "noopener"); } },
        ],
        [
          { icon: MI.history, label: "Your history", sub: last ? `Last: ${last}` : "Not done yet", href: `/exercises/${e.id}` },
        ],
      ]}
    />
  );
}

export function WorkoutMenu({ d, w }: { d: Data; w: LibWorkout }) {
  const router = useRouter();
  const saved = isSaved(d, `l:${w.key}`);
  const moveIds = () => {
    const ids = toWorkout(w, defaultFit(getData()), todayKey(), "planned").blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId));
    return [...new Set(ids)].filter((id) => findExercise(getData(), id));
  };
  return (
    <ActionMenu
      label={w.name}
      top={[
        { icon: MI.play, label: "Start", onClick: () => { const nw = toWorkout(w, defaultFit(getData()), todayKey(), "in_progress"); update((x) => { x.workouts[nw.id] = nw; }); router.push(`/workout/${nw.id}`); } },
        { icon: MI.bookmark(saved), label: saved ? "Saved" : "Save", on: saved, onClick: () => toggleSaved(`l:${w.key}`) },
        { icon: MI.share, label: "Share", onClick: () => shareLink(w.name, `${window.location.origin}/workout/browse/${w.key}`) },
      ]}
      groups={[
        // The same three jobs everywhere (owner, Dec 15): change it, put it on the calendar, extend it.
        [
          { icon: MI.edit, label: "Edit", sub: "Make it yours, then change anything", onClick: () => { const id = keepReadyMade(w.key); if (id) router.push(`/workout/new?routine=${id}&edit=1`); } },
          { icon: MI.calendar, label: "Add to calendar", href: `/workout/browse/${w.key}?plan=1` },
          { icon: MI.extend, label: "Extend", sub: "A few days, or up to 3 months", href: `/workout/browse/${w.key}?extend=1` },
        ],
        [
          { icon: MI.queue, label: "Add its moves to my workout", sub: "Mix them with your own", onClick: () => {
            const ids = moveIds();
            update((x) => { x.picks = [...x.picks, ...ids.filter((id) => !x.picks.includes(id))]; });
            return ids.length ? `${ids.length} move${ids.length === 1 ? "" : "s"} added to your workout ✓` : "No moves to add from this one";
          } },
          { icon: MI.list, label: "See the moves", sub: w.format, href: `/workout/browse/${w.key}` },
        ],
      ]}
    />
  );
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
      groups={[
        g([
          onAddToMine && { icon: inMine ? MI.added : MI.queue, label: inMine ? "In my workout ✓" : "Add this part to my workout", sub: inMine ? "Tap to take it out" : "Mix it with your own moves", onClick: onAddToMine },
        ]),
        g([
          onEdit && { icon: MI.edit, label: "Edit moves", sub: viaCopy ? "Makes your own copy to change" : "Sets, reps, weight and rest", onClick: onEdit },
          onRounds && { icon: MI.rounds, label: `Rounds: ${rounds ?? 1}`, sub: viaCopy ? undefined : `Tap for ${next}`, onClick: () => { onRounds(next); return viaCopy ? undefined : `Now ${next === 1 ? "once through" : `${next} times`} ✓`; } },
          onSuperset && { icon: MI.superset, label: "Superset", sub: viaCopy ? undefined : "Pair two moves back to back", onClick: onSuperset },
        ]),
        g([
          onUp && { icon: MI.up, label: "Move up", onClick: onUp },
          onDown && { icon: MI.down, label: "Move down", onClick: onDown },
          onRemove && { icon: MI.remove, label: "Remove this part", onClick: onRemove },
        ]),
      ]} />
  );
}

/** A move's ⋯ inside a section: Swap, How-to, YouTube on top; then edit and remove where the page allows. */
export function MoveMenu({ name, onSwap, onHowto, onEdit, onRemove }: { name: string; onSwap?: () => unknown; onHowto?: () => unknown; onEdit?: () => unknown; onRemove?: () => unknown }) {
  return (
    <ActionMenu label={name}
      top={[
        ...(onSwap ? [{ icon: MI.swap, label: "Swap", onClick: onSwap, close: true }] : []),
        ...(onHowto ? [{ icon: MI.info, label: "How-to", onClick: onHowto, close: true }] : []),
        { icon: MI.play, label: "YouTube", onClick: () => { window.open(videoUrl(name), "_blank", "noopener"); }, close: true },
      ]}
      groups={[[
        ...(onEdit ? [{ icon: MI.edit, label: "Edit sets & weight", onClick: onEdit }] : []),
        ...(onRemove ? [{ icon: MI.remove, label: "Remove", onClick: onRemove }] : []),
      ]]} />
  );
}
