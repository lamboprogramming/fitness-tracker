"use client";

// How to do a named move (owner, Dec 9): the moves in workouts that aren't in the exercise library (yoga, Pilates,
// stretches, drills, cardio). Same page layout as every exercise (Dec 12): facts, options, YouTube, steps.
// /moves?name=Tree%20pose%2C%20toe%20down
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Screen } from "@/components/Chrome";
import type { Data } from "@/lib/types";
import { ExerciseDetail } from "@/components/ExerciseDetail";
import { howtoFor, videoUrl } from "@/lib/content/howto";

export default function MovePage() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

function Body({ d }: { d: Data }) {
  const name = useSearchParams().get("name") ?? "";
  const h = howtoFor(name);
  const part = h?.part ?? "Full body";
  return (
    <ExerciseDetail
      name={name || "Move"} part={part} video={videoUrl(name, h)}
      facts={[{ v: part, k: "Body part" }, { v: "None", k: "Equipment" }, { v: h && h.name.toLowerCase() !== name.toLowerCase() ? h.name : moveType(name), k: h && h.name.toLowerCase() !== name.toLowerCase() ? "A version of" : "Type" }]}
      steps={h?.steps ?? []} feel={h?.feel} avoid={h?.avoid}
    />
  );
}

/** What kind of move this is, in a word (owner, Dec 15: "Move" told you nothing). Read from the name. */
function moveType(name: string): string {
  const n = name.toLowerCase();
  if (/stretch|pose|child|pigeon|cobra|fold|twist|butterfly|reach/.test(n)) return "Stretch";
  if (/breath/.test(n)) return "Breathing";
  if (/circle|swing|cat-cow|march|jumping jack|pull-apart|walk|jog|bike|row machine|roll/.test(n)) return "Warm-up";
  if (/plank|hold|wall sit|hollow|bird dog|dead bug|crunch|sit-up|v-up|bug/.test(n)) return "Core";
  if (/sprint|jump|hop|bound|skip|rope|burpee|climber|high knees|shuffle|slam|throw/.test(n)) return "Power & cardio";
  return "Strength";
}
