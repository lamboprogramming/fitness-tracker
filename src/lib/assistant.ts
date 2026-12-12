"use client";

// GIDDIT Assistant (Master UI, Dec 12): one floating chat for everything AI. The server route /api/assistant reads
// what the person typed or said and answers with a short reply plus, when it fits, a workout to build, a meal-prep
// plan, things to log, or a plan for someone else. Workouts are built here from GIDDIT's own exercise list (lib/coach),
// so every move has Swap <part> (same muscle), Change exercise (another movement) and Remove. Without the server
// (no key, signed out, offline) the simple asks still work: workouts by body part and quick logs.
import { api } from "./api";
import { exerciseById, focusOf, itemFor, options, pickItems, countFor, toWorkoutFromPlan, dayName, type CoachAnswers, type CoachGoal, type Item } from "./coach";
import { blankEntry, setValue } from "./journal";
import { myGear } from "./places";
import { uid, update } from "./store";
import { todayKey } from "./dates";
import { totals } from "./food";
import { BODY_PARTS, type BodyPart, type Data, type Meal, type MealCategory, type Routine, type Workout } from "./types";

export type AiWorkout = { name: string; parts: BodyPart[]; minutes: number; goal: CoachGoal };
export type AiMeal = { label: string; items: string; kcal: number; protein: number };
export type AiMeals = { days: number; meals: AiMeal[]; shopping: { aisle: string; items: string[] }[] };
export type AiLog = { meals: { text: string; kcal: number; protein: number; cat: MealCategory }[]; waterOz: number; weightLb: number; note: string };
export type AiPerson = { name: string; summary: string; weightLb: number; goalLb: number; diet: string; limits: string };
export type AiAnswer = { reply: string; workout: AiWorkout | null; meals: AiMeals | null; log: AiLog | null; person: AiPerson | null };

/** A built workout in the chat: the moves, editable in place. */
export type ChatPlan = { name: string; parts: BodyPart[]; goal: CoachGoal; items: Item[]; seed: number };

export type ChatMsg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  plan?: ChatPlan;
  meals?: AiMeals;
  log?: AiLog & { saved?: boolean };
  person?: AiPerson;
  sharedId?: string; // a plan for someone else, saved under Workouts → Sent & Shared
};

export const CAPABILITIES = [
  "Build a custom workout for any muscle group (e.g., Chest & Back, Arms)",
  "Meal prep & build a weekly eating regimen from your fridge or grocery needs",
  "Create a multi-week workout & nutrition plan for you or someone else",
  "Log meals, scale weight, water, or recovery notes by voice or text",
];

export function answers(d: Data, goal: CoachGoal = "muscle"): CoachAnswers {
  const usual = myGear(d);
  return { parts: [], span: "day", days: 3, start: "today", mins: 45, count: null, equipment: usual.equipment, place: usual, max: null, goal, level: (d.profile?.level ?? 0) as 0 | 1 | 2, warmup: [] };
}

export function buildChatPlan(d: Data, w: AiWorkout, seed = Math.floor(Math.random() * 7)): ChatPlan {
  const a = answers(d, w.goal);
  const parts = w.parts.length ? w.parts : (["Full body"] as BodyPart[]);
  const n = countFor(w.minutes || 45, w.goal, a.level);
  return { name: w.name || dayName(parts), parts, goal: w.goal, items: pickItems(parts, Math.max(n, parts.length), { ...a, parts }, seed), seed };
}

/** Swap [part]: another move for the same muscle (same body part and focus), cycling through them in place. */
export function swapSame(d: Data, p: ChatPlan, i: number): ChatPlan {
  const cur = exerciseById(p.items[i].exId);
  const a = answers(d, p.goal);
  const taken = new Set(p.items.map((it) => it.exId));
  const pool = options(cur.body_part, focusOf(cur), a);
  const free = pool.filter((e) => !taken.has(e.id));
  const all = options(cur.body_part, null, a).filter((e) => !taken.has(e.id));
  const next = free[0] ?? all[0];
  if (!next) return p;
  const items = p.items.slice();
  items[i] = { ...itemFor(next, a), sets: p.items[i].sets };
  return { ...p, items };
}

/** Change exercise: a different movement altogether (another focus, or another part of the workout). */
export function changeMove(d: Data, p: ChatPlan, i: number): ChatPlan {
  const cur = exerciseById(p.items[i].exId);
  const a = answers(d, p.goal);
  const taken = new Set(p.items.map((it) => it.exId));
  const parts = p.parts.includes("Full body") ? (BODY_PARTS.filter((x) => x !== "Full body") as BodyPart[]) : p.parts;
  const others = parts.flatMap((part) => options(part, null, a)).filter((e) => !taken.has(e.id) && focusOf(e) !== focusOf(cur));
  const next = others[(p.seed + i) % Math.max(1, others.length)];
  if (!next) return swapSame(d, p, i);
  const items = p.items.slice();
  items[i] = itemFor(next, a);
  return { ...p, items, seed: p.seed + 1 };
}

export const removeMove = (p: ChatPlan, i: number): ChatPlan => ({ ...p, items: p.items.filter((_, k) => k !== i) });

export function planWorkout(d: Data, p: ChatPlan, status: Workout["status"], date = todayKey()): Workout {
  const w = toWorkoutFromPlan({ date, parts: p.parts, items: p.items }, answers(d, p.goal), status);
  w.name = p.name;
  return w;
}

export function planRoutine(d: Data, p: ChatPlan): Routine {
  const w = planWorkout(d, p, "planned");
  return { id: uid(), name: p.name, kind: w.kind, blocks: w.blocks, createdAt: Date.now(), timesUsed: 0 };
}

