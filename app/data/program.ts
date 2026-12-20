export type Exercise = { name: string; target: string };
export type Workout = { id: string; name: string; exercises: Exercise[] };
 
// Amr's split, copied from the workout log
export const program: Workout[] = [
  { id: "upper", name: "Upper", exercises: [
    { name: "Bench press", target: "2x6" },
    { name: "Barbell / chest-supported row", target: "2x8" },
    { name: "Overhead press", target: "2x8" },
    { name: "Lat pulldown", target: "2x10" },
    { name: "Biceps curl", target: "2x12" },
    { name: "Triceps pushdown", target: "2x12" },
    { name: "Lateral raise", target: "2x15" },
  ]},
  { id: "lower", name: "Lower", exercises: [
    { name: "Squat", target: "2x6" },
    { name: "Romanian deadlift", target: "2x8" },
    { name: "Leg press", target: "2x10" },
    { name: "Leg curl", target: "2x12" },
    { name: "Standing calf raise", target: "2x12" },
    { name: "Plank (seconds)", target: "2x45s" },
    { name: "Cable crunch", target: "2x12" },
  ]},
  { id: "push", name: "Push", exercises: [
    { name: "Incline dumbbell press", target: "2x8" },
    { name: "Machine chest press", target: "2x10" },
    { name: "Dumbbell shoulder press", target: "2x10" },
    { name: "Lateral raise", target: "2x15" },
    { name: "Cable fly", target: "2x12" },
    { name: "Overhead triceps extension", target: "2x12" },
    { name: "Cable crunch", target: "2x12" },
  ]},
  { id: "pull", name: "Pull", exercises: [
    { name: "Pull-ups / assisted", target: "2x6-8" },
    { name: "Seated cable row", target: "2x10" },
    { name: "One-arm dumbbell row", target: "2x10" },
    { name: "Face pull", target: "2x15" },
    { name: "Hammer curl", target: "2x12" },
    { name: "Incline curl", target: "2x12" },
    { name: "Reverse curl (forearms)", target: "2x15" },
    { name: "Wrist curl (forearms)", target: "2x15" },
  ]},
  { id: "legs", name: "Legs & core", exercises: [
    { name: "Deadlift", target: "2x5" },
    { name: "Bulgarian split squat (each leg)", target: "2x10" },
    { name: "Leg extension", target: "2x12" },
    { name: "Seated calf raise", target: "2x15" },
    { name: "Hanging knee raise", target: "2x12" },
    { name: "Cable woodchop (each side)", target: "2x12" },
    { name: "Farmer's carry (metres)", target: "2x40m" },
  ]},
];
 