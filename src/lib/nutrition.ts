// Food targets and food search (Food tab, owner Dec 12: "know what I should be eating or how much to eat if I'm
// trying to get the gains or lose weight"). Targets come from body weight and the aim: maintenance is about 15 kcal
// per lb a day for an active adult; lose takes 500 off per lb a week, gain adds 250–300. Protein 1 g per lb on a cut
// or a bulk (0.8 to maintain), fat ~28% of calories, carbs the rest. Search: your recent foods, a built-in list of
// everyday foods, then Open Food Facts (free, open database of packaged foods; same one the barcode scan uses).
import type { Data, FoodGoal, SavedFood } from "./types";
import { weighIns } from "./journal";

export type Aim = NonNullable<FoodGoal["aim"]>;

export function suggestTargets(weightLb: number, aim: Aim, rate = aim === "lose" ? 1 : aim === "gain" ? 0.5 : 0) {
  const maintain = Math.round((weightLb * 15) / 10) * 10;
  const kcal = Math.max(1200, Math.round((maintain + (aim === "lose" ? -500 * rate : aim === "gain" ? 500 * rate : 0)) / 10) * 10);
  const protein = Math.round(weightLb * (aim === "maintain" ? 0.8 : 1));
  const fat = Math.round((kcal * 0.28) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { maintain, kcal, protein, carbs, fat };
}

export const latestLb = (d: Data) => { const w = weighIns(d); return w.length ? w[w.length - 1].y : null; };

/** The targets in use: what you set, or a suggestion from your weight once you've weighed in. */
export function targets(d: Data): { kcal: number; protein: number; carbs: number; fat: number; set: boolean } {
  const g = d.foodGoal ?? {};
  const lb = latestLb(d);
  const s = lb ? suggestTargets(lb, g.aim ?? "maintain", g.rate) : null;
  return {
    kcal: g.kcal ?? s?.kcal ?? 2000, protein: g.protein ?? s?.protein ?? 120,
    carbs: g.carbs ?? s?.carbs ?? 230, fat: g.fat ?? s?.fat ?? 65, set: !!g.kcal,
  };
}

const r = (n?: number) => Math.round(Number(n) || 0);

/** Everyday foods with honest numbers (USDA), so search works offline and without brands. */
export const COMMON: SavedFood[] = [
  ["Chicken breast, cooked", "6 oz", 280, 52, 0, 6], ["Eggs", "2 large", 143, 13, 1, 10], ["Egg whites", "1 cup", 126, 26, 2, 0],
  ["Greek yogurt, plain nonfat", "1 cup", 130, 23, 9, 0], ["Ground turkey 93%, cooked", "4 oz", 220, 28, 0, 11], ["Salmon, cooked", "6 oz", 350, 38, 0, 21],
  ["Lean beef 90%, cooked", "4 oz", 240, 30, 0, 13], ["Tuna, canned in water", "1 can (5 oz)", 120, 26, 0, 1], ["Tofu, firm", "4 oz", 100, 11, 2, 6],
  ["Whey protein", "1 scoop (31 g)", 120, 24, 3, 1], ["Cottage cheese 2%", "1 cup", 180, 24, 9, 5], ["Milk 2%", "1 cup", 122, 8, 12, 5],
  ["White rice, cooked", "1 cup", 205, 4, 45, 0], ["Brown rice, cooked", "1 cup", 218, 5, 46, 2], ["Oats, dry", "1/2 cup (40 g)", 150, 5, 27, 3],
  ["Sweet potato, baked", "1 medium", 115, 2, 27, 0], ["Potato, baked", "1 medium", 160, 4, 37, 0], ["Pasta, cooked", "1 cup", 220, 8, 43, 1],
  ["Whole wheat bread", "1 slice", 80, 4, 14, 1], ["Bagel", "1 medium", 270, 11, 53, 2], ["Tortilla, flour", "1 medium", 140, 4, 24, 3],
  ["Quinoa, cooked", "1 cup", 222, 8, 39, 4], ["Banana", "1 medium", 105, 1, 27, 0], ["Apple", "1 medium", 95, 0, 25, 0],
  ["Blueberries", "1 cup", 85, 1, 21, 0], ["Strawberries", "1 cup", 50, 1, 12, 0], ["Orange", "1 medium", 62, 1, 15, 0],
  ["Broccoli", "1 cup", 30, 3, 6, 0], ["Spinach", "2 cups raw", 14, 2, 2, 0], ["Mixed salad greens", "2 cups", 15, 1, 3, 0],
  ["Avocado", "1/2 medium", 120, 1, 6, 11], ["Peanut butter", "2 tbsp", 190, 7, 7, 16], ["Almonds", "1 oz (23)", 165, 6, 6, 14],
  ["Olive oil", "1 tbsp", 120, 0, 0, 14], ["Cheddar cheese", "1 oz", 115, 7, 0, 9], ["Butter", "1 tbsp", 100, 0, 0, 11],
  ["Black beans, cooked", "1/2 cup", 114, 8, 20, 0], ["Lentils, cooked", "1 cup", 230, 18, 40, 1], ["Hummus", "2 tbsp", 70, 2, 4, 5],
  ["Protein bar", "1 bar", 200, 20, 22, 7], ["Granola", "1/2 cup", 210, 5, 32, 7], ["Honey", "1 tbsp", 64, 0, 17, 0],
  ["Coffee, black", "1 cup", 2, 0, 0, 0], ["Orange juice", "1 cup", 112, 2, 26, 0], ["Sports drink", "20 oz", 140, 0, 34, 0],
].map(([name, serving, kcal, protein, carbs, fat]) => ({ name: name as string, serving: serving as string, kcal: kcal as number, protein: protein as number, carbs: carbs as number, fat: fat as number }));

/** Your foods first (recent), then everyday foods, matching every word typed. */
export function localFoods(d: Data, q: string): SavedFood[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (f: SavedFood) => words.every((w) => `${f.brand ?? ""} ${f.name}`.toLowerCase().includes(w));
  const seen = new Set<string>();
  return [...(d.recentFoods ?? []), ...COMMON].filter((f) => hit(f) && !seen.has(f.name.toLowerCase()) && seen.add(f.name.toLowerCase())).slice(0, 12);
}

type OffProduct = { code?: string; product_name?: string; brands?: string; serving_size?: string; nutriments?: Record<string, number> };
function fromOff(p: OffProduct): SavedFood | null {
  const n = p.nutriments ?? {};
  const per = n["energy-kcal_serving"] !== undefined ? "_serving" : "_100g";
  if (n[`energy-kcal${per}`] === undefined || !p.product_name?.trim()) return null;
  return {
    name: p.product_name.trim(), brand: p.brands?.split(",")[0]?.trim() || undefined, code: p.code,
    serving: per === "_serving" ? (p.serving_size || "1 serving") : "100 g",
    kcal: r(n[`energy-kcal${per}`]), protein: r(n[`proteins${per}`]), carbs: r(n[`carbohydrates${per}`]), fat: r(n[`fat${per}`]),
  };
}

/** Packaged foods by name from Open Food Facts. Empty if offline. */
export async function searchPackaged(q: string, signal?: AbortSignal): Promise<SavedFood[]> {
  if (q.trim().length < 3) return [];
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q.trim())}&search_simple=1&action=process&json=1&page_size=15&fields=code,product_name,brands,serving_size,nutriments`;
    const res = await fetch(url, { signal });
    const data = (await res.json()) as { products?: OffProduct[] };
    return (data.products ?? []).map(fromOff).filter((f): f is SavedFood => !!f);
  } catch {
    return [];
  }
}

/** A barcode → the product (per serving when the label gives one, else per 100 g). */
export async function scanCode(code: string): Promise<SavedFood | { error: string }> {
  const clean = code.replace(/\D/g, "");
  if (clean.length < 6) return { error: "That doesn't look like a barcode." };
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=code,product_name,brands,serving_size,nutriments`);
    const data = (await res.json()) as { status?: number; product?: OffProduct };
    const f = data.status && data.product ? fromOff({ ...data.product, code: clean }) : null;
    return f ?? { error: "Not in the food database yet. Type it in, or use Quick add." };
  } catch {
    return { error: "Couldn't reach the food database. Check your connection." };
  }
}

/** Grams in a serving text, when it says ("100 g", "1 scoop (31 g)"), so 150 g of a per-100 g food scales right. */
export const gramsIn = (serving: string) => { const m = /(\d+(?:\.\d+)?)\s*g\b/i.exec(serving); return m ? Number(m[1]) : null; };
