"use client";

// One header for the Workouts tab (owner, Dec 12; idea from a store-style tab row): For you · Browse · Saved ·
// Programs. Every list of workouts lives under one of these, so finding a workout always starts in the same place.
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { SearchIcon } from "./Icons";

export function WorkoutsTabs({ onSearch, searching }: { onSearch?: () => void; searching?: boolean }) {
  const path = usePathname();
  const qs = useSearchParams();
  const sub = qs.get("c") || qs.get("part") || qs.get("shelf") || qs.get("area");
  const on = path === "/workout" ? "you" : path === "/workout/browse" && !sub ? "browse" : path === "/saved" ? "saved" : path === "/programs" ? "programs" : "";
  const tabs: [string, string, string][] = [["you", "For you", "/workout"], ["browse", "Browse", "/workout/browse"], ["saved", "Saved", "/saved"], ["programs", "Programs", "/programs"]];
  return (
    <div className="wk-head">
      <div className="between">
        <h1 className="title page-title">Workouts</h1>
        <div className="row" style={{ gap: 8 }}>
          {onSearch && <button className="hdr-btn lg" aria-label="Search" aria-expanded={!!searching} onClick={onSearch}><SearchIcon size={20} /></button>}
          <Link className="build-pill" href="/workout/new">+ Build</Link>
        </div>
      </div>
      <nav className="wk-tabs" aria-label="Workouts">
        {tabs.map(([k, label, href]) => <Link key={k} href={href} className={on === k ? "on" : ""} aria-current={on === k ? "page" : undefined}>{label}</Link>)}
      </nav>
    </div>
  );
}
