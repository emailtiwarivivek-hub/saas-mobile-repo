import type { ExerciseSet, Home, Workout, WorkoutInput } from '../../lib/portal';

const dayMs = 86_400_000;
export const workoutLimits = { title: 80, name: 80, exercises: 30, sets: 20, daysBack: 7 };
export const exerciseKey = (name: string) => name.trim().toLowerCase();

export function daysAgo(day: string, offset: number) {
  return new Date(Date.parse(day) - offset * dayMs).toISOString().slice(0, 10);
}

export function visitStreak(weeks: Home['visits_by_week'], today: string) {
  const monday = (new Date(today).getUTCDay() + 6) % 7;
  const visited = new Map(weeks?.map(({ week, visits }) => [week, visits]));
  const start = (visited.get(daysAgo(today, monday)) ?? 0) > 0 ? 0 : 1;
  let streak = 0;
  for (let week = start; week < 8; week++) {
    if ((visited.get(daysAgo(today, monday + week * 7)) ?? 0) <= 0) break;
    streak++;
  }
  return streak;
}

export function fitnessBadges(home: Home, today: string, workouts: readonly Workout[]) {
  // Both feeds can include the same visits. Either feed can prove the threshold on its own.
  const visits = Math.max(
    new Set(home.checkins?.map(({ id }) => id)).size,
    home.visits_by_week?.reduce((sum, week) => sum + week.visits, 0) ?? 0,
  );
  const streak = Math.max(0, ...(home.visits_by_week ?? [])
    .filter(({ week, visits }) => week <= today && visits > 0)
    .map(({ week }) => visitStreak(home.visits_by_week, week)));
  const count = new Set(workouts.map(({ id }) => id)).size;
  return [
    { label: 'First visit', earned: visits >= 1, goal: 'Visit the gym once.' },
    { label: '5 visits', earned: visits >= 5, goal: 'Reach 5 visits in your activity.' },
    { label: '20 visits', earned: visits >= 20, goal: 'Reach 20 visits in your activity.' },
    { label: '4-week streak', earned: streak >= 4, goal: 'Visit every week for 4 weeks.' },
    { label: '8-week streak', earned: streak >= 8, goal: 'Visit every week for 8 weeks.' },
    { label: 'First workout', earned: count >= 1, goal: 'Log a workout.' },
    { label: '10 workouts', earned: count >= 10, goal: 'Log 10 workouts.' },
    { label: '50 workouts', earned: count >= 50, goal: 'Log 50 workouts.' },
  ];
}

export function pastExercises(workouts: readonly Workout[]) {
  const past = new Map<string, { name: string; date: string; sets: ExerciseSet[] }>();
  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      const key = exerciseKey(exercise.name);
      if (!past.has(key)) past.set(key, { ...exercise, date: workout.on_date });
    }
  }
  return past;
}

export function exerciseBests(workouts: readonly Workout[]) {
  const bests = new Map<string, { name: string; kg: number; date: string }>();
  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      const key = exerciseKey(exercise.name);
      for (const { weight_kg: kg } of exercise.sets) {
        const old = bests.get(key);
        if (kg !== null && (!old || kg > old.kg || (kg === old.kg && workout.on_date > old.date))) {
          bests.set(key, { name: exercise.name, kg, date: workout.on_date });
        }
      }
    }
  }
  return [...bests.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export type SetDraft = { reps: string; kg: string };
export type WorkoutDraft = {
  id: string;
  on_date: string;
  title: string;
  minutes: string;
  exercises: { name: string; sets: SetDraft[] }[];
};

const validName = (value: string, max: number) => value.trim().length > 0 && [...value.trim()].length <= max;
const wholeNumber = (value: string) => /^\d+$/.test(value.trim()) ? Number(value) : NaN;
const decimal = (value: string) => {
  const normalized = value.trim().replace(',', '.');
  return /^(?:\d+\.?\d*|\.\d+)$/.test(normalized) ? Number(normalized) : NaN;
};

export function validateWorkout(draft: WorkoutDraft, today: string): { error: string } | { input: WorkoutInput } {
  const { id, on_date, exercises } = draft;
  if (!validName(draft.title, workoutLimits.title)) return { error: 'Enter a title from 1 to 80 characters.' };
  if (!Array.from({ length: workoutLimits.daysBack + 1 }, (_, i) => daysAgo(today, i)).includes(on_date)) {
    return { error: 'Choose today or a day in the past week.' };
  }
  const minutes = draft.minutes.trim() ? wholeNumber(draft.minutes) : null;
  if (minutes !== null && !(minutes >= 1 && minutes <= 600)) return { error: 'Enter 1 to 600 whole minutes.' };
  if (!exercises.length || exercises.length > workoutLimits.exercises) return { error: 'Add 1 to 30 exercises.' };
  const parsed: WorkoutInput['exercises'] = [];
  for (const [index, exercise] of exercises.entries()) {
    const name = exercise.name.trim();
    if (!validName(name, workoutLimits.name)) return { error: `Exercise ${index + 1} needs a name from 1 to 80 characters.` };
    if (!exercise.sets.length || exercise.sets.length > workoutLimits.sets) return { error: `Add 1 to 20 sets for ${name}.` };
    const sets: ExerciseSet[] = [];
    for (const [setIndex, set] of exercise.sets.entries()) {
      const reps = wholeNumber(set.reps);
      const weight_kg = set.kg.trim() ? decimal(set.kg) : null;
      if (!(reps >= 1 && reps <= 1000)) return { error: `${name}, set ${setIndex + 1}. Enter 1 to 1,000 whole reps.` };
      if (weight_kg !== null && !(weight_kg >= 0 && weight_kg <= 1000)) {
        return { error: `${name}, set ${setIndex + 1}. Enter 0 to 1,000 kg or leave it blank.` };
      }
      sets.push({ reps, weight_kg });
    }
    parsed.push({ name, sets });
  }
  return { input: { id, on_date, title: draft.title.trim(), minutes, note: null, exercises: parsed } };
}

export function validateBodyWeight(value: string) {
  const kg = decimal(value);
  const fraction = value.trim().split(/[.,]/)[1] ?? '';
  return kg >= 20 && kg <= 400 && fraction.length <= 1 ? kg : null;
}

export function describeSet({ reps, weight_kg }: ExerciseSet) {
  const count = `${reps} ${reps === 1 ? 'rep' : 'reps'}`;
  return weight_kg === null ? count : `${count} × ${weight_kg} kg`;
}
