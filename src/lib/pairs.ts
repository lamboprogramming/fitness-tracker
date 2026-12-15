// Giddit recommends a partner (owner, Dec 15): when you add a move in Build my own, 1 or 2 moves that superset well
// with it, dropped into the same slot so they run back to back. A partner already in your workout comes first
// ("it goes well with the things I already had"), then new ones with the same gear, done where you train today.
import { muscle } from "./parts";
import { placeFits } from "./places";
import { trainAtPlace } from "./library";
import { update } from "./store";
import type { Data, Exercise } from "./types";
import { allExercises, findExercise } from "./workouts";

const REAR = /rear delt|face pull|reverse fly|pull-apart/i;
/** The area a move belongs to: a muscle area (Biceps, Quads…), rear delts, or its body part. */
export function areaOf(e: Exercise): string {
  if (e.body_part === "Shoulders" && REAR.test(e.name)) return "Rear delts";
  for (const m of ["Biceps", "Triceps", "Forearms", "Quads", "Hamstrings", "Calves", "Glutes"]) if (muscle(m)!.has(e)) return m;
  return e.body_part;
}
const inArea = (area: string) => (e: Exercise) => (area === "Rear delts" ? e.body_part === "Shoulders" && REAR.test(e.name) : area === "Shoulders" ? e.body_part === "Shoulders" && !REAR.test(e.name) : muscle(area) ? muscle(area)!.has(e) : e.body_part === area);

// Opposite sides first (they rest each other), the way a trainer pairs a superset.
const PARTNER: Record<string, { to: string; why: string }> = {
  Biceps: { to: "Triceps", why: "Front and back of the arm: each side rests while the other works." },
  Triceps: { to: "Biceps", why: "Back and front of the arm: a full arm in the same time." },
  Forearms: { to: "Triceps", why: "Grip works while your triceps rest, then swap." },
  Chest: { to: "Back", why: "Push then pull keeps your shoulders healthy and your posture tall." },
  Back: { to: "Chest", why: "Pull then push: opposite muscles, no waiting around." },
  Shoulders: { to: "Rear delts", why: "The back of the shoulder gets skipped most. This balances it." },
  "Rear delts": { to: "Shoulders", why: "Front and back of the shoulder, back to back." },
  Quads: { to: "Hamstrings", why: "Front and back of the thigh: balanced legs protect your knees." },
  Hamstrings: { to: "Quads", why: "Back and front of the thigh, one after the other." },
  Glutes: { to: "Core", why: "A strong core lets your glutes push harder and guards your lower back." },
  Calves: { to: "Core", why: "Calves recover fast: a core move fills the rest." },
  Core: { to: "Glutes", why: "Core and glutes hold your hips steady together." },
};

export type PairPick = { ex: Exercise; inBag: boolean };
export type PairTip = { why: string; to: string; picks: PairPick[] };

/** Partner ids → the move they were paired with (d.pickPairs). */
export const pairedTo = (d: Data, id: string) => d.pickPairs?.[id];
export const hasPartner = (d: Data, id: string) => Object.values(d.pickPairs ?? {}).includes(id);

/** 1 or 2 moves to superset with `ex`, or null when nothing fits. */
export function pairTip(d: Data, ex: Exercise): PairTip | null {
  const p = PARTNER[areaOf(ex)];
  if (!p) return null;
  const fits = inArea(p.to);
  const taken = new Set([...d.picks, ...(d.draft?.blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId)) ?? [])]);
  const paired = new Set([...Object.keys(d.pickPairs ?? {}), ...Object.values(d.pickPairs ?? {})]);
  const bag = d.picks.filter((id) => id !== ex.id && !paired.has(id)).map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e && fits(e));
  const place = trainAtPlace(d);
  const score = (e: Exercise) => (e.equipment === ex.equipment ? 0 : e.equipment === "Bodyweight" || e.equipment === "Dumbbells" ? 1 : 2);
  const fresh = allExercises(d).filter((e) => fits(e) && !taken.has(e.id) && !e.mine && (!place || placeFits(place, e))).sort((a, b) => score(a) - score(b));
  const picks: PairPick[] = [...bag.slice(0, 1).map((e) => ({ ex: e, inBag: true })), ...fresh.map((e) => ({ ex: e, inBag: false }))].slice(0, 2);
  return picks.length ? { why: p.why, to: p.to, picks } : null;
}

/** Add `partner` (if needed) and pair it with `anchor`: the builder puts them in one slot as a superset. */
export function pairMoves(anchor: string, partner: string) {
  update((d) => {
    if (!d.picks.includes(partner)) d.picks = [...d.picks, partner];
    d.pickPairs = { ...(d.pickPairs ?? {}), [partner]: anchor };
  });
}
