"use client";

// Food goals (owner, Dec 12: "how much to eat if I'm trying to get the gains or lose weight"): pick Lose, Maintain or
// Gain and how fast; your weight gives calories, protein, carbs and fat. Use them as they are, or change any number.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { setWeight } from "@/components/ProfileSheet";
import { latestLb, suggestTargets, type Aim } from "@/lib/nutrition";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function FoodGoals() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

const RATES: Record<Aim, [number, string][]> = {
  lose: [[0.5, "½ lb a week"], [1, "1 lb a week"], [1.5, "1½ lb a week"]],
  maintain: [[0, "Stay here"]],
  gain: [[0.25, "¼ lb a week (lean)"], [0.5, "½ lb a week"]],
};

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const g = d.foodGoal ?? {};
  const [aim, setAim] = useState<Aim>(g.aim ?? "maintain");
  const [rate, setRate] = useState<number>(g.rate ?? (aim === "lose" ? 1 : aim === "gain" ? 0.25 : 0));
  const [lb, setLb] = useState(String(latestLb(d) ?? ""));
  const w = Number(lb) || 0;
  const s = w ? suggestTargets(w, aim, rate) : null;
  const [custom, setCustom] = useState<{ kcal: string; protein: string; carbs: string; fat: string } | null>(g.auto === false && g.kcal ? { kcal: String(g.kcal), protein: String(g.protein ?? ""), carbs: String(g.carbs ?? ""), fat: String(g.fat ?? "") } : null);
  const vals = custom ? { kcal: +custom.kcal || 0, protein: +custom.protein || 0, carbs: +custom.carbs || 0, fat: +custom.fat || 0 } : s;
  const pick = (a: Aim) => { setAim(a); setRate(RATES[a][a === "lose" ? 1 : 0][0]); };
  const save = () => {
    if (!vals) return;
    if (w && w !== latestLb(d)) setWeight(w);
    update((x) => { x.foodGoal = { ...vals, aim, rate, auto: !custom }; });
    router.push("/food");
  };
  return (
    <>
      <div className="head"><BackButton href="/food" label="Back to Food" /><div className="grow"><span className="label">Food</span><h1 className="title">Your goal</h1></div></div>
      <section className="card stack-sm">
        <span className="sec-label">What are you going for?</span>
        <div className="seg" role="radiogroup" aria-label="Goal">
          {([["lose", "Lose fat"], ["maintain", "Maintain"], ["gain", "Build muscle"]] as const).map(([k, l]) => <button key={k} role="radio" aria-checked={aim === k} className={aim === k ? "on" : ""} onClick={() => pick(k)}>{l}</button>)}
        </div>
        {aim !== "maintain" && (
          <div className="chips">
            {RATES[aim].map(([r, l]) => <button key={r} className={`chip ${rate === r ? "on" : ""}`} aria-pressed={rate === r} onClick={() => setRate(r)}>{l}</button>)}
          </div>
        )}
        <label className="fd-row"><span>Your weight (lb)</span><input className="input sm num" style={{ width: 100 }} inputMode="decimal" value={lb} onChange={(e) => setLb(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Your weight in pounds" /></label>
      </section>

      {s && (
        <section className="card stack-sm goal-out">
          <span className="sec-label">Eat about this much a day</span>
          <div className="goal-nums num">
            <span><b>{(vals?.kcal ?? 0).toLocaleString()}</b><small>calories</small></span>
            <span><b>{vals?.protein}g</b><small>protein</small></span>
            <span><b>{vals?.carbs}g</b><small>carbs</small></span>
            <span><b>{vals?.fat}g</b><small>fat</small></span>
          </div>
          <span className="small muted">
            {aim === "maintain" ? `About ${s.maintain.toLocaleString()} keeps you where you are.` : `You burn about ${s.maintain.toLocaleString()} a day. ${aim === "lose" ? `Eating ${(s.maintain - s.kcal).toLocaleString()} less` : `Eating ${(s.kcal - s.maintain).toLocaleString()} more`} gets you ${aim === "lose" ? "down" : "up"} about ${rate} lb a week.`}
            {" "}Protein keeps your muscle{aim === "gain" ? " growing" : ""}. A starting point: check your weight every week and nudge it.
          </span>
          {custom ? (
            <div className="food-grid">
              {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
                <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
                  <input className="input sm" inputMode="numeric" value={custom[k]} onChange={(e) => setCustom({ ...custom, [k]: e.target.value.replace(/\D/g, "") })} aria-label={k} /></label>
              ))}
            </div>
          ) : null}
          <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setCustom(custom ? null : { kcal: String(s.kcal), protein: String(s.protein), carbs: String(s.carbs), fat: String(s.fat) })}>{custom ? "Use the suggested numbers" : "Set my own numbers"}</button>
        </section>
      )}
      {!w && <span className="small muted">Add your weight to get your numbers.</span>}
      <button className="btn primary block big" disabled={!vals} onClick={save}>Save my goal</button>
    </>
  );
}