// ---------- Logging ----------
export function saveLog(log: AiLog, date = todayKey()) {
  update((x) => {
    const e = (x.journal[date] ??= blankEntry(date));
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    for (const m of log.meals) {
      const meal: Meal = { uid: uid(), cat: m.cat, time, text: m.text, kcal: m.kcal || undefined, protein: m.protein || undefined, counted: m.kcal ? "auto" : undefined };
      e.meals = [...e.meals, meal];
    }
    if (log.waterOz > 0) {
      e.waterOz = (e.waterOz ?? (e.water ?? 0) * 8) + log.waterOz;
      e.waterLog = [...(e.waterLog ?? []), { uid: uid(), oz: log.waterOz, time }];
    }
    if (log.weightLb > 0) setValue(e, "weight", log.weightLb);
    if (log.note.trim()) {
      e.noteLog = [...(e.noteLog ?? []), { uid: uid(), time, text: log.note.trim() }];
      e.notes = e.noteLog.map((n) => n.text).join("\n");
    }
    e.updatedAt = Date.now();
  });
}

export function mealsToLog(m: AiMeals): AiLog {
  return { meals: m.meals.slice(0, 6).map((x) => ({ text: x.items, kcal: x.kcal, protein: x.protein, cat: mealCatOf(x.label) })), waterOz: 0, weightLb: 0, note: "" };
}

/** "Breakfast", "Pre-workout snack", "Dinner" → the Journal's meal slot. */
export function mealCatOf(label: string): MealCategory {
  const l = label.toLowerCase();
  return /breakfast|morning/.test(l) ? "breakfast" : /lunch|midday/.test(l) ? "lunch" : /dinner|supper|evening/.test(l) ? "dinner" : "snack";
}

// ---------- Talking to the server, and the offline fallback ----------
const PART_WORDS: [RegExp, BodyPart][] = [
  [/\bchest|pec|bench/i, "Chest"], [/\bback\b|lats?\b|rows?\b|pull/i, "Back"], [/shoulder|delt/i, "Shoulders"],
  [/\barms?\b|bicep|tricep|forearm/i, "Arms"], [/\blegs?\b|quad|hamstring|calf|calves|squat/i, "Legs"], [/glute|booty|hips?\b/i, "Glutes"],
  [/\bcore\b|abs\b|oblique/i, "Core"], [/full[- ]?body|everything|total body/i, "Full body"],
];

export function localAnswer(text: string): AiAnswer {
  const t = text.toLowerCase();
  const none: AiAnswer = { reply: "", workout: null, meals: null, log: null, person: null };
  const water = /(\d+)\s*(oz|ounces?)\b.*water|water.*?(\d+)\s*(oz|ounces?)/.exec(t);
  const cups = /(\d+)\s*(cups?|glass(es)?)\b.*water/.exec(t);
  const weight = /(?:weigh(?:ed|t)?|scale)[^\d]*(\d{2,3}(?:\.\d)?)/.exec(t);
  if (water || cups || weight) {
    const oz = water ? Number(water[1] ?? water[3]) : cups ? Number(cups[1]) * 8 : 0;
    const lb = weight ? Number(weight[1]) : 0;
    return { ...none, reply: [oz ? `${oz} oz of water` : "", lb ? `weight ${lb} lb` : ""].filter(Boolean).join(" and ") + " — tap Save to log it.", log: { meals: [], waterOz: oz, weightLb: lb, note: "" } };
  }
  const parts = PART_WORDS.filter(([re]) => re.test(t)).map(([, p]) => p);
  const mins = /(\d{2,3})\s*(min|minutes)/.exec(t);
  if (parts.length && /workout|train|work on|hit|day|session|build|routine|exercise/.test(t)) {
    const goal: CoachGoal = /strong|heavy|strength/.test(t) ? "strength" : /tone|endurance|light/.test(t) ? "tone" : "muscle";
    const uniq = [...new Set(parts)];
    return { ...none, reply: `Here's a ${uniq.join(" & ").toLowerCase()} workout. Swap, change or remove any move.`, workout: { name: dayName(uniq), parts: uniq, minutes: mins ? Number(mins[1]) : 45, goal } };
  }
  return { ...none, reply: "I can build workouts and log water or weight on this phone. Meal prep and plans for other people need the GIDDIT AI, which needs you signed in." };
}

export async function ask(d: Data, history: ChatMsg[]): Promise<AiAnswer> {
  const today = todayKey();
  const e = d.journal[today];
  const food = totals(e?.meals ?? []);
  const lastW = Object.values(d.journal).filter((j) => j.weight).sort((x, y) => (x.date < y.date ? 1 : -1))[0]?.weight;
  const context = {
    name: d.profile?.firstName ?? "", level: ["beginner", "intermediate", "advanced"][d.profile?.level ?? 0], goals: d.profile?.goals ?? [],
    weightLb: lastW ?? null, foodGoal: d.foodGoal ?? null, today: { kcal: food.kcal, protein: food.protein, waterOz: e?.waterOz ?? 0 },
  };
  const res = await api<Partial<AiAnswer> & { message?: string }>("/api/assistant", {
    context, messages: history.slice(-12).map((m) => ({ role: m.role, text: m.text })),
  });
  if (res.error || typeof res.reply !== "string") {
    const last = [...history].reverse().find((m) => m.role === "user")?.text ?? "";
    const local = localAnswer(last);
    if (res.error === "signin" || res.error === "setup" || res.error?.startsWith("Couldn't reach")) return local;
    return { ...local, reply: local.workout || local.log ? local.reply : (res.message ?? local.reply) };
  }
  return { reply: res.reply, workout: res.workout ?? null, meals: res.meals ?? null, log: res.log ?? null, person: res.person ?? null };
}
