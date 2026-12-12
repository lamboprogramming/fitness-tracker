import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { caller, json, sql } from "@/lib/server";

// GIDDIT Assistant (Master UI, Dec 12): the one chat behind the floating button. It answers in plain words and, when
// it fits, returns a workout to build (body parts, minutes, goal: the app picks the moves from its own list), a
// meal-prep plan with an aisle-grouped shopping list, things to log, or a plan for someone else.
// Needs ANTHROPIC_API_KEY on the server; signed-in people only once accounts are on.
export const runtime = "nodejs";
export const maxDuration = 60;

const Part = z.enum(["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core", "Full body"]);
const Answer = z.object({
  reply: z.string().describe("What to say back: plain, short sentences (at most 4), no markdown headings, no jargon"),
  workout: z.object({
    name: z.string().describe("Short title, 1–3 words, e.g. 'Chest & Back'"),
    parts: z.array(Part).describe("Body parts to train, in order"),
    minutes: z.number().describe("About how long, 15–90"),
    goal: z.enum(["tone", "muscle", "strength"]),
  }).nullable().describe("Only when they want a workout built (also inside a plan for someone else)"),
  meals: z.object({
    days: z.number().describe("Days of meal prep, 1–7"),
    meals: z.array(z.object({
      label: z.string().describe("e.g. 'Lunch · Day 1–3'"),
      items: z.string().describe("Exact portions, e.g. '6 oz chicken breast + 1 cup jasmine rice + 1 cup broccoli'"),
      kcal: z.number(), protein: z.number(),
    })),
    shopping: z.array(z.object({ aisle: z.string().describe("Produce, Meat & Seafood, Dairy & Eggs, Grains & Pantry, Frozen…"), items: z.array(z.string()) })),
  }).nullable().describe("Only for meal prep, eating plans or grocery lists"),
  log: z.object({
    meals: z.array(z.object({ text: z.string(), kcal: z.number(), protein: z.number(), cat: z.enum(["breakfast", "lunch", "dinner", "snack", "beverage"]) })),
    waterOz: z.number().describe("Ounces of water to add, 0 if none"),
    weightLb: z.number().describe("Scale weight in lb, 0 if none"),
    note: z.string().describe("A recovery or soreness note, empty if none"),
  }).nullable().describe("Only when they tell you something to log (food eaten, water, a weigh-in, how they feel)"),
  person: z.object({
    name: z.string().describe("Who it's for, e.g. 'Mrs. G'; 'Client' if not given"),
    summary: z.string().describe("One line, e.g. '16-week rehab & plant-based bulk'"),
    weightLb: z.number(), goalLb: z.number(), diet: z.string(), limits: z.string().describe("Injuries or limits, empty if none"),
  }).nullable().describe("Only when the plan is for someone else"),
});

const SYSTEM = `You are GIDDIT, the assistant inside a workout and nutrition tracker. The person may be a complete beginner or an experienced lifter or trainer.
Speak like a calm, friendly personal trainer: plain words, short sentences, no headings, no hype, no medical claims. Never invent numbers you weren't given about the person.
You can: build a workout for any muscle groups (return "workout"; the app picks the exact moves and the person can swap, change or remove each one), plan 1–7 days of meal prep from what's in their fridge or as a grocery list (return "meals" with exact portions per meal and an aisle-grouped "shopping" list), build a plan for someone else (return "person" plus "workout" and "meals" fitted to that person's weight, goal, diet and injuries; avoid moves that load an injury), and log meals with calorie and protein estimates, water, scale weight or soreness notes (return "log").
Respect injuries and diets (no meat means no meat or fish). Keep protein near 0.7–1 g per lb of goal weight. Leave every field you don't need as null.`;

type Msg = { role: "user" | "assistant"; text: string };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "setup", message: "The assistant isn't switched on yet." }, 503);
  if (sql() && !(await caller(req))) return json({ error: "signin", message: "Sign in to use the assistant." }, 401);

  let body: { messages?: Msg[]; context?: unknown };
  try { body = await req.json(); } catch { return json({ error: "bad", message: "Couldn't read that." }, 400); }
  const msgs = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.text.slice(0, 2000) }));
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "bad", message: "Say what you need." }, 400);
  const context = JSON.stringify(body.context ?? {}).slice(0, 2000);

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      max_tokens: 6000,
      system: `${SYSTEM}\nAbout the person using the app (JSON): ${context}`,
      output_config: { effort: "low", format: zodOutputFormat(Answer) },
      messages: msgs,
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) return json({ error: "none", message: "I couldn't help with that one. Try asking another way." }, 422);
    return json(response.parsed_output);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json({ error: "busy", message: "Busy right now. Try again in a minute." }, 429);
    if (error instanceof Anthropic.APIError) return json({ error: "api", message: "The assistant hit a problem. Try again." }, 502);
    throw error;
  }
}
