"use client";

import { giddOn } from "../../lib/helpWith";
import { wants } from "../../lib/helpWith";
import { CameraButton } from "../CameraButton";
import { Sparkle, openAssistant } from "../Assistant";

// Active session cockpit (Master UI, Dec 12). Top bar: Minimize · title + live timer (tap to pause) · + Co-Train ·
// End. Under it the rest timer (auto-starts when a set is checked: −15s, +15s, Skip). Then one exercise at a time:
// "EXERCISE 1 OF 3 · CHEST", ⓘ, Swap, last time, a row per set with ±5 lb and ±1 rep steppers pre-filled from last
// session so an identical set is one tap on ✓, + Add Set, the barbell plate calculator (tap the underlined weight),
// Prev / Next. Co-Train adds a "You | Partner" switcher: on the partner's side you adjust their weight and reps
// between sets (spotter mode); Leave goes back to solo.
import { useEffect, useMemo, useState } from "react";
import { clock } from "@/lib/dates";
import { partnerSets } from "@/lib/together";
import type { Data, Extra, SetEntry, Workout, WorkoutExercise } from "@/lib/types";
import { uid } from "@/lib/store";
import { allExercises, elapsedSeconds, lastTime } from "@/lib/workouts";
import { howtoFor, videoUrl } from "@/lib/content/howto";
import { countDown, nudge, timerMs, type Timer } from "./timer";
import { XIcon } from "../Icons";

type Props = {
  d: Data;
  w: Workout;
  now: number;
  timer: Timer | null;
  setTimer: (t: Timer | null) => void;
  mutate: (fn: (x: Workout) => void) => void;
  toggleSet: (euid: string, idx: number) => void;
  onSwap: (euid: string) => void;
  onMinimize: () => void;
  onEnd: () => void;
  onPause: () => void;
  onResume: () => void;
  onList: () => void;
};

const PLATES = [45, 35, 25, 10, 5, 2.5];
/** Plates on each side of a 45 lb bar for a total weight. */
export function platesPerSide(total: number, bar = 45): number[] {
  let side = Math.max(0, (total - bar) / 2);
  const out: number[] = [];
  for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return out;
}
const isBarbell = (e: WorkoutExercise) => /barbell/i.test(e.equipment) || /barbell/i.test(e.name);
const step = (e: WorkoutExercise) => (/dumbbell|kettlebell/i.test(e.equipment) ? 5 : 5);

function Plates({ total }: { total: number }) {
  const ps = platesPerSide(total);
  const h: Record<number, number> = { 45: 54, 35: 48, 25: 42, 10: 34, 5: 28, 2.5: 22 };
  const c: Record<number, string> = { 45: "#2563eb", 35: "#eab308", 25: "#16a34a", 10: "#111315", 5: "#ef4444", 2.5: "#6b7280" };
  return (
    <div className="plates" role="img" aria-label={ps.length ? `${ps.join(" + ")} lb on each side of a 45 lb bar` : "Just the 45 lb bar"}>
      <div className="plates-bar">
        <span className="plates-side left">{[...ps].reverse().map((p, i) => <i key={i} style={{ height: h[p], background: c[p] }} />)}</span>
        <span className="plates-shaft" />
        <span className="plates-side">{ps.map((p, i) => <i key={i} style={{ height: h[p], background: c[p] }} />)}</span>
      </div>
      <span className="small num"><b>{ps.length ? `${ps.join(" + ")} lb` : "Empty bar"}</b> per side · 45 lb bar</span>
    </div>
  );
}

const MACHINES = ["Bike", "Treadmill", "Stairs", "Rower", "Elliptical"];

