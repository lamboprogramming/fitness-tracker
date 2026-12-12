// What a category or body part is, opened up (owner, Dec 10: "clear descriptions of all categories when they're
// opened, so people know what they're doing"). What it is, what a session looks like, who it's for.
export type About = { what: string; session: string; good: string };

export const CATEGORY_ABOUT: Record<string, About> = {
  strength: {
    what: "Lifting to build muscle and get stronger: barbells, machines, dumbbells, kettlebells, bands or just your body.",
    session: "A warm-up, then 2–4 sections of 2–3 moves. Do a set, rest, repeat for the rounds shown. Add a little weight or a rep over time. 25–60 minutes.",
    good: "Muscle, strength and stronger bones. Filter by Where for full gym, some gear or no equipment.",
  },
  hiit: {
    what: "Short bursts of hard work with short rests: Tabata, AMRAP (as many rounds as possible), EMOM (every minute on the minute), boot camp and circuits.",
    session: "A warm-up, then rounds like 40 seconds on, 20 off. 15–30 minutes, then a cooldown.",
    good: "Getting fit and burning calories when you're short on time. Low-impact versions skip the jumping.",
  },
  cardio: {
    what: "Steady work for your heart and lungs: running, walking, rowing, cycling, jump rope and step.",
    session: "A walking warm-up, then a steady pace or intervals (easy means you can still talk), then a cooldown. 20–60 minutes.",
    good: "Stamina, heart health and clearing your head. Beginners walk and run in turns.",
  },
  cross: {
    what: "Strength and cardio mixed together: kettlebells, sleds, battle ropes, carries, sandbags and boxing.",
    session: "A warm-up, then rounds of different full-body moves, each for a set time or reps. 25–45 minutes.",
    good: "Real-world fitness: lifting, carrying, moving in every direction.",
  },
  athletic: {
    what: "Training to be fast and powerful: jumps, sprints, agility drills and quick throws.",
    session: "A good warm-up, then short, fast sets with full rest. Quality over quantity. 20–40 minutes.",
    good: "Speed, power and quick feet for any sport. Start with the basics to learn soft landings.",
  },
  yoga: {
    what: "Moving from pose to pose with your breath: flowing, slow holds, gentle restorative work and breathing.",
    session: "Poses held for a few breaths, slow moves between them, ending lying down to relax. 10–45 minutes.",
    good: "Flexibility, balance and calm. A mat is all you need.",
  },
  pilates: {
    what: "Slow, controlled mat work for your deep core, glutes and posture, plus moves that stop you twisting or tipping.",
    session: "Small, careful moves for the reps shown, breathing out on the hard part. 15–40 minutes.",
    good: "A strong middle, better posture and a happier back. Gentle on joints.",
  },
  mobility: {
    what: "Warm-ups, stretching, joint circles, foam rolling and rest-day recovery.",
    session: "Easy stretches and gentle moves, held or repeated slowly. Nothing should hurt. 10–25 minutes.",
    good: "Feeling loose, moving better, warming up before training, and rest days that still help.",
  },
  lowimpact: {
    what: "Strength and cardio with no jumping or pounding: kind to knees, backs and every age. Includes Rebuild plans after an injury.",
    session: "Steady moves, light weights or bands, and walking-style cardio. Rebuild plans come in 3 phases. 15–40 minutes.",
    good: "Active aging, pre and postnatal training, sore joints, and coming back from an injury. Check with a doctor for anything new or serious.",
  },
  adaptive: {
    what: "Workouts for every body: done sitting in a chair or wheelchair, one side at a time, or calm and simple.",
    session: "A seated warm-up, then upper-body, core and cardio rounds. Anything that needs legs says \"if you can\" and can be skipped.",
    good: "Anyone who trains sitting, has a limb difference, is healing a leg injury, or wants a workout at a desk.",
  },
};

export const PART_ABOUT: Record<string, About> = {
  Chest: { what: "Your pecs: the muscles that push things away from you.", session: "Push-ups, presses (dumbbell, barbell or machine) and flys. Most use your shoulders and triceps too.", good: "Pushing strength and a stronger upper body. Pair it with back work to keep your shoulders healthy." },
  Back: { what: "Your lats, upper back and the muscles along your spine: everything that pulls.", session: "Rows, pull-downs and pull-ups, plus hinges for the lower back.", good: "Posture, pulling strength and balancing out chest work." },
  Shoulders: { what: "Your delts: front, side and back, which lift your arms in every direction.", session: "Overhead presses, raises to the front and side, and rear-delt moves like face pulls.", good: "Broader shoulders and healthier joints for every pressing move." },
  Arms: { what: "Biceps (front, bend your elbow), triceps (back, straighten it) and forearms (grip).", session: "Curls, extensions, dips and close-grip push-ups, often paired: one for the front, one for the back.", good: "Stronger, bigger arms and a better grip for everything else." },
  Legs: { what: "Quads (front of the thigh), hamstrings (back) and calves.", session: "Squats, lunges, hinges like deadlifts, and calf raises. One-leg moves are done on each side: left, then right.", good: "Strength for daily life and sport. Big muscles, so they burn a lot of energy." },
  Glutes: { what: "The muscles of your bum: the strongest in your body, they drive your hips.", session: "Bridges, hip thrusts, kickbacks and side moves with a band. Squeeze at the top of each rep.", good: "Hip strength, a healthier lower back, and running and jumping power." },
  Core: { what: "Your abs, obliques (the sides) and the deep muscles that brace your middle.", session: "Planks and holds (timed), crunches and leg raises (reps), and twists for the sides.", good: "A stable middle that protects your back on every lift. Abs show when body fat is low; training them makes them strong." },
  "Upper body": { what: "Everything above your waist: chest, back, shoulders and arms.", session: "A push, a pull and a shoulder or arm move. Pushing and pulling in the same workout keeps things balanced.", good: "A stronger upper body in one session, or an upper/lower split with leg days in between." },
  "Lower body": { what: "Your legs and glutes: quads, hamstrings, calves and hips.", session: "A squat, a hinge like a deadlift or bridge, a lunge and a calf or glute move.", good: "Strength for walking, stairs, sport and jumping. Big muscles, so they burn a lot of energy." },
  "Full body": { what: "Every major muscle group in one workout.", session: "A mix of a push, a pull, a leg move and a core move, often as a circuit.", good: "Training 2–3 times a week, or when you want one workout to cover everything." },
};
