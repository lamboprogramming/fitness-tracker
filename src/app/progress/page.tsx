"use client";

import { TourButton } from "@/components/Tour";

import { openAssistant } from "@/components/Assistant";

import { CalendarView } from "@/components/CalendarView";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Fold, useSections } from "@/components/FoldSection";
import { ChevronRight } from "@/components/Icons";
import { useAccount } from "@/lib/account";
import { myProfile } from "@/lib/social";
import { LESSONS } from "@/lib/content/learn";
import { latestLb } from "@/lib/nutrition";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { ProgramTimeline, UnifiedMetrics } from "@/components/ProgramTimeline";
import { WeighStrip } from "@/components/HomeToday";
import { MuscleHeat, StrengthSnapshot, WeekCard } from "@/components/ProgressCards";
import { shortDate, todayKey } from "@/lib/dates";
import { loggedExercises, records, setsPerPart } from "@/lib/progress";
import type { Data } from "@/lib/types";
import { streaks } from "@/lib/achievements";
import { reportMonths } from "@/lib/report";
import { Thumb, Viewer } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import type { MediaMeta } from "@/lib/types";

// You (owner, Dec 12; was Progress): the last tab. Your progress on top (program, this week and streak), then folding
// sections (Lifts & muscles, Body, History, Goals & badges), then More: everything else in the app, one list.
// The avatar in the header comes here too.
export default function Progress() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const a = useAccount();
  const [admin, setAdmin] = useState(false);
  useEffect(() => { if (a.user) void myProfile().then((p) => setAdmin(p?.role === "admin")).catch(() => {}); }, [a.user]);
  const { open, toggle } = useSections("giddit:you-open");
  const today = todayKey();
  const month = today.slice(0, 7);
  const logged = loggedExercises(d);
  const recs = records(d);
  const recsThisMonth = recs.filter((r) => r.date.startsWith(month)).reverse();
  const anything = logged.length > 0 || setsPerPart(d, month).length > 0 || Object.values(d.workouts).some((w) => w.status === "completed");
  const lb = latestLb(d);
  const doneThisMonth = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date.startsWith(month)).length;
  const goals = d.goals.length + (d.weightGoal ? 1 : 0);
  const streak = streaks(d, today).now;
  const name = `${d.profile?.firstName ?? ""} ${d.profile?.lastName ?? ""}`.trim() || "You";
  const more = [
    { href: "/journal", title: "Journal", sub: d.journal[today] ? "Today's entry started" : "How did today go?", ic: "📓" },
    { href: "/friends", title: "Friends", sub: a.user ? "Train together, send workouts" : "Sign in to add friends", ic: "👥" },
    { href: "/learn", title: "Learn", sub: `${d.learn.read.length} of ${LESSONS.length} lessons read`, ic: "🎓" },
    { href: "/places", title: "Equipment", sub: "Full gym or bodyweight, and what you have", ic: "🏋️" },
    { href: "/profile", title: "Settings", sub: "Light or dark, app colour, name, training, notifications", ic: "⚙️" },
    { href: "/account", title: "Account", sub: a.user ? "Signed in · sync and sign out" : "Sign in to sync and add friends", ic: "🔐" },
    ...(admin ? [{ href: "/admin", title: "Admin", sub: "People and requests", ic: "🛡️" }] : []),
  ];
  return (
    <>
      <AppHeader d={d} />
      <div className="stack-sm" style={{ gap: 2 }}>
        <h1 className="title">You <TourButton page="you" /></h1>
        <span className="small muted">{name} · {a.user ? "signed in" : "on this phone"}</span>
      </div>
      <ProgramTimeline d={d} />
      <WeekCard d={d} />
      <GidDoneCard d={d} />

      <Fold id="lifts" icon="💪" title="Lifts & muscles" open={!!open.lifts} onToggle={() => toggle("lifts")}
        summary={anything ? `${logged.length} lift${logged.length === 1 ? "" : "s"} tracked · ${recsThisMonth.length} record${recsThisMonth.length === 1 ? "" : "s"} this month` : "Fills in after your first workout"}>
        {anything ? (
          <>
            <UnifiedMetrics d={d} />
            <StrengthSnapshot d={d} />
            <MuscleHeat d={d} />
            <section className="card">
              <div className="between"><span className="card-title">New personal records</span><span className="small accent">{recsThisMonth.length} this month</span></div>
              {recsThisMonth.length === 0 && <span className="small muted">Lift more weight, or do more reps on a bodyweight move, than ever before and it shows here.</span>}
              {recsThisMonth.map((r) => (
                <Link key={r.workoutId + r.exerciseId} href={`/day/${r.workoutId}`} className="between list-row">
                  <span>{r.name}<span className="small muted" style={{ display: "block" }}>{shortDate(r.date)}</span></span>
                  <b>{r.text}</b>
                </Link>
              ))}
            </section>
          </>
        ) : (
          <span className="small muted">Finish a workout with weights or reps checked off. Your lifts, muscles and records fill in from there.</span>
        )}
      </Fold>

      <Fold id="body" icon="⚖️" title="Body" open={!!open.body} onToggle={() => toggle("body")} summary={lb ? `${lb} lb${d.weightGoal ? ` · goal ${d.weightGoal.targetLb} lb` : ""}` : "Weight and progress photos"}>
        <WeighStrip d={d} href="/goals/weight" label="Weight goal ›" />
        <ProgressPhotos d={d} />
      </Fold>

      <Fold id="history" icon="📅" title="History" open={!!open.history} onToggle={() => toggle("history")} summary={`${doneThisMonth} workout${doneThisMonth === 1 ? "" : "s"} this month`}>
        <CalendarView d={d} embedded />
      </Fold>

      <Fold id="goals" icon="🎯" title="Goals, badges & report" open={!!open.goals} onToggle={() => toggle("goals")} summary={[goals ? `${goals} goal${goals === 1 ? "" : "s"}` : "No goals yet", streak ? `${streak}-day streak` : ""].filter(Boolean).join(" · ")}>
        <Hub d={d} />
      </Fold>

      <section className="stack-sm" aria-label="More" id="more">
        <h2 className="shelf-title">More</h2>
        <div className="card" style={{ gap: 0, padding: "2px 14px" }}>
          {more.map((s) => (
            <Link key={s.href} href={s.href} className="set-link">
              <span className="more-ic" aria-hidden>{s.ic}</span>
              <span className="grow"><b style={{ display: "block" }}>{s.title}</b><span className="small muted">{s.sub}</span></span>
              <ChevronRight />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

function Hub({ d }: { d: Data }) {
  const today = todayKey();
  const streak = streaks(d, today).now;
  const goals = d.goals.length + (d.weightGoal ? 1 : 0);
  const lastMonth = reportMonths(d).filter((m) => m < today.slice(0, 7)).pop();
  const tiles = [
    { href: "/goals", name: "Goals", sub: goals ? `${goals} set` : "Set one", emoji: "🎯" },
    { href: "/achievements", name: "Badges", sub: streak ? `${streak}-day streak` : "Streaks", emoji: "🏅" },
    { href: lastMonth ? `/report?m=${lastMonth}` : "/report", name: "Report", sub: "Your month", emoji: "📊" },
  ];
  return (
    <div className="hub-tiles">
      {tiles.map((t) => (
        <Link key={t.name} href={t.href} className="hub-tile">
          <span aria-hidden style={{ fontSize: 24 }}>{t.emoji}</span>
          <b>{t.name}</b>
          <span className="small muted">{t.sub}</span>
        </Link>
      ))}
    </div>
  );
}

/** Progress photos and videos, newest first. Only shows once someone has added any: it's optional. */
function ProgressPhotos({ d }: { d: Data }) {
  const all = mediaWhere(d, (m) => m.where === "workout" && m.kind !== "file").reverse();
  const [open, setOpen] = useState<MediaMeta | null>(null);
  if (!all.length) return null;
  return (
    <section className="card">
      <div className="between">
        <span className="card-title">📷 Photos &amp; videos</span>
        <span className="small muted">{all.length} · on this phone</span>
      </div>
      <div className="m-grid">{all.slice(0, 12).map((m) => <Thumb key={m.id} m={m} onOpen={() => setOpen(m)} />)}</div>
      {open && <Viewer m={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/** What Gid has done for you (owner, Dec 12: "people's profile to reflect how valuable he is"). */
function GidDoneCard({ d }: { d: Data }) {
  const g = d.gid;
  const n = g ? g.workouts + g.plans + g.changes + g.logs : 0;
  const stat = (v: number, k: string) => <span className="gid-stat"><b className="num">{v}</b><small>{k}</small></span>;
  return (
    <button className="card gid-done" onClick={() => openAssistant()}>
      <span className="gid-top"><span className="gid-av" aria-hidden>✦</span><span className="grow"><b>With Gid</b> <small>· your trainer</small></span></span>
      {n ? (
        <span className="gid-stats">{stat(g!.workouts, "workouts built")}{stat(g!.plans, "plans")}{stat(g!.changes, "changes made")}{stat(g!.logs, "logs")}</span>
      ) : <span className="small muted">Ask Gid for a workout, a plan or a change. What he does for you shows up here.</span>}
    </button>
  );
}
