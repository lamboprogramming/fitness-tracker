"use client";

// Show all (owner, Dec 12): every category and every body part on one screen, the same cards as the Workouts rows,
// laid out in a grid (2 across on a phone, 4 on a tablet or computer). Tap one to open its workouts.
import { BackButton, Screen } from "@/components/Chrome";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PartCard } from "@/components/Shelf";
import { PARTS, partInfo } from "@/lib/parts";
import type { Data } from "@/lib/types";

// Muscle groups first (owner, Dec 15): Upper, Lower and Full body. Tap one to see its body parts; Full body opens
// every option. Each part opens its moves; "All of …" opens the whole group.
const INSIDE: Record<string, string[]> = {
  "Upper body": ["Chest", "Back", "Shoulders", "Arms"],
  "Lower body": ["Legs", "Glutes", "Core"],
  "Full body": ["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core"],
};

export default function AllCategories() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const g = useSearchParams().get("g");
  const group = g && INSIDE[g] ? g : null;
  const fem = d.mapBody === "female";
  const card = (name: string, label?: string) => { const p = partInfo(name)!; return <PartCard key={p.part} part={p.part} female={fem} color={p.color} to={p.to} label={label} />; };
  return (
    <>
      <div className="head">
        <BackButton href={group ? "/workout/categories" : "/workout"} label={group ? "Back to muscle groups" : "Back to Workouts"} />
        <div className="grow"><span className="label">Build my own</span><h1 className="title">{group ?? "Pick a muscle group"}</h1></div>
      </div>
      {!group ? (
        <>
          <p className="small muted" style={{ margin: 0 }}>Pick a muscle group, then a body part, and tap + on the moves you want.</p>
          <div className="card-grid parts">
            {Object.keys(INSIDE).map((k) => {
              const p = partInfo(k)!;
              return <PartCard key={k} part={p.part} female={fem} color={p.color} to={p.to} href={`/workout/categories?g=${encodeURIComponent(k)}`} />;
            })}
          </div>
        </>
      ) : (
        <>
          <p className="small muted" style={{ margin: 0 }}>Pick a body part, or open all of {group.toLowerCase()} at once.</p>
          <div className="card-grid parts">
            {INSIDE[group].map((n) => card(n))}
            {group !== "Full body" && card(group, `All ${group.toLowerCase()}`)}
          </div>
        </>
      )}
      <Link className="btn block" href="/workout/new">Review my workout ›</Link>
    </>
  );
}
