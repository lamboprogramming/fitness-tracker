// Giddit's free brain (owner, Dec 15): "a fully free option, weaker answers would be fine". No AI bill: rules plus
// search over a map of everything you can do in the app ("nodes") and everything the app already knows (the Learn
// articles, What to eat & why, the workout and exercise library). He only says what's written in the app, and points
// to where he read it. When nothing fits, he offers the 2 closest things instead of guessing.
//
// The paid AI (/api/assistant) is an optional boost: used only when the owner has set a key; any error, a spend limit
// reached or no key at all, and Giddit quietly uses this instead.
import { LESSONS, type Lesson } from "./content/learn";
import { EAT_BOOKS } from "./content/eat";
import { PLACES, localAnswer, localSectionEdits, mealCatOf, placeFor, targetOf, type AiAnswer, type AiEdit } from "./assistant";
import { findHits } from "./search";
import type { BodyPart, Data } from "./types";

const none = (): AiAnswer => ({ reply: "", workout: null, meals: null, log: null, person: null, program: null, edits: null });
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean);
const STOP = new Set("a an the and or to of in on for my me i is it do does how why what when should can you your this that are be with about at from get".split(" "));

// ---------- Nodes: the things you can ask him to do, by plain words ----------
type Node = { k: string; test: (t: string) => boolean; run: (d: Data, text: string, t: string) => AiAnswer | null };

