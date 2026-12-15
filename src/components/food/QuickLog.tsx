"use client";

// Log food by talking or typing (owner, Dec 12): "2 eggs and a cup of rice" → each food with its calories and macros
// filled in from a food database, the source shown, every number editable. Anything the databases don't have is
// marked "not found" with Search and Enter numbers, never a made-up number.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getRecognition, type Recognition } from "../MicButton";
import { XIcon } from "../Icons";
import { MEAL_OPTIONS, logFood, mealNow } from "./FoodBits";
import { resolveAll, type Resolved } from "@/lib/foodLookup";
import { macroCheck } from "@/lib/nutrition";
import { scaleMicros } from "@/lib/micros";
import { MicrosFold } from "./Micros";
import type { MealCategory, SavedFood } from "@/lib/types";
import { useData } from "@/lib/store";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { copyGroup, logWhole, recentGroups } from "@/lib/dayMeals";
import { mealsOf, perServing } from "@/lib/meals";
import { mealPicks, type MealPick } from "@/lib/mealPicks";
import { BarcodeIcon } from "../Icons";

type Row = { key: number; label: string; source: string | null; food: SavedFood | null; servings: number };

// One sheet for food (owner, Dec 15: "simple is best and I don't want ppl … typing each and every food"): When (today,
// tomorrow or any day: a future day goes in as planned), which meal, your meals again in one tap, Giddit's 2 picks,
// then type, say or scan only if it's something new.
export function QuickLog({ date: start, onClose, listen = false, initialText = "", meal }: { date: string; onClose: () => void; listen?: boolean; initialText?: string; meal?: MealCategory }) {
  const d = useData();
  const today = todayKey();
  const [date, setDate] = useState(start);
  const [other, setOther] = useState(start !== today && start !== addDays(today, 1));
  const [text, setText] = useState(initialText);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [cat, setCat] = useState<MealCategory>(meal ?? mealNow());
  const [hearing, setHearing] = useState(false);
  const rec = useRef<Recognition | null>(null);

  const look = async (t = text) => {
    if (!t.trim()) return;
    setBusy(true);
    const res: Resolved[] = await resolveAll(t);
    setRows(res.map((r, i) => ({ key: i, label: r.item.raw, source: r.source, food: r.food, servings: r.servings || 1 })));
    setBusy(false);
  };

  const talk = () => {
    if (hearing) { rec.current?.stop(); return; }
    const R = getRecognition();
    if (!R) return;
    const r = new R();
    r.lang = navigator.language || "en-US"; r.continuous = false; r.interimResults = false;
    let heard = "";
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) heard += ` ${e.results[i][0].transcript}`; };
    r.onend = () => { setHearing(false); if (heard.trim()) { const t = `${text} ${heard}`.trim(); setText(t); void look(t); } };
    r.onerror = () => setHearing(false);
    rec.current = r; setHearing(true); r.start();
  };
  useEffect(() => { if (listen) talk(); else if (initialText) void look(initialText); return () => rec.current?.stop(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const set = (k: number, fn: (r: Row) => Row) => setRows((rs) => rs?.map((r) => (r.key === k ? fn(r) : r)) ?? null);
  const ready = rows?.filter((r) => r.food) ?? [];
  const total = ready.reduce((s, r) => s + r.food!.kcal * r.servings, 0);
  const later = date > today;
  const save = () => { for (const r of ready) logFood(r.food!, r.servings, cat, [date], r.label); onClose(); };
  // One tap: a meal you had or saved goes straight onto the day.
  const again = d ? [
    ...mealsOf(d).filter((m) => m.kcal > 0).slice(0, 4).map((m) => ({ key: `s${m.id}`, name: m.name, kcal: perServing(m).kcal, go: () => logWhole(date, cat, m.name, { ...perServing(m), micros: m.micros && m.makes > 1 ? undefined : m.micros }, "Your meal · USDA / Open Food Facts", m.items) })),
    ...recentGroups(d, today).filter((g) => g.date !== date).map((g) => ({ key: `r${g.date}${g.cat}`, name: g.text, kcal: g.kcal, go: () => copyGroup(g, cat, [date]) })),
  ] : [];
  const picks = d && !initialText ? mealPicks(d, date, cat) : [];
  // Not twice: a meal Giddit recommends isn't in Again as well.
  const againShown = again.filter((a) => !picks.some((p) => p.name.toLowerCase() === a.name.toLowerCase())).slice(0, 8);
  const usePick = (p: MealPick) => {
    if (p.meal) { logWhole(date, cat, p.meal.name, { ...perServing(p.meal) }, "Your meal · USDA / Open Food Facts", p.meal.items); onClose(); return; }
    if (p.group) { copyGroup(p.group, cat, [date]); onClose(); return; }
    const t = p.items.split("\n").join(", ");
    setText(t); void look(t);
  };
  // 4/4/9 check (accuracy, Dec 12): rows whose numbers don't add up must be ticked before logging.
  const [sure, setSure] = useState<number[]>([]);
  const flagged = ready.filter((r) => macroCheck(r.food!, r.servings) && !sure.includes(r.key));

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet quick-log" role="dialog" aria-modal="true" aria-label="Log food" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>{later ? "Plan food" : "Log food"}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        <div className="ql-when">
          <div className="seg" role="group" aria-label="When">
            <button className={date === today && !other ? "on" : ""} aria-pressed={date === today && !other} onClick={() => { setOther(false); setDate(today); }}>Today</button>
            <button className={date === addDays(today, 1) && !other ? "on" : ""} aria-pressed={date === addDays(today, 1) && !other} onClick={() => { setOther(false); setDate(addDays(today, 1)); }}>Tomorrow</button>
            <button className={other ? "on" : ""} aria-pressed={other} onClick={() => setOther(true)}>{other ? shortDate(date) : "Other day"}</button>
          </div>
          {other && <input className="input sm" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Pick a day" />}
        </div>
        <div className="seg full" role="group" aria-label="Meal">
          {MEAL_OPTIONS.map(([k, l]) => <button key={k} className={cat === k ? "on" : ""} aria-pressed={cat === k} onClick={() => setCat(k)}>{l}</button>)}
        </div>
        {!rows && againShown.length > 0 && (
          <div className="stack-xs">
            <span className="label">Again · one tap</span>
            <div className="chips nowrap ql-again">
              {againShown.map((a) => <button key={a.key} className="chip" onClick={() => { a.go(); onClose(); }}><span className="qa-name">{a.name}</span><small className="num muted">{a.kcal} cal</small></button>)}
            </div>
          </div>
        )}
        {!rows && picks.length > 0 && (
          <div className="ql-picks">
            <span className="label"><b className="accent">Giddit recommends</b></span>
            {picks.map((p) => (
              <button key={p.key} className="ql-pick" onClick={() => usePick(p)}>
                <span className="grow" style={{ minWidth: 0 }}><b>{p.name}</b><small className="muted">{p.why}</small></span>
                <span className="small num">{p.n ? `${p.n.kcal} cal` : "Look up ›"}</span>
              </button>
            ))}
          </div>
        )}
        <div className="ql-input">
          <textarea className="textarea" rows={2} placeholder="2 eggs, 1 cup rice and 6 oz chicken" value={text} onChange={(e) => setText(e.target.value)} />
          {getRecognition() && (
            <button className={`ql-mic ${hearing ? "on" : ""}`} aria-label={hearing ? "Stop listening" : "Say it"} aria-pressed={hearing} onClick={talk}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
            </button>
          )}
        </div>
        {hearing && <span className="small accent">Listening… say each food and how much.</span>}
        <div className="row" style={{ gap: 8 }}>
          <button className="btn primary grow" disabled={!text.trim() || busy} onClick={() => look()}>{busy ? "Looking up real numbers…" : rows ? "Look up again" : "Fill in the numbers"}</button>
          <Link className="btn" href={`/food/add?scan=1&meal=${cat}${date !== today ? `&date=${date}` : ""}`} aria-label="Scan a barcode"><BarcodeIcon size={18} /> Scan</Link>
        </div>

        {rows && (
          <div className="ql-rows">
            {rows.map((r) => r.food ? (
              <div key={r.key} className="ql-row">
                <div className="between" style={{ alignItems: "flex-start" }}>
                  <span><b>{r.food.brand ? `${r.food.brand} ` : ""}{r.food.name}</b><span className="small muted" style={{ display: "block" }}>{+r.servings.toFixed(2)} × {r.food.serving} · {r.source}</span></span>
                  <button className="icon-btn sm plain" aria-label={`Remove ${r.food.name}`} onClick={() => setRows((rs) => rs?.filter((x) => x.key !== r.key) ?? null)}><XIcon size={16} /></button>
                </div>
                <div className="ql-nums">
                  <label><span>Servings</span><input className="input sm" inputMode="decimal" value={r.servings} onChange={(e) => set(r.key, (x) => ({ ...x, servings: Number(e.target.value) || 0 }))} /></label>
                  {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
                    <label key={k}><span>{k === "kcal" ? "Cal" : k[0].toUpperCase() + k.slice(1)}</span>
                      <input className="input sm" inputMode="numeric" value={Math.round(r.food![k] * r.servings)} onChange={(e) => set(r.key, (x) => ({ ...x, source: "You entered", food: { ...x.food!, src: "You entered", [k]: (Number(e.target.value) || 0) / (x.servings || 1) } }))} />
                    </label>
                  ))}
                </div>
                <MicrosFold m={scaleMicros(r.food.micros, r.servings)} />
                {macroCheck(r.food, r.servings) && (
                  <label className="macro-warn"><input type="checkbox" checked={sure.includes(r.key)} onChange={(e) => setSure((xs) => (e.target.checked ? [...xs, r.key] : xs.filter((x) => x !== r.key)))} /><span><b>Double-check</b> {macroCheck(r.food, r.servings)} Tick if it&apos;s right.</span></label>
                )}
              </div>
            ) : (
              <div key={r.key} className="ql-row miss">
                <b>“{r.label}”</b>
                <span className="small muted">Not found in the food databases, so no numbers were filled in.</span>
                <div className="row" style={{ gap: 8 }}>
                  <Link className="btn small" href={`/food/add?meal=${cat}&q=${encodeURIComponent(r.label)}`}>Search it</Link>
                  <button className="btn small" onClick={() => set(r.key, (x) => ({ ...x, food: { name: x.label, serving: "1 serving", kcal: 0, protein: 0, carbs: 0, fat: 0, src: "You entered" }, source: "You entered", servings: 1 }))}>Enter numbers</button>
                </div>
              </div>
            ))}
            <button className="btn primary block big" disabled={!ready.length || flagged.length > 0} onClick={save}>{later ? "Plan" : "Log"} {ready.length} food{ready.length === 1 ? "" : "s"}{later ? ` for ${date === addDays(today, 1) ? "tomorrow" : shortDate(date)}` : ""} · {Math.round(total)} cal</button>
            <span className="small faint">Numbers from USDA and Open Food Facts. Change any of them before you log.</span>
          </div>
        )}
      </div>
    </div>
  );
}
