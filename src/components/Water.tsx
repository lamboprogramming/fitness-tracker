"use client";

import { nowHM } from "@/lib/dates";
import { blankEntry } from "@/lib/journal";
import { uid, update } from "@/lib/store";
import { waterOz } from "./DayLog";
import { XIcon } from "./Icons";

/** Set today's water to an exact number, keeping the log of when you drank (trims the newest first). */
export function setWaterTo(date: string, to: number) {
  update((x) => {
    const j = (x.journal[date] ??= blankEntry(date));
    let log = [...(j.waterLog ?? [])];
    let diff = Math.max(0, to) - waterOz(j);
    while (diff < 0 && log.length) { const last = log[log.length - 1]; if (last.oz <= -diff) { diff += last.oz; log = log.slice(0, -1); } else { log[log.length - 1] = { ...last, oz: last.oz + diff }; diff = 0; } }
    if (diff > 0) log = [...log, { uid: uid(), oz: diff, time: nowHM() }];
    j.waterOz = Math.max(0, to); j.waterLog = log; j.updatedAt = Date.now();
  });
}

/** +8 oz (or any amount), logged with the time. */
export function addWater(date: string, oz = 8) {
  update((x) => {
    const j = (x.journal[date] ??= blankEntry(date));
    j.waterOz = waterOz(j) + oz;
    j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz, time: nowHM() }];
    j.updatedAt = Date.now();
  });
}

export function CountSheet({ title, value, step, unit, onChange, onClose }: { title: string; value: number; step: number; unit: string; onChange: (v: number) => void; onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(ev) => ev.stopPropagation()}>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>{title}</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        <div className="count-row">
          <button className="count-btn" aria-label={`${step} ${unit} less`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - step))}>−</button>
          <b className="num count-val">{value} <small>{unit}</small></b>
          <button className="count-btn" aria-label={`${step} ${unit} more`} onClick={() => onChange(value + step)}>+</button>
        </div>
        <button className="btn primary block" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