const MEAL_RE = /\b(?:log|put|add|had|ate|eating|i'm having|im having)\s+(.+?)\s+(?:for|at|as)\s+(?:my\s+)?(breakfast|lunch|dinner|supper|a snack|snack)\b/;
const MEAL_RE2 = /\b(breakfast|lunch|dinner|supper|snack)\s*(?:was|is|:|-)\s*(.+)$/;
const MEAL_RE3 = /^(.{3,80}?)\s+for\s+(?:my\s+)?(breakfast|lunch|dinner|supper|a snack|snack)$/;

const NODES: Node[] = [
  // Undo: "undo", "never mind", "put it back"
  { k: "undo", test: (t) => /^(undo|never ?mind|put it back|take that back|undo that)\b/.test(t), run: () => ({ ...none(), reply: "Undone.", undo: true }) },
  // Your name: "call me Sam", "my name is Sam", "change my name to Sam"
  { k: "name", test: (t) => /\b(call me|my name is|change my name to|rename me to)\b/.test(t), run: (_d, text) => {
    const m = /(?:call me|my name is|change my name to|rename me to)\s+([A-Za-z][A-Za-z' -]{0,30})/i.exec(text);
    const n = m?.[1].trim().split(/\s+/)[0];
    return n ? { ...none(), reply: `Got it, ${cap(n)}.`, name: cap(n) } : null;
  } },
  // Meals in the Journal: "put eggs and toast for breakfast", "lunch was chicken and rice". Words only: the app fills
  // the real numbers from the food databases (never Giddit's own).
  { k: "meal", test: (t) => !/^(what|why|how|should|can|which|is|are)\b/.test(t) && (MEAL_RE.test(t) || MEAL_RE2.test(t) || MEAL_RE3.test(t)), run: (_d, _text, t) => {
    const a = MEAL_RE.exec(t) ?? MEAL_RE3.exec(t), b = a ? null : MEAL_RE2.exec(t);
    const food = (a?.[1] ?? b?.[2] ?? "").replace(/^(some|a|an)\s+/, "").trim();
    const slot = a?.[2] ?? b?.[1] ?? "snack";
    if (!food) return null;
    const cat = mealCatOf(slot);
    return { ...none(), reply: `${cap(cat)}: ${food}`, log: { meals: [{ text: food, kcal: 0, protein: 0, cat }], waterOz: 0, weightLb: 0, note: "" } };
  } },
  // A note in the Journal: "note: felt strong today", "add a note ..."
  { k: "note", test: (t) => /^(note|journal|add a note|write down)\b/.test(t), run: (_d, text) => {
    const n = text.replace(/^(note|journal|add a note( that)?|write down)\s*[:,-]?\s*/i, "").trim();
    return n ? { ...none(), reply: "Note saved", log: { meals: [], waterOz: 0, weightLb: 0, note: n } } : null;
  } },
  // Level and water goal: "set my level to beginner", "water goal 100 oz"
  { k: "settings", test: (t) => /\b(level|water goal)\b/.test(t) && /\b(set|change|make|switch|put|to)\b/.test(t), run: (_d, _x, t) => {
    const level = /beginner|brand new/.test(t) ? "beginner" : /intermediate/.test(t) ? "intermediate" : /advanced/.test(t) ? "advanced" : "";
    const oz = /water goal[^\d]*(\d{2,3})/.exec(t);
    if (!level && !oz) return null;
    return { ...none(), reply: "Changed", settings: { level, waterGoalOz: oz ? Number(oz[1]) : 0, kcal: 0, protein: 0 } };
  } },
  // Mid-workout: "swap squats, my knee hurts", "replace bench with push-ups", "remove planks", "drop the warm-up"
  { k: "live", test: (t) => /\b(swap|replace|switch|change|remove|drop|skip|take out|add|more|less|heavier|lighter|sets?|reps?)\b/.test(t), run: (d, text, t) => {
    const w = targetOf(d);
    if (!w) return null;
    // One exercise first ("swap squats" means the squat, not the whole legs section); sections only when no
    // exercise in the workout is named.
    const names = w.blocks.flatMap((b) => b.exercises.map((e) => ({ name: e.name, part: b.part })));
    const ex = names.find((n) => words(n.name).filter((x) => x.length > 3 && !/^(barbell|dumbbell|machine|cable|seated|standing)$/.test(x)).some((x) => t.includes(x.replace(/s$/, ""))));
    if (!ex) return /warm[- ]?up|cool[- ]?down|section|\b(run|jog|bike|row)\b|\b(chest|back|shoulders|arms|legs|glutes|core|abs|full body) (section|part|day)?\b/.test(t) && !/\b(squats?|bench|press|curls?|rows?|lunges?|deadlifts?|planks?)\b/.test(t) ? localSectionEdits(text) : null;
    const base = { move: ex.name, part: ex.part as BodyPart, sets: 0, reps: 0, weight: "" };
    let e: AiEdit | null = null;
    const to = /\b(?:with|for|to)\s+([a-z][a-z -]{2,40})$/.exec(t)?.[1];
    if (/\b(remove|drop|skip|take out)\b/.test(t)) e = { ...base, action: "remove" };
    else if (/\b(replace|switch)\b/.test(t) && to) e = { ...base, action: "replace", to };
    else if (/\b(swap|replace|switch|change)\b/.test(t) || /hurt|pain|sore|can't|cant/.test(t)) e = { ...base, action: "swap" };
    if (!e) return null;
    return { ...none(), reply: e.action === "remove" ? `${ex.name} is out` : `Swapped ${ex.name}`, edits: [e] };
  } },
  // Taking you somewhere: "take me to my journal", "where's settings"
  { k: "go", test: (t) => /\b(take me|go to|open|where)\b/.test(t) && !!placeFor(t), run: (_d, text) => { const p = placeFor(text); return p ? { ...none(), reply: `Here's ${PLACES[p].name}.`, go: p } : null; } },
];

// ---------- Knowledge: answers come from the app's own articles ----------
function lessonScore(l: Lesson, ws: string[]): number {
  const title = words(`${l.title} ${l.short} ${l.topic}`);
  const body = words(`${l.why} ${(l.dos ?? []).join(" ")} ${(l.tryList ?? []).join(" ")} ${(l.muscles ?? []).join(" ")}`);
  let s = 0;
  for (const w of ws) {
    const root = w.replace(/(ing|ed|es|s)$/, "");
    if (root.length < 3) continue;
    if (title.some((x) => x.startsWith(root))) s += 3;
    else if (body.some((x) => x.startsWith(root))) s += 1;
  }
  return s;
}
const firstSentences = (s: string, n = 2) => (s.match(/[^.!?]+[.!?]+/g) ?? [s]).slice(0, n).join(" ").trim();

/** "why do I need protein", "how long should I rest", "what is a superset": the best Learn article, in its own words. */
export function knowledge(text: string): { reply: string; find: string } | null {
  const ws = words(text).filter((w) => !STOP.has(w));
  if (!ws.length) return null;
  const ranked = LESSONS.map((l) => ({ l, s: lessonScore(l, ws) })).filter((x) => x.s >= 3).sort((a, b) => b.s - a.s);
  const best = ranked[0]?.l;
  if (!best) return null;
  const book = EAT_BOOKS.find((b) => b.lesson === best.id);
  return { reply: `${best.short} ${firstSentences(best.why)}`, find: book ? book.title : best.title };
}

const QUESTION = /^(why|what|how|when|should|is|are|does|do|can|which|explain|tell me)\b|\?$/;

/** Only the do-it nodes (no chat): used before the AI too, so quick things are instant and free. */
export function brainQuick(d: Data, text: string): AiAnswer | null {
  const t = text.toLowerCase().trim();
  for (const n of NODES) {
    if (!n.test(t)) continue;
    const a = n.run(d, text, t);
    if (a) return { ...a, free: true };
  }
  return null;
}

/** The whole free brain: a node that does it, else the app's knowledge, else the old offline asks, else the 2 closest. */
export function brainAnswer(d: Data, text: string): AiAnswer {
  const t = text.toLowerCase().trim();
  const q = brainQuick(d, text);
  if (q) return q;
  if (QUESTION.test(t)) {
    const k = knowledge(text);
    if (k) return { ...none(), reply: k.reply, find: k.find, free: true };
  }
  const old = localAnswer(text);
  if (old.workout || old.log || old.go || old.find) return { ...old, free: true };
  const hits = findHits(d, text, 2);
  if (hits.length) return { ...none(), reply: "Not sure I got that. Closest I've got:", find: text, free: true };
  const k = knowledge(text);
  if (k) return { ...none(), reply: k.reply, find: k.find, free: true };
  return { ...none(), reply: "I didn't catch that one. Try \"build me a leg workout\", \"eggs and toast for breakfast\", \"why rest days\" or \"take me to my journal\".", free: true };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
