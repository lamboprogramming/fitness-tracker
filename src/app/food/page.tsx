"use client";

// Nutrition (owner, Dec 12; was Food): one day at a time, every part its own section that folds to a one-line summary
// and opens on tap, still editable when closed where it matters (water fills with one tap). Logging is one button:
// say it or type it and the numbers come from a food database (QuickLog), or scan a barcode.
import Link from "next/link";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { DateBar } from "@/components/JournalFuel";
import { CaloriesLeft, DiaryCards, mealNow } from "@/components/food/FoodBits";
import { QuickLog } from "@/components/food/QuickLog";
import { MealPlanCard } from "@/components/HomeToday";
import { openAssistant } from "@/components/Assistant";
import { BarcodeIcon, ChevronDown, SearchIcon } from "@/components/Icons";
import { waterOz } from "@/components/DayLog";
import { blankEntry } from "@/lib/journal";
import { totals } from "@/lib/food";
import { targets } from "@/lib/nutrition";
import { update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

export default function NutritionPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

const FOLD_KEY = "giddit:nutrition-open";
function useFolds() {
  const [open, setOpen] = useState<Record<string, boolean>>({ food: true });
  useEffect(() => { try { const s = localStorage.getItem(FOLD_KEY); if (s) setOpen(JSON.parse(s)); } catch { /* private mode */ } }, []);
  const toggle = (k: string) => setOpen((o) => { const n = { ...o, [k]: !o[k] }; try { localStorage.setItem(FOLD_KEY, JSON.stringify(n)); } catch { /* full */ } return n; });
  return { open, toggle };
}

function Fold({ id, icon, title, summary, open, onToggle, right, children }: { id: string; icon: string; title: string; summary: ReactNode; open: boolean; onToggle: () => void; right?: ReactNode; children: ReactNode }) {
  return (
    <section className={`fold ${open ? "open" : ""}`} aria-labelledby={`fold-${id}`}>
      <div className="fold-head">
        <button className="fold-btn" onClick={onToggle} aria-expanded={open} id={`fold-${id}`}>
          <span className="fold-ic" aria-hidden>{icon}</span>
          <span className="grow"><b>{title}</b><span className="small muted">{summary}</span></span>
          <span className="fold-chev"><ChevronDown size={18} /></span>
        </button>
        {right}
      </div>
      {open && <div className="fold-body">{children}</div>}
    </section>
  );
}

function Body({ d }: { d: Data }) {
  const date = useSearchParams().get("date") || todayKey();
  const q = date !== todayKey() ? `&date=${date}` : "";
  const { open, toggle } = useFolds();
  const [logging, setLogging] = useState<null | "say" | "type">(null);
  const meals = (d.journal[date]?.meals ?? []).filter((m) => m.text.trim());
  const t = totals(meals);
  const g = targets(d);
  const oz = waterOz(d.journal[date]);
  const wGoal = d.waterGoal ?? 100;
  const water = (n: number) => update((x) => { const j = (x.journal[date] ??= blankEntry(date)); j.waterOz = Math.max(0, waterOz(j) + n); j.updatedAt = Date.now(); });
  const plan = d.mealPlan;
  const planKcal = plan ? plan.meals.reduce((s, m) => s + m.kcal, 0) : 0;

  return (
    <>
      <AppHeader d={d} />
      <h1 className="title">Nutrition</h1>
      <DateBar date={date} base="/food" />

      {/* One way to log: say it or type it; numbers come from food databases. Scan for packaged food. */}
      <section className="log-hero">
        <button className="lh-say" onClick={() => setLogging("say")}>
          <span className="lh-mic" aria-hidden><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg></span>
          <span className="grow"><b>Log food</b><span className="small">Say it: &ldquo;2 eggs and a cup of rice&rdquo;</span></span>
        </button>
        <div className="lh-row">
          <button className="lh-btn" onClick={() => setLogging("type")}>Type it</button>
          <Link className="lh-btn" href={`/food/add?scan=1&meal=${mealNow()}${q}`}><BarcodeIcon size={18} /> Scan</Link>
          <Link className="lh-btn" href={`/food/add?meal=${mealNow()}${q}`}><SearchIcon size={18} /> Search</Link>
        </div>
      </section>

      <Fold id="cal" icon="🔥" title="Calories & macros" open={!!open.cal} onToggle={() => toggle("cal")}
        summary={<>{Math.max(0, g.kcal - t.kcal).toLocaleString()} cal left · protein {Math.round(t.protein)}/{g.protein} g</>}>
        <CaloriesLeft d={d} date={date} />
      </Fold>

      <Fold id="food" icon="🍽️" title="Today's food" open={!!open.food} onToggle={() => toggle("food")}
        summary={meals.length ? `${meals.length} logged · ${Math.round(t.kcal).toLocaleString()} cal` : "Nothing logged yet"}>
        <DiaryCards d={d} date={date} />
      </Fold>

      <Fold id="water" icon="💧" title="Water" open={!!open.water} onToggle={() => toggle("water")}
        summary={<span className="water-mini"><span className="wm-track"><i style={{ width: `${Math.min(100, (oz / wGoal) * 100)}%` }} /></span><em>{oz} / {wGoal} oz</em></span>}
        right={<button className="btn small primary" onClick={() => water(8)} aria-label="Add 8 ounces of water">+8 oz</button>}>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn small" onClick={() => water(-8)}>−8 oz</button>
          <button className="btn small" onClick={() => water(16)}>+16 oz</button>
          <button className="btn small" onClick={() => water(32)}>+32 oz</button>
          <label className="row small muted" style={{ gap: 6, marginLeft: "auto" }}>Goal
            <input className="input sm" style={{ width: 70 }} inputMode="numeric" value={wGoal} onChange={(e) => { const v = Number(e.target.value); update((x) => { x.waterGoal = v > 0 ? v : undefined; }); }} />oz
          </label>
        </div>
      </Fold>

      <Fold id="plan" icon="🥗" title="Meal plan" open={!!open.plan} onToggle={() => toggle("plan")}
        summary={plan ? `${plan.name ?? `${plan.days}-day meal prep`} · ${plan.days} days · ${planKcal.toLocaleString()} cal a day` : "No plan yet"}
        right={<Link className="btn small" href={plan ? "/food/plan" : "/food/plan?new=1"}>{plan ? "Open" : "Build"}</Link>}>
        {plan ? <MealPlanCard d={d} /> : (
          <div className="stack-sm">
            <span className="small muted">Build it yourself, or have Git build one from your goal with real food numbers. You can change anything after.</span>
            <div className="row" style={{ gap: 8 }}>
              <Link className="btn small primary grow" href="/food/plan?new=1">Build my own</Link>
              <button className="btn small grow" onClick={() => openAssistant("Build me a meal plan: ")}>Ask Git</button>
            </div>
          </div>
        )}
      </Fold>

      <Link className="link small" style={{ alignSelf: "center" }} href="/food/goals">Change my goal and targets ›</Link>

      {logging && <QuickLog date={date} listen={logging === "say"} onClose={() => setLogging(null)} />}
    </>
  );
}
