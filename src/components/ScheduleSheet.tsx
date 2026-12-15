"use client";

// Put it on the calendar (owner, Dec 15): ONE day, any day. Picking Wednesday on a Monday books Wednesday only.
// Several days or weeks is Extend ("Want to extend?"), its own action, so the two never mix.
import { createPortal } from "react-dom";
import { useState } from "react";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { XIcon } from "./Icons";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayOf = (k: string) => new Date(`${k}T12:00:00`);

export function ScheduleSheet({ name, onPick, onClose }: { name: string; onPick: (date: string) => void; onClose: () => void }) {
  const today = todayKey();
  const [day, setDay] = useState(today);
  const [other, setOther] = useState(false);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Add to calendar" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>Add to calendar</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        <span className="small muted">Pick one day for {name}. To do it on several days, use Extend.</span>
        <div className="day-pick sched-pick" role="radiogroup" aria-label="Day">
          {days.map((k) => (
            <button key={k} role="radio" aria-checked={day === k} className={day === k ? "on" : ""} onClick={() => setDay(k)}>
              <span className="dp-l">{k === today ? "Today" : DAY[dayOf(k).getDay()]}</span>
              <span className="dp-n">{dayOf(k).getDate()}</span>
            </button>
          ))}
        </div>
        {other
          ? <input className="input" type="date" min={today} defaultValue={day} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Pick any date" />
          : <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setOther(true)}>Another date…</button>}
        <button className="btn primary block" onClick={() => onPick(day)}>Put it on {day === today ? "today" : shortDate(day)}</button>
      </div>
    </div>,
    document.body,
  );
}
