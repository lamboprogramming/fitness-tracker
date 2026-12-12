// The GIDDIT Trainer (Dec 12): long plans land on the calendar on the right weekdays, and mid-workout changes
// never touch finished sets. Run with npm test (added to logic checks).
import { placeFor, applyEdits, buildChatPlan, planWorkout, whereAmI, programWeeks, startProgram, MAX_WEEKS, type AiProgram } from "../src/lib/assistant";
import { getData, update } from "../src/lib/store";
import { COMMON, macroCheck, maintenance } from "../src/lib/nutrition";
import { libWorkout } from "../src/lib/library";
import { longBuild, partnerFor, shortBuild } from "../src/lib/buildOn";
import { comeback, dayFuel, gidToday } from "../src/lib/gid";
import { patternsOf } from "../src/lib/learn";

let fails = 0, passes = 0;
const ok = (cond: boolean, msg: string) => { if (cond) passes++; else { fails++; console.log("FAIL", msg); } };

const year: AiProgram = { name: "Year of HIIT & Yoga", expect: "", phases: [{ name: "All year", weeks: 52, goal: "tone", focus: "", days: [
  { weekday: "Mon", name: "HIIT", style: "hiit", parts: [], minutes: 30 }, { weekday: "Tue", name: "Yoga", style: "yoga", parts: [], minutes: 30 },
  { weekday: "Wed", name: "HIIT", style: "hiit", parts: [], minutes: 30 }, { weekday: "Thu", name: "Yoga", style: "yoga", parts: [], minutes: 30 },
  { weekday: "Fri", name: "HIIT", style: "hiit", parts: [], minutes: 30 }] }] };
const run = startProgram(getData(), year, "2027-01-04");
let ws = Object.values(getData().workouts).filter((w) => w.programId === run.id);
ok(ws.length === 52 * 5, `a year of 5 days is 260 workouts (got ${ws.length})`);
const dow = (s: string) => new Date(`${s}T12:00:00`).getDay();
ok(ws.filter((w) => w.kind === "Yoga").every((w) => [2, 4].includes(dow(w.date))), "yoga lands on Tue/Thu");
ok(ws.filter((w) => w.kind === "HIIT").every((w) => [1, 3, 5].includes(dow(w.date))), "HIIT lands on Mon/Wed/Fri");
ok(ws.every((w) => w.blocks.length > 0 && w.status === "planned"), "every day has moves and is a normal planned workout");
ok(new Set(ws.filter((w) => w.kind === "Yoga").map((w) => w.libraryId)).size > 1, "yoga days rotate through sessions");
const bytes = JSON.stringify(getData()).length;
ok(bytes < 1_200_000, `a year plan stays small enough for the phone (${Math.round(bytes / 1024)} KB)`);

const lift: AiProgram = { name: "Muscle", expect: "", phases: [
  { name: "Foundation", weeks: 4, goal: "muscle", focus: "", days: [{ weekday: "Mon", name: "Upper", style: "lift", parts: ["Chest", "Back"], minutes: 45 }, { weekday: "Thu", name: "Lower", style: "lift", parts: ["Legs"], minutes: 45 }] },
  { name: "Too long", weeks: 200, goal: "strength", focus: "", days: [{ weekday: "Mon", name: "Upper", style: "lift", parts: ["Chest"], minutes: 45 }] }] };
ok(programWeeks(lift) === MAX_WEEKS, "plans are capped at two years");
const r2 = startProgram(getData(), lift, "2027-01-04");
ok(getData().programs.filter((p) => p.status === "active").length === 1 && getData().programs.find((p) => p.id === run.id)?.status === "ended", "a new plan replaces the active one");
ok(Object.values(getData().workouts).filter((w) => w.programId === run.id).length === 0, "the old plan's planned days are cleared");
ws = Object.values(getData().workouts).filter((w) => w.programId === r2.id);
ok(ws.length === 4 * 2 + (MAX_WEEKS - 4), `lift plan days (got ${ws.length})`);

