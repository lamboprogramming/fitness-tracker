"use client";

// Food (owner, Dec 12: "a section dedicated to meal prepping and food tracking that's not overwhelming"): one day at a
// time. Calories remaining and macros, Scan / Search / Ask, the diary by meal, water, and your meal plan.
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { DateBar } from "@/components/JournalFuel";
import { CaloriesLeft, DiaryCards, mealNow } from "@/components/food/FoodBits";
import { MealPlanCard } from "@/components/HomeToday";
import { openAssistant, Sparkle } from "@/components/Assistant";
import { BarcodeIcon, SearchIcon } from "@/components/Icons";
import { waterOz } from "@/components/DayLog";
import { blankEntry } from "@/lib/journal";
import { update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

export default function FoodPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const date = useSearchParams().get("date") || todayKey();
  const q = date !== todayKey() ? `&date=${date}` : "";
  const oz = waterOz(d.journal[date]);
  const goal = d.waterGoal ?? 100;
  const addWater = () => update((x) => {
    const j = (x.journal[date] ??= blankEntry(date));
    j.waterOz = waterOz(j) + 8; j.updatedAt = Date.now();
  });
  return (
    <>
      <AppHeader d={d} />
      <div className="between">
        <h1 className="title">Food</h1>
        <div className="row" style={{ gap: 8 }}>
          <Link className="pill-link" href="/food/plan">Meal plan</Link>
          <Link className="pill-link" href="/food/goals">Goals</Link>
        </div>
      </div>
      <DateBar date={date} base="/food" />
      <CaloriesLeft d={d} date={date} />
      <div className="food-actions">
        <Link href={`/food/add?scan=1&meal=${mealNow()}${q}`} className="fa-btn hot"><BarcodeIcon size={22} /><b>Scan</b></Link>
        <Link href={`/food/add?meal=${mealNow()}${q}`} className="fa-btn"><SearchIcon size={22} /><b>Search</b></Link>
        <button className="fa-btn" onClick={() => openAssistant("Log this for me: ")}><Sparkle size={22} /><b>Tell AI</b></button>
      </div>
      <DiaryCards d={d} date={date} />
      <section className="card water-row">
        <span className="dc-ic" aria-hidden>💧</span>
        <span className="grow"><b>Water</b><span className="small muted num" style={{ display: "block" }}>{oz} / {goal} oz</span></span>
        <button className="btn small" onClick={addWater}>+8 oz</button>
      </section>
      {d.mealPlan ? <MealPlanCard d={d} /> : (
        <section className="card plan-empty">
          <span className="sec-label">Meal prep</span>
          <b>Plan your meals for the week</b>
          <span className="small muted">Build it yourself, or have GIDDIT build one from your goal. You can change anything after.</span>
          <div className="row" style={{ gap: 8 }}>
            <Link className="btn small primary grow" href="/food/plan?new=1">Build my own</Link>
            <button className="btn small grow" onClick={() => openAssistant("Build me a meal plan: ")}>Ask GIDDIT</button>
          </div>
        </section>
      )}
    </>
  );
}
