"use client";

// Show all (owner, Dec 12): every category and every body part on one screen, the same cards as the Workouts rows,
// laid out in a grid (2 across on a phone, 4 on a tablet or computer). Tap one to open its workouts.
import { BackButton, Screen } from "@/components/Chrome";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { exerciseCount, muscle, type PartName } from "@/lib/parts";
import { MoveBook } from "@/components/PartShelf";
import { allExercises } from "@/lib/workouts";
import { BodyFigure } from "@/components/BodyFigure";
import type { Data } from "@/lib/types";

// Muscle groups first (owner, Dec 15): Upper body, Abs & core, Lower body, Full body. Then the 12 areas a complete
// strength routine covers: chest, back, shoulders and arms (biceps, triceps, forearms) up top, abs & deep core,
// quads, hamstrings, glutes and calves below. Full body opens every area. "All of …" opens the whole group.
const INSIDE: Record<string, string[]> = {
  "Upper body": ["Chest", "Back", "Shoulders", "Arms"],
  Arms: ["Biceps", "Triceps", "Forearms"],
  "Lower body": ["Quads", "Hamstrings", "Glutes", "Calves"],
  "Full body": ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Forearms", "Core", "Quads", "Hamstrings", "Glutes", "Calves"],
};
const TOP = ["Upper body", "Core", "Lower body", "Full body"];
const UP: Record<string, string> = { Arms: "Upper body" };
// Display names and the drawing each card uses (Glutes here lights the glutes alone: hamstrings have their own card).
const NAME: Record<string, string> = { Core: "Abs & core" };
const FIG: Record<string, string> = { Glutes: "Glutes alone" };
const label = (n: string) => NAME[n] ?? n;
const figOf = (n: string) => FIG[n] ?? n;
/** Where a card goes: a group opens its areas, a muscle opens its moves, a body part opens its book. */
function hrefOf(n: string, from?: string) {
  if (INSIDE[n]) return `/workout/categories?g=${encodeURIComponent(n)}`;
  if (muscle(n)) return `/workout/categories?m=${encodeURIComponent(n)}${from ? `&from=${encodeURIComponent(from)}` : ""}`;
  return `/workout/browse?part=${encodeURIComponent(n)}`;
}
const countOf = (d: Data, n: string) => { const m = muscle(n); return m ? allExercises(d).filter(m.has).length : exerciseCount(n as PartName); };

// Tall cards, 2 per row (owner, Dec 15, picked look B over rows and a big figure + list): a zoomed body with the
// area lit on a soft lime glow, name and move count under it.
const FOCUS: Record<string, [number, number, "front" | "back"]> = {
  Chest: [0.25, 2.1, "front"], Back: [0.3, 1.8, "back"], Shoulders: [0.21, 2.3, "front"], Arms: [0.3, 1.6, "front"],
  Core: [0.37, 2.1, "front"], Legs: [0.66, 1.25, "front"], Glutes: [0.5, 1.8, "back"], "Glutes alone": [0.5, 1.9, "back"],
  Biceps: [0.3, 2.3, "front"], Triceps: [0.3, 2.3, "back"], Forearms: [0.4, 2.1, "front"], Quads: [0.58, 1.7, "front"],
  Hamstrings: [0.62, 1.7, "back"], Calves: [0.8, 1.9, "back"],
  "Upper body": [0.27, 1.55, "front"], "Lower body": [0.62, 1.15, "back"], "Full body": [0.5, 1, "front"],
};
function Fig({ part, h, fem }: { part: string; h: number; fem: boolean }) {
  const [focus, k, view] = FOCUS[part] ?? [0.5, 1, "front"];
  const fh = Math.round(h * k);
  const top = Math.min(0, Math.max(h - fh, Math.round(h / 2 - focus * fh)));
  return (
    <span className="bt-fig" data-view={view} style={{ height: h }}>
      <span className="bt-glow" aria-hidden />
      <span className="bt-fig-in" style={{ top }}><BodyFigure part={part} female={fem} height={fh} /></span>
    </span>
  );
}
function Tile({ name, href, fem, n, label: shown }: { name: string; href: string; fem: boolean; n: number; label?: string }) {
  return (
    <Link href={href} className="bt-tall">
      <Fig part={figOf(name)} h={190} fem={fem} />
      <span className="bt-cap"><b>{shown ?? label(name)}</b><small>{n} moves</small></span>
    </Link>
  );
}

export default function AllCategories() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const sp = useSearchParams();
  const g = sp.get("g");
  const group = g && INSIDE[g] ? g : null;
  const m = muscle(sp.get("m") ?? "");
  const from = sp.get("from");
  const fem = d.mapBody === "female";
  const items = group ? INSIDE[group] : TOP;
  const all = group && group !== "Full body" ? group : null;
  const back = m ? hrefOf(from && INSIDE[from] ? from : m.part === "Arms" ? "Arms" : "Lower body") : group ? (UP[group] ? hrefOf(UP[group]) : "/workout/categories") : "/workout";
  return (
    <>
      <div className="head">
        <BackButton href={back} label={m || group ? "Back" : "Back to Workouts"} />
        <div className="grow"><span className="label">Build my own</span><h1 className="title">{m ? m.name : group ?? "Pick a muscle group"}</h1></div>
      </div>
      {m ? (
        <>
          <span className="bt-hero"><Fig part={figOf(m.name)} h={220} fem={fem} /></span>
          <p className="small muted" style={{ margin: 0 }}>{m.line} Tap + on the moves you want.</p>
          <MoveBook d={d} pool={allExercises(d).filter(m.has)} label={m.name} />
        </>
      ) : (
        <>
          <p className="small muted" style={{ margin: 0 }}>{group ? `Pick an area, or open all of ${group.toLowerCase()} at once.` : "Pick a muscle group, then an area, and tap + on the moves you want."}</p>
          <div className="bt-list">
            {items.map((n) => <Tile key={n} name={n} n={countOf(d, n)} fem={fem} href={hrefOf(n, group ?? undefined)} />)}
            {all && <Tile name={all} label={`All ${all.toLowerCase()}`} n={countOf(d, all)} fem={fem} href={`/workout/browse?part=${encodeURIComponent(all)}`} />}
          </div>
        </>
      )}
    </>
  );
}