// Mid-workout changes.
const w = ws[0];
update((x) => { const y = x.workouts[w.id]; y.status = "in_progress"; y.blocks[0].exercises[0].sets[0].done = true; });
const first = getData().workouts[w.id].blocks[0].exercises[0];
const done = applyEdits(getData(), w.id, [
  { action: "swap", move: first.name, part: "Chest", sets: 0, reps: 0, weight: "" },
  { action: "add", move: "", part: "Core", sets: 2, reps: 30, weight: "" },
]);
const after = getData().workouts[w.id];
ok(done.length === 2, `both changes made (${done.join("; ")})`);
ok(after.blocks[0].exercises[0].name === first.name && after.blocks[0].exercises[0].sets.every((s) => s.done), "the finished set stays with the old move");
ok(after.blocks[0].exercises[1].name !== first.name, "the rest of its sets move to a new move");
ok(after.blocks.some((b) => b.part === "Core" && b.exercises[0].sets.length === 2), "a core move was added with 2 sets");
const second = after.blocks[0].exercises[1];
applyEdits(getData(), w.id, [{ action: "sets", move: second.name, part: "Chest", sets: 5, reps: 6, weight: "135" }]);
const s2 = getData().workouts[w.id].blocks[0].exercises[1];
ok(s2.sets.length === 5 && s2.sets.every((s) => s.target === 6 && (s.weight === "135" || s.weight === "")), "sets, reps and weight changed");
applyEdits(getData(), w.id, [{ action: "remove", move: second.name, part: "Chest", sets: 0, reps: 0, weight: "" }]);
ok(!getData().workouts[w.id].blocks.flatMap((b) => b.exercises).some((e) => e.uid === s2.uid), "remove takes the move out");

// The GIDDIT Trainer can take you places (works offline).
ok(placeFor("take me to my journal") === "journal", "journal");
ok(placeFor("where's my meal plan?") === "mealplan", "meal plan");
ok(placeFor("open settings") === "settings", "settings");
ok(placeFor("where are my lifts") === "you", "lifts → You");
ok(placeFor("build me a chest workout") === null, "a workout request isn't navigation");

// Pick weeks (Dec 12): weeks 1 and 3 of a 3-week plan land back to back.
const three: AiProgram = { name: "Three", expect: "", phases: [{ name: "P", weeks: 3, goal: "tone", focus: "", days: [{ weekday: "Mon", name: "HIIT", style: "hiit", parts: [], minutes: 20 }] }] };
const r3 = startProgram(getData(), three, "2027-03-01", [1, 3]);
const w3 = Object.values(getData().workouts).filter((w) => w.programId === r3.id).sort((a, b) => (a.date < b.date ? -1 : 1));
ok(w3.length === 2 && w3[0].date === "2027-03-01" && w3[1].date === "2027-03-08", `picked weeks run back to back (got ${w3.map((w) => w.date)})`);
ok(w3[1].name.includes("W3"), "the second one is week 3's workout");

// Build on this: a library workout grows into 4 or 8 weeks of ready-made days.
const lw = libWorkout("str-full-body-db")!;
const fit0 = { level: 0 as const, joints: false, mins: null };
ok(partnerFor(lw, fit0).cat !== lw.cat, "the partner workout is a different kind");
const m8 = longBuild(lw, fit0, "2months");
ok(programWeeks(m8) === 8 && programWeeks(longBuild(lw, fit0, "month")) === 4, "4 and 8 week builds");
const r8 = startProgram(getData(), m8, "2027-05-03");
const w8 = Object.values(getData().workouts).filter((w) => w.programId === r8.id);
ok(w8.length === 24 && w8.filter((w) => w.libraryId === lw.key).length >= 12, `8 weeks × 3 days, mostly the same workout (got ${w8.length})`);
const sb = shortBuild(lw, fit0, "week", "2027-06-01");
ok(sb.length === 2 && sb[0].date === "2027-06-03" && sb[1].libraryId === lw.key, "This week: partner in 2 days, this one in 4");

