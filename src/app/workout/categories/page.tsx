"use client";

// Show all (owner, Dec 12): every category and every body part on one screen, the same cards as the Workouts rows,
// laid out in a grid (2 across on a phone, 4 on a tablet or computer). Tap one to open its workouts.
import { BackButton, Screen } from "@/components/Chrome";
import Link from "next/link";
import { PartCard } from "@/components/Shelf";
import { PARTS, partInfo } from "@/lib/parts";
import type { Data } from "@/lib/types";

export default function AllCategories() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  return (
    <>
      <div className="head">
        <BackButton href="/workout" label="Back to Workouts" />
        <div className="grow"><span className="label">Workouts</span><h1 className="title">Build my own</h1></div>
      </div>
      {/* Build my own (owner, Dec 15): body parts and muscle groups moved here from the Workouts page. Open one, tap +
          on the moves you want, then review your workout. Styles are the Curated by Giddit cards now. */}
      <p className="small muted" style={{ margin: 0 }}>Pick a body part or muscle group, tap + on the moves you want, then review and start.</p>
      {/* Round 24 (owner): "by body and muscle groups": the big groups first, then each muscle. */}
      {/* Same order as the Workouts hub (owner, Dec 12): body parts, then muscle groups, then styles. */}
      <section className="stack-sm" id="parts" style={{ scrollMarginTop: 16 }}>
        <h2 className="shelf-title">Body parts</h2>
        <div className="card-grid parts">{PARTS.filter((p) => p.part !== "Full body").map((p) => <PartCard key={p.part} part={p.part} female={d.mapBody === "female"} color={p.color} to={p.to} />)}</div>
      </section>
      <section className="stack-sm">
        <h2 className="shelf-title">Muscle groups</h2>
        <div className="card-grid parts">{(["Upper body", "Lower body", "Full body"] as const).map((k) => partInfo(k)!).map((p) => <PartCard key={p.part} part={p.part} female={d.mapBody === "female"} color={p.color} to={p.to} />)}</div>
      </section>
      <Link className="btn block" href="/workout/new">Review my workout ›</Link>
    </>
  );
}
