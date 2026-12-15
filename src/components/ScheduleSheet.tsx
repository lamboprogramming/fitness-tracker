"use client";

// Put it on the calendar (owner, Dec 15). One day by default; "Several days" lets you tap any number of days and
// repeat them every week for 2 weeks up to 3 months (Extend's quick picks, in the same sheet).
import { createPortal } from "react-dom";
import { useState } from "react";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { XIcon } from "./Icons";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayOf = (k: string) => new Date(`${k}T12:00:00`);
const WEEKS: [number, string][] = [[1, "Once"], [2, "2 wks"], [4, "1 mo"], [13, "3 mo"]];

/** Every date: the days you tapped, then the same weekdays for `weeks` weeks. */
export function spreadDays(days: string[], weeks: number): string[] {
  const out = new Set<string>();
  for (const k of days) for (let w = 0; w < weeks; w++) out.add(addDays(k, w * 7));
  return [...out].sort();
}

/** `more` = the other days when several are picked (the first day is `day`). */
export function ScheduleSheet({ name, onPick, onClose }: { name: string; onPick: (day: string, more: string[]) => void; onClose: () => void }) {
  const today = todayKey();
  const [many, setMany] = useState(false);
  const [day, setDay] = useState(today);
  const [picked, setPicked] = useState<string[]>([]);
  const [weeks, setWeeks] = useState(1);
  const [other, setOther] = useState(false);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const all = spreadDays(picked, weeks);
  const tap = (k: string) => (many ? setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k])) : setDay(k));
  const isOn = (k: string) => (many ? picked.includes(k) : day === k);
  const go = () => (many ? all.length && onPick(all[0], all.slice(1)) : onPick(day, []));
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Add to calendar" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>Add to calendar</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        <div className="seg sched-mode" role="tablist" aria-label={`Days for ${name}`}>
          <button role="tab" aria-selected={!many} className={!many ? "on" : ""} onClick={() => setMany(false)}>One day</button>
          <button role="tab" aria-selected={many} className={many ? "on" : ""} onClick={() => { setMany(true); if (!picked.length) setPicked([day]); }}>Several days</button>
        </div>
        <div className="day-pick sched-pick" role="group" aria-label="Days">
          {days.map((k) => (
            <button key={k} role={many ? "checkbox" : "radio"} aria-checked={isOn(k)} className={isOn(k) ? "on" : ""} onClick={() => tap(k)}>
              <span className="dp-l">{k === today ? "Today" : DAY[dayOf(k).getDay()]}</span>
              <span className="dp-n">{dayOf(k).getDate()}</span>
            </button>
          ))}
        </div>
        {many && (
          <div className="chip-row sched-weeks" role="radiogroup" aria-label="Repeat every week">
            <span className="small muted">🔁</span>
            {WEEKS.map(([n, l]) => <button key={n} role="radio" aria-checked={weeks === n} className={`chip ${weeks === n ? "on" : ""}`} onClick={() => setWeeks(n)}>{l}</button>)}
          </div>
        )}
        {!many && (other
          ? <input className="input" type="date" min={today} defaultValue={day} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Pick any date" />
          : <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setOther(true)}>More dates</button>)}
        <button className="btn primary block" disabled={many && !all.length} onClick={go}>
          {many ? (all.length ? `Put it on ${all.length} day${all.length === 1 ? "" : "s"}` : "Tap the days") : `Put it on ${day === today ? "today" : shortDate(day)}`}
        </button>
      </div>
    </div>,
    document.body,
  );
}