// Accuracy: the 4/4/9 check and the calorie formula.
ok(macroCheck({ kcal: 143, protein: 13, carbs: 1, fat: 10 }) === null, "2 eggs pass the 4/4/9 check");
ok(!!macroCheck({ kcal: 500, protein: 13, carbs: 1, fat: 10 }), "calories that don't match the macros are flagged");
ok(!!macroCheck({ kcal: 300, protein: 20, carbs: 30, fat: 10 }, 20), "20 servings is flagged");
for (const f of COMMON) ok(macroCheck(f) === null, `built-in USDA food passes 4/4/9: ${f.name}`);
const m = maintenance(180, { heightIn: 70, sex: "m", age: 30 });
ok(m.how === "Mifflin-St Jeor" && m.kcal > 2700 && m.kcal < 2850, `Mifflin-St Jeor for 180 lb 5'10" 30 M ≈ 2,780 (got ${m.kcal})`);
ok(maintenance(180).how === "rule of thumb", "falls back to the rule of thumb without height/sex/age");

// Gid calls the shots (Dec 12): rest days eat a bit less, leg days a bit more; nudges cover water, food and calories.
{
  const base = { kcal: 2400, protein: 180 };
  ok(dayFuel(base, null).kcal === 2160, "rest day is about 10% less");
  ok(dayFuel(base, ["Legs"]).kcal === 2520, "leg day is a bit more");
  ok(dayFuel(base, ["Arms"]).kcal === 2400, "arm day is the target");
  const g = gidToday(getData(), "2031-03-03", 12);
  ok(g.tips.some((t) => t.k === "water") && g.tips.some((t) => t.k === "kcal"), "Gid nudges water and calories");
  ok(g.week.length === 4 && g.say.length > 10, "Gid looks 3 days ahead and says something");
}

// Supersets and "where you asked from" (Dec 12).
{
  const p = buildChatPlan(getData(), { name: "Arms", parts: ["Arms"], minutes: 30, goal: "muscle", supersets: true });
  const w = planWorkout(getData(), p, "planned");
  const ex = w.blocks.flatMap((b) => b.exercises);
  ok(ex.length >= 2 && ex[0].superset === "A" && ex[1].superset === "A" && ex[0].rest === 0, "supersets pair moves A, A");
  ok(whereAmI({ pathname: "/workout/browse", search: "?part=Arms" }) === "Arms section", "Gid knows you're in Arms");
  ok(whereAmI({ pathname: "/food", search: "" }) === "Nutrition", "Gid knows you're in Nutrition");
}

// Comeback after a break (Dec 12).
{
  const far = "2033-06-01";
  const c = comeback(getData(), far);
  const anyDone = Object.values(getData().workouts).some((w) => w.status === "completed");
  ok(!anyDone || (!!c && c.days >= 14 && /months|weeks/.test(c.gap)), "Gid notices a long break");
  ok(!anyDone || gidToday(getData(), far, 9).tips.some((t) => t.k === "back"), "offers a comeback plan");
}

// Anonymous learning (Dec 12): coarse patterns only, each sent once.
{
  const d0 = structuredClone(getData());
  d0.programs = [{ id: "p1", name: "My secret plan", kind: "Strength", days: 3, lv: 0, weeks: 12, body: "", ov: {}, status: "active", startDate: "2031-01-06", createdAt: 0 }];
  const ps = patternsOf(d0, [], "2031-03-10");
  ok(ps.some((x) => x.key === "kept:p1:8") && !ps.some((x) => x.key === "kept:p1:12"), "kept-plan patterns at 4 and 8 weeks");
  ok(ps.every((x) => !JSON.stringify(x.p).includes("secret") && Object.keys(x.p).sort().join() === "daysPerWeek,kind,level,planKind,weeks"), "a pattern carries no name or personal detail");
  ok(patternsOf(d0, ps.map((x) => x.key), "2031-03-10").length === 0, "each pattern goes only once");
}

console.log(`${passes} passed, ${fails} failed`);
if (fails) process.exit(1);
