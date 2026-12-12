"use client";

// One header for the Workouts tab (owner, Dec 12; idea from a store-style tab row): the app header (avatar, Saved,
// Git), then For you · Browse · Programs. Saved moved up to the bookmark in the app header, so it's handy everywhere.
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { SearchIcon } from "./Icons";
import { AppHeader } from "./Brand";
import type { Data } from "@/lib/types";

export function WorkoutsTabs({ d, onSearch, searching }: { d: Data; onSearch?: () => void; searching?: boolean }) {
  const path = usePathname();
  const qs = useSearchParams();
  const sub = qs.get("c") || qs.get("part") || qs.get("shelf") || qs.get("area");
  const on = path === "/workout" ? "you" : path === "/workout/browse" && !sub ? "browse" : path === "/programs" ? "programs" : "";
  const tabs: [string, string, string][] = [["you", "For you", "/workout"], ["browse", "Browse", "/workout/browse"], ["programs", "Programs", "/programs"]];
  return (
    <div className="wk-head">
      <AppHeader d={d} />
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