export function Cockpit({ d, w, now, timer, setTimer, mutate, toggleSet, onSwap, onEnd, onPause, onResume, onList }: Props) {
  const list = useMemo(() => w.blocks.flatMap((b) => b.exercises.map((e) => ({ e, b }))), [w]);
  const firstOpen = Math.max(0, list.findIndex(({ e }) => e.sets.some((s) => !s.done && !s.skipped)));
  const [i, setI] = useState(firstOpen);
  const [plateFor, setPlateFor] = useState<number | null>(null);
  const [info, setInfo] = useState(false);
  const [opts, setOpts] = useState(false);
  const [swipe, setSwipe] = useState<{ x: number; y: number } | null>(null);
  const [swiped] = useState(() => { try { return !!localStorage.getItem("giddit:swiped"); } catch { return true; } });
  const partner = w.blocks.find((b) => b.partner)?.partner;
  const [side, setSide] = useState<"me" | "partner">("me");
  useEffect(() => { if (i >= list.length) setI(Math.max(0, list.length - 1)); }, [i, list.length]);
  useEffect(() => { setPlateFor(null); setInfo(false); }, [i]);

  // Warm-up first (owner, Dec 15): at the gym you walk in and see what's free. Pick a machine (or none) and how long,
  // use the machine's own timer, and just check it off. Then the warm-up moves, then the workout.
  const warm = w.extras.filter((x) => x.where === "warmup");
  const anySet = w.blocks.some((b) => b.exercises.some((e) => e.sets.some((s) => s.done)));
  const [warmView, setWarmView] = useState(() => warm.some((x) => !x.done && !x.skipped) && !anySet);
  const [machine, setMachine] = useState<string | null>(null);
  const setWarm = (fn: (all: Extra[]) => Extra[]) => mutate((x) => { x.extras = fn(x.extras); });

  const cur = list[Math.min(i, list.length - 1)];
  const paused = w.status === "paused";
  const elapsed = clock(Math.floor(elapsedSeconds(w, now)));
  const tLeft = timer ? timerMs(timer, now) : 0;
  const timeUp = !!timer && timer.mode === "down" && tLeft <= 0;
  const me = d.profile?.firstName || "You";

  const setEx = (euid: string, fn: (e: WorkoutExercise) => void) => mutate((x) => { for (const b of x.blocks) for (const e of b.exercises) if (e.uid === euid) fn(e); });
  const setPartner = (buid: string, euid: string, mine: SetEntry[], fn: (sets: SetEntry[]) => void) => mutate((x) => {
    const b = x.blocks.find((y) => y.uid === buid);
    if (!b?.partner) return;
    const sets = partnerSets(b.partner, euid, mine).map((s) => ({ ...s }));
    fn(sets);
    b.partner.sets[euid] = sets;
  });
  const leave = () => { setSide("me"); mutate((x) => { for (const b of x.blocks) if (b.partner && !Object.values(b.partner.sets).some((ss) => ss.some((s) => s.done))) delete b.partner; }); };

  if (!cur) return null;
  const { e, b } = cur;
  const last = lastTime(d, e.exerciseId, w);
  const lastSet = last?.sets.filter((s) => s.done).slice(-1)[0];
  const timed = e.kind === "timed";
  const head = `Exercise ${i + 1} of ${list.length} · ${b.part}`;
  const target = e.sets[0]?.target ?? 10;
  const reps = new Set(e.sets.map((s) => s.target));
  const scheme = `${e.sets.length} sets × ${timed ? `${target}s` : reps.size > 1 ? `${Math.min(...reps)}–${Math.max(...reps)} reps` : `${target} reps`}`;
  const pSets = b.partner ? partnerSets(b.partner, e.uid, e.sets) : null;

  // Rest sits right under the set you just finished (owner, Dec 12), and only while it's counting.
  const lastDone = e.sets.reduce((n, x, k) => (x.done ? k : n), -1);
  // Last time's numbers, set by set (owner, Dec 12: "make it feel alive"): set 2 starts where set 2 was last time.
  const lastW = (k: number) => { const ls = last?.sets.filter((x) => x.done) ?? []; return (ls[k] ?? ls[ls.length - 1])?.weight ?? ""; };
  // What's next, shown on the rest timer so you can get set up while you rest.
  const nextOpen = e.sets.findIndex((x) => !x.done && !x.skipped);
  const after = list.slice(i + 1).find(({ e: x }) => x.sets.some((y) => !y.done && !y.skipped));
  const nextText = nextOpen >= 0
    ? `Set ${nextOpen + 1}${e.sets[nextOpen].weight || lastW(nextOpen) ? ` · ${e.sets[nextOpen].weight || lastW(nextOpen)} lb` : ""} × ${e.sets[nextOpen].target}${timed ? "s" : ""}`
    : after ? after.e.name : "Last one. Finish strong";
  // One timer, one spot (owner, Dec 15): the ⏱ by the sets line starts it, rest or a timed move, and it always shows
  // in the same place, at the top of the sets.
  const work = !!timer?.label.startsWith("Go");
  const restRow = (
    <div className={`ck-rest-in ${timeUp ? "up" : ""}`} role="timer">
      <span className="grow ck-rest-txt">
        <span>{timeUp ? (work ? "Time! Check it off" : "Time's up. Go!") : <>{work ? "Go" : "Rest"} <b className="num">{clock(Math.ceil(tLeft / 1000))}</b></>}</span>
        {!work && <span className="ck-next">Next: {nextText}</span>}
      </span>
      {timer && !timeUp && <button onClick={() => setTimer(nudge(timer, -15, Date.now()))} aria-label="15 seconds less">−15</button>}
      {timer && !timeUp && <button onClick={() => setTimer(nudge(timer, 15, Date.now()))} aria-label="15 seconds more">+15</button>}
      <button className="x" onClick={() => setTimer(null)} aria-label="Close the timer"><XIcon size={16} /></button>
    </div>
  );

  return (
    <div className="cockpit">
      {/* One place for the clock (owner, Dec 15): the dark top bar is gone. The running time lives on the Live button
          in the tab bar, which pulses while you train. Up here: the workout's name, Giddit, and ⋯ for Pause and End. */}
      <div className="ck-head-row">
        <b className="ck-head-name">{w.name}{paused && <span className="muted"> · Paused</span>}</b>
        {giddOn(d) && <button className="ck-ic" onClick={() => openAssistant()} aria-label="Ask Giddit, your trainer"><Sparkle size={17} /></button>}
        <button className="ck-ic" aria-label="Workout options" aria-expanded={opts} onClick={() => setOpts(!opts)}>⋯</button>
        {opts && (
          <div className="pop-menu" role="menu">
            <button role="menuitem" onClick={() => { setOpts(false); if (paused) onResume(); else onPause(); }}>{paused ? "Resume the clock" : "Pause the clock"}</button>
            <button role="menuitem" className="danger" onClick={() => { setOpts(false); onEnd(); }}>End workout</button>
          </div>
        )}
      </div>

      {partner && (
        <div className="card ck-co-card">
          <div className="between">
            <div className="seg ck-switch" role="tablist" aria-label="Whose sets">
              <button role="tab" aria-selected={side === "me"} className={side === "me" ? "on" : ""} onClick={() => setSide("me")}>{me}</button>
              <button role="tab" aria-selected={side === "partner"} className={side === "partner" ? "on" : ""} onClick={() => setSide("partner")}>Partner ({partner.name})</button>
            </div>
            <button className="link small" style={{ color: "var(--danger-text)" }} onClick={leave}>Leave</button>
          </div>
          {side === "partner" && pSets && (
            <div className="ck-spot">
              <span className="hero-label">Live spotter control · {partner.name}</span>
              {(() => {
                const k = Math.max(0, pSets.findIndex((s) => !s.done));
                const s = pSets[k] ?? pSets[0];
                return (
                  <>
                    <div className="ck-spot-row"><span>Prescribed weight: <b className="num">{s?.weight ? `${s.weight} lb` : "Body"}</b></span>
                      <span className="row" style={{ gap: 6 }}>
                        <button onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].weight = String(Math.max(0, (Number(ss[j].weight) || 0) - 5)); })}>−5</button>
                        <button className="on" onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].weight = String((Number(ss[j].weight) || 0) + 5); })}>+5</button>
                      </span></div>
                    <div className="ck-spot-row"><span>Prescribed {timed ? "seconds" : "reps"}: <b className="num">{s?.target ?? 0}</b></span>
                      <span className="row" style={{ gap: 6 }}>
                        <button onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].target = Math.max(1, ss[j].target - 1); })}>−1</button>
                        <button className="on" onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].target += 1; })}>+1</button>
                      </span></div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}


      {warmView ? (
        <section className="card ck-ex ck-warm" aria-label="Warm-up">
          <span className="ck-head">Warm-up · first</span>
          <h2 className="ck-name-h">Start on a machine?</h2>
          <span className="small muted">See what&apos;s free and use its own timer, then check it off. Nothing free? The moves below warm you up just as well.</span>
          <div className="chips">
            {MACHINES.map((m) => <button key={m} className={`chip ${machine === m ? "on" : ""}`} onClick={() => setMachine(machine === m ? null : m)}>{m}</button>)}
          </div>
          {machine && (
            <div className="chips">
              {[5, 10, 15].map((min) => (
                <button key={min} className="chip" onClick={() => { setWarm((all) => [{ uid: uid(), name: machine, details: `${min} min · on the machine's timer`, where: "warmup", done: false }, ...all]); setMachine(null); }}>+ {min} min</button>
              ))}
            </div>
          )}
          <div className="ck-warm-list">
            {warm.map((x) => (
              <button key={x.uid} className={`ck-warm-row ${x.done ? "done" : ""}`} aria-pressed={x.done} onClick={() => setWarm((all) => all.map((y) => (y.uid === x.uid ? { ...y, done: !y.done, skipped: undefined } : y)))}>
                <span className="grow"><b>{x.name}</b>{x.details && <small>{x.details}</small>}</span>
                <span className={`ck-check ${x.done ? "on" : ""}`} aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
              </button>
            ))}
          </div>
          <button className="btn primary block" onClick={() => setWarmView(false)}>{warm.every((x) => x.done) ? "Warmed up. Let's go" : "On to the workout"}</button>
          <button className="link small" style={{ alignSelf: "center" }} onClick={() => { setWarm((all) => all.map((y) => (y.where === "warmup" && !y.done ? { ...y, skipped: true } : y))); setWarmView(false); }}>Skip the warm-up</button>
        </section>
      ) : (
      <section className="card ck-ex" aria-label={e.name}
        // Swipe left on the move to swap it for a similar one (owner, Dec 12). The Swap button does the same.
        onTouchStart={(ev) => { const t = ev.touches[0]; setSwipe({ x: t.clientX, y: t.clientY }); }}
        onTouchEnd={(ev) => { const t = ev.changedTouches[0]; if (swipe && swipe.x - t.clientX > 70 && Math.abs(t.clientY - swipe.y) < 40) { onSwap(e.uid); try { localStorage.setItem("giddit:swiped", "1"); } catch {} } setSwipe(null); }}>
        {/* Room to breathe (owner, Dec 12): the label gets its own line with Swap; the small tools sit by the sets line. */}
        <div className="between" style={{ alignItems: "center", gap: 10 }}>
          <span className="ck-head">{head}</span>
            <button className="ck-swap" onClick={() => onSwap(e.uid)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9h14l-3-3M20 15H6l3 3" /></svg>Swap
            </button>
        </div>
        <h2 className="ck-name-h">{e.name}</h2>
        {i === 0 && !swiped && <span className="small faint">Tip: swipe left on a move to swap it.</span>}
        <div className="between" style={{ alignItems: "center", gap: 10 }}>
          <span className="ck-scheme num">{scheme}{lastSet ? ` · Last: ${lastSet.weight ? `${lastSet.weight} lb × ` : ""}${lastSet.target}${timed ? "s" : ""}` : ""}</span>
          <span className="row" style={{ gap: 6, flex: "none" }}>
              {wants(d, "photos") && <CameraButton owner={{ where: "workout", workoutId: w.id, date: w.date }} className="ck-ic" />}
              {!timer && <button className="ck-ic" onClick={() => setTimer(timed && nextOpen >= 0 ? countDown(e.sets[nextOpen].target, `Go · ${e.name}`) : countDown(e.rest || 90, `Rest · ${e.name}`))} aria-label={timed ? "Start the timer for this set" : "Start a rest timer"}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2M10 2.5h4" /></svg></button>}
              <button className="ck-ic" aria-label="How to do it" aria-expanded={info} onClick={() => setInfo(!info)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" strokeLinecap="round" /></svg>
              </button>
          </span>
        </div>

        <div className="ck-sets">
          {timer && restRow}
          {e.sets.map((s, k) => {
            const ps = side === "partner" && pSets ? pSets[k] : null;
            const row = ps ?? s;
            const wNum = Number(row.weight) || 0;
            const body = !row.weight && !(lastSet?.weight) && /bodyweight|band/i.test(e.equipment);
            const shown = row.weight || lastW(k) || (k > 0 ? e.sets[k - 1]?.weight ?? "" : "");
            const upd = (fn: (x: SetEntry) => void) => (ps ? setPartner(b.uid, e.uid, e.sets, (ss) => { if (ss[k]) fn(ss[k]); }) : setEx(e.uid, (x) => { if (x.sets[k]) fn(x.sets[k]); }));
            return (
              <div key={k} className={`ck-set ${row.done ? "done" : ""}`}>
                <span className="ck-s num">S{k + 1}</span>
                {body ? <span className="ck-step body">Body</span> : (
                  <span className="ck-step">
                    <button aria-label={`Set ${k + 1}: ${step(e)} lb less`} onClick={() => upd((x) => { x.weight = String(Math.max(0, (Number(x.weight || shown) || 0) - step(e))); })}>−</button>
                    {isBarbell(e) && !ps
                      ? <button className="ck-val u num" onClick={() => setPlateFor(plateFor === k ? null : k)} aria-label={`Plates for ${shown || 0} lb`}>{shown || 0}<small> lb</small></button>
                      : <span className="ck-val num">{shown || 0}<small> lb</small></span>}
                    <button aria-label={`Set ${k + 1}: ${step(e)} lb more`} onClick={() => upd((x) => { x.weight = String((Number(x.weight || shown) || 0) + step(e)); })}>+</button>
                  </span>
                )}
                <span className="ck-step">
                  <button aria-label={`Set ${k + 1}: one ${timed ? "second" : "rep"} less`} onClick={() => upd((x) => { x.target = Math.max(1, x.target - (timed ? 5 : 1)); })}>−</button>
                  <span className="ck-val num">{row.target}<small>{timed ? "s" : " rep"}</small></span>
                  <button aria-label={`Set ${k + 1}: one ${timed ? "second" : "rep"} more`} onClick={() => upd((x) => { x.target += timed ? 5 : 1; })}>+</button>
                </span>
                <button className={`ck-check ${row.done ? "on" : ""}`} aria-label={`Set ${k + 1} ${row.done ? "done, tap to undo" : "done"}`} aria-pressed={row.done}
                  onClick={() => {
                    if (ps) { upd((x) => { x.done = !x.done; if (!x.weight && shown) x.weight = shown; }); return; }
                    if (!s.weight && shown && !s.done) setEx(e.uid, (x) => { x.sets[k].weight = shown; });
                    toggleSet(e.uid, k);
                  }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </button>
                {plateFor === k && <div className="ck-plates"><Plates total={wNum || Number(shown) || 45} /></div>}
              </div>
            );
          })}
        </div>
        {/* Sets you can take away too (owner, Dec 15): − drops the last set you haven't done, down to one. Only the
            sets you check off are logged, so doing fewer is always fine. */}
        <div className="ck-addrow">
          <button className="ck-add" disabled={e.sets.length <= 1 || !e.sets.some((s) => !s.done)} aria-label="Remove a set"
            onClick={() => setEx(e.uid, (x) => { let j = -1; x.sets.forEach((s, k) => { if (!s.done) j = k; }); if (j >= 0 && x.sets.length > 1) x.sets.splice(j, 1); })}>− Remove Set</button>
          <button className="ck-add" onClick={() => setEx(e.uid, (x) => { const l = x.sets[x.sets.length - 1]; x.sets.push({ done: false, target: l?.target ?? 10, weight: l?.weight ?? "" }); })}>+ Add Set</button>
        </div>
        {i < list.length - 1 && <button className="ck-upnext" onClick={() => setI(i + 1)}><span className="small muted">Up next</span> <b>{list[i + 1].e.name}</b> ›</button>}
        <div className="ck-nav">
          <button disabled={i === 0} onClick={() => setI(i - 1)}>Prev</button>
          <button disabled={i >= list.length - 1} onClick={() => setI(i + 1)}>Next</button>
        </div>
      </section>
      )}
      {!warmView && warm.length > 0 && i === 0 && <button className="link small" style={{ alignSelf: "center" }} onClick={() => setWarmView(true)}>‹ Back to the warm-up</button>}
      <button className="link small" style={{ alignSelf: "center" }} onClick={onList}>See all exercises ›</button>
      {info && <HowToSheet d={d} list={list.map((x) => ({ name: x.e.name, id: x.e.exerciseId, part: w.blocks.indexOf(x.b) + 1, area: x.b.part }))} at={i} onClose={() => setInfo(false)} />}
    </div>
  );
}

/** ⓘ during a workout (owner, Dec 15: "way too much going on"): just how to do it and a YouTube button, a back
 *  button to the workout, and the other moves in this workout to hop to. Nothing else. */
function steps(d: Data, name: string, id: string) {
  const h = howtoFor(name);
  const ex = allExercises(d).find((x) => x.id === id);
  return { h, steps: (ex?.steps?.length ? ex.steps : h?.steps) ?? [] };
}

function HowToSheet({ d, list, at, onClose }: { d: Data; list: { name: string; id: string; part: number; area: string }[]; at: number; onClose: () => void }) {
  // Info only (owner, Dec 15): tapping another move shows its how-to right here; Back returns to the workout where
  // you left off. Steps show the first 3, then View more.
  const [view, setView] = useState(at);
  const [more, setMore] = useState(false);
  const cur = list[view] ?? list[at];
  const { h, steps: st } = steps(d, cur.name, cur.id);
  const shown = more ? st : st.slice(0, 3);
  const parts = [...new Set(list.filter((_, k) => k !== view).map((x) => x.part))];
  const pick = (k: number) => { setView(k); setMore(false); document.querySelector(".howto-sheet")?.scrollTo({ top: 0, behavior: "smooth" }); };
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet howto-sheet" role="dialog" aria-modal="true" aria-label={`How to do ${cur.name}`} onClick={(ev) => ev.stopPropagation()}>
        <button className="link howto-back" onClick={onClose}>‹ Back to the workout</button>
        <span className="small muted">{view === at ? "You're on this one" : `Part ${cur.part} · ${cur.area}`}</span>
        <h2 className="title" style={{ fontSize: 24, margin: 0 }}>{cur.name}</h2>
        <div className="howto-tabs">
          <span className="howto-tab on">How to do it</span>
          <a className="howto-tab yt" href={videoUrl(cur.name, h)} target="_blank" rel="noopener noreferrer">▶ YouTube</a>
        </div>
        {st.length === 0 && <span className="small muted">No written steps for this one yet. The video shows how it&apos;s done.</span>}
        {shown.map((t, k) => (
          <div key={k} className="row" style={{ alignItems: "flex-start" }}><span className="step-n">{k + 1}</span><span style={{ color: "var(--text-2)" }}>{t}</span></div>
        ))}
        {st.length > 3 && <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setMore(!more)}>{more ? "Show less" : `View more (${st.length - 3})`}</button>}
        {more && (h?.feel || h?.avoid) && (
          <div className="stack-sm" style={{ gap: 6 }}>
            {h?.feel && <span className="small"><b className="accent">Feel it in:</b> {h.feel}</span>}
            {h?.avoid && <span className="small"><b style={{ color: "var(--warn)" }}>Avoid:</b> {h.avoid}</span>}
          </div>
        )}
        <div className="howto-list">
          <span className="label">Other moves in this workout</span>
          {parts.map((pn) => (
            <div key={pn} className="howto-part">
              <span className="howto-part-name">Part {pn} · {list.find((x) => x.part === pn)!.area}</span>
              {list.map((x, k) => x.part !== pn || k === view ? null : (
                <div key={k} className="howto-item">
                  <button className="howto-row" onClick={() => pick(k)}>
                    <span className="grow">{x.name}{k === at && <span className="small muted"> · you&apos;re on this one</span>}</span><span className="muted" aria-hidden>›</span>
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
