import { useMutation, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import { ApiError, message } from '../../lib/api';
import type { Fitness, WorkoutInput } from '../../lib/portal';
import { Entrance, EntranceGroup } from '../../motion';
import { showToast } from '../../toast';
import { space } from '../../theme';
import { Action, Card, ConfirmDialog, Copy, Notice } from '../../ui';
import type { Portal } from '../customer-home/interactor';
import { daysAgo, describeSet, exerciseKey, pastExercises, validateWorkout, workoutLimits, type SetDraft } from './stats';
import { FitnessChip, FitnessField, FitnessSheet, fitnessStyles, refreshFitness } from './view';

const titles = ['Push', 'Pull', 'Legs', 'Upper body', 'Cardio', 'Full body'];
const commonExercises = ['Squat', 'Bench press', 'Deadlift', 'Lat pulldown', 'Dumbbell row', 'Leg press'];
type DraftSet = SetDraft & { key: number };
type DraftExercise = { key: number; name: string; sets: DraftSet[] };

function workoutId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  // The ID is an idempotency key, not an authentication token. Some native runtimes lack Web Crypto.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, letter => {
    const nibble = Math.floor(Math.random() * 16);
    return (letter === 'x' ? nibble : (nibble & 3) | 8).toString(16);
  });
}

export function LogWorkout({ rib, today, fitness, close }: {
  rib: Portal; today: string; fitness: UseQueryResult<Fitness>; close: () => void;
}) {
  const client = useQueryClient();
  const [id] = useState(workoutId);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [minutes, setMinutes] = useState('');
  const [exerciseName, setExerciseName] = useState('');
  const [exercises, setExercises] = useState<DraftExercise[]>([]);
  const [error, setError] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const [retryInput, setRetryInput] = useState<WorkoutInput | null>(null);
  const key = useRef(0);
  const saving = useRef(false);
  const save = useMutation({
    mutationFn: rib.saveWorkout,
    onSuccess: workout => {
      client.setQueryData<Fitness>(rib.fitnessKey, data => data && {
        ...data,
        workouts: [workout, ...data.workouts.filter(entry => entry.id !== workout.id)]
          .sort((a, b) => b.on_date.localeCompare(a.on_date)).slice(0, 60),
      });
      void refreshFitness(client, rib);
      close();
      showToast('Workout saved');
    },
  });
  const fieldsLocked = save.isPending || !!retryInput;
  const dirty = !!(retryInput || title || (date && date !== today) || minutes || exerciseName || exercises.length);
  const past = useMemo(() => pastExercises(fitness.data?.workouts ?? []), [fitness.data?.workouts]);
  const search = exerciseKey(exerciseName);
  const personal = [...past.values()].map(({ name }) => name);
  const choices = [...new Map([...commonExercises, ...personal].map(name => [exerciseKey(name), name])).values()];
  const suggestions = search ? choices.filter(name => exerciseKey(name).includes(search)).slice(0, 8)
    : [...new Set([...personal.slice(0, 3), ...commonExercises])];
  const blankSet = (): DraftSet => ({ key: ++key.current, reps: '', kg: '' });

  function addExercise(rawName: string) {
    const name = rawName.trim();
    if (!name || fieldsLocked) return;
    if ([...name].length > workoutLimits.name) { setError('Enter an exercise name from 1 to 80 characters.'); return; }
    if (exercises.length >= workoutLimits.exercises) { setError('You can add up to 30 exercises.'); return; }
    const exercise = { key: ++key.current, name, sets: [blankSet()] };
    setExercises(current => [...current, exercise]);
    setExerciseName('');
    setError('');
    Keyboard.dismiss();
  }

  function changeSets(exercise: DraftExercise, sets: DraftSet[]) {
    setExercises(current => current.map(item => item.key === exercise.key ? { ...item, sets } : item));
  }

  function changeSet(exercise: DraftExercise, set: DraftSet, values: Partial<SetDraft>) {
    changeSets(exercise, exercise.sets.map(item => item.key === set.key ? { ...item, ...values } : item));
  }

  async function submit() {
    if (saving.current) return;
    let input = retryInput;
    if (!input) {
      if (exerciseName.trim()) { setError('Add the exercise you typed before saving.'); return; }
      const day = rib.clock().day;
      const result = validateWorkout({ id, title, on_date: date ?? day, minutes, exercises }, day);
      if ('error' in result) { setError(result.error); return; }
      input = result.input;
    }
    setError('');
    Keyboard.dismiss();
    saving.current = true;
    try { await save.mutateAsync(input); }
    catch (error) {
      const uncertain = error instanceof ApiError && (error.status === 0 || (error.status >= 500 && error.status < 600));
      setRetryInput(uncertain ? input : null);
    }
    finally { saving.current = false; }
  }

  return <FitnessSheet title="Log workout" guarded={dirty} locked={save.isPending} close={() => {
    if (dirty) { Keyboard.dismiss(); setConfirmClose(true); }
    else close();
  }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={fitnessStyles.list}>
      <EntranceGroup>
        <Entrance><Card>
          <FitnessField label="Workout title" value={title} onChangeText={setTitle} editable={!fieldsLocked} />
          <View style={fitnessStyles.wrap}>{titles.map(name => <FitnessChip key={name} label={name} selected={title === name}
            disabled={fieldsLocked} onPress={() => setTitle(name)} />)}</View>
          <Copy muted>Date</Copy>
          <View style={fitnessStyles.wrap}>
            {Array.from({ length: workoutLimits.daysBack + 1 }, (_, index) => {
              const day = daysAgo(today, index);
              return <FitnessChip key={day} label={index === 0 ? 'Today' : index === 1 ? 'Yesterday' : rib.weekday(day)}
                selected={(retryInput?.on_date ?? date ?? today) === day} disabled={fieldsLocked} onPress={() => setDate(index === 0 ? null : day)} />;
            })}
          </View>
          <FitnessField label="Minutes (optional)" keyboardType="number-pad" value={minutes}
            onChangeText={setMinutes} editable={!fieldsLocked} />
        </Card></Entrance>
        <View style={{ gap: space.md, marginTop: space.md }}>
          <Copy heading>Exercises</Copy>
          {exercises.map(exercise => {
            const previous = past.get(exerciseKey(exercise.name));
            return <Entrance key={exercise.key}><Card>
              <Copy heading>{exercise.name}</Copy>
              {previous ? <Copy muted>Last time · {rib.date(previous.date)}{'\n' + previous.sets.map(describeSet).join(' · ')}</Copy> : null}
              {exercise.sets.map((set, index) => <View key={set.key} style={{ gap: space.sm }}>
                <Copy muted>Set {index + 1}</Copy>
                <View style={fitnessStyles.wrap}>
                  <View style={{ flex: 1, minWidth: 80 }}>
                    <FitnessField label="Reps" accessibilityLabel={`${exercise.name}, set ${index + 1}, reps`}
                      value={set.reps} keyboardType="number-pad" editable={!fieldsLocked}
                      onChangeText={reps => changeSet(exercise, set, { reps })} />
                  </View>
                  <View style={{ flex: 1, minWidth: 80 }}>
                    <FitnessField label="kg (optional)" accessibilityLabel={`${exercise.name}, set ${index + 1}, kg optional`}
                      value={set.kg} keyboardType="decimal-pad" editable={!fieldsLocked}
                      onChangeText={kg => changeSet(exercise, set, { kg })} />
                  </View>
                </View>
                <View style={fitnessStyles.wrap}>
                  {index > 0 ? <Action compact label="Copy previous set" disabled={fieldsLocked} onPress={() => {
                    const { reps, kg } = exercise.sets[index - 1];
                    changeSet(exercise, set, { reps, kg });
                  }} /> : null}
                  {exercise.sets.length > 1 ? <Action compact label={`Remove set ${index + 1}`} disabled={fieldsLocked}
                    onPress={() => changeSets(exercise, exercise.sets.filter(item => item.key !== set.key))} /> : null}
                </View>
              </View>)}
              <View style={fitnessStyles.wrap}>
                <Action compact label="Add set" disabled={fieldsLocked || exercise.sets.length >= workoutLimits.sets}
                  onPress={() => changeSets(exercise, [...exercise.sets, blankSet()])} />
                <Action compact label="Remove exercise" disabled={fieldsLocked}
                  onPress={() => setExercises(current => current.filter(item => item.key !== exercise.key))} />
              </View>
            </Card></Entrance>;
          })}
          <Entrance><Card>
            <FitnessField label="Exercise name" value={exerciseName} onChangeText={setExerciseName} editable={!fieldsLocked}
              returnKeyType="done" onSubmitEditing={() => addExercise(exerciseName)} />
            {exerciseName.trim() ? <Action compact label="Add exercise" disabled={fieldsLocked} onPress={() => addExercise(exerciseName)} /> : null}
            <View style={fitnessStyles.wrap}>{suggestions.map(name => <FitnessChip key={name} label={name}
              disabled={fieldsLocked} onPress={() => addExercise(name)} />)}</View>
            {fitness.error ? <>
              <Notice text={message(fitness.error)} />
              <Action compact label="Retry exercise history" loading={fitness.isFetching} onPress={() => void fitness.refetch()} />
            </> : null}
          </Card></Entrance>
        </View>
      </EntranceGroup>
      <Notice text={retryInput ? "We're not sure this was saved. Try again to finish." : error || (save.error ? message(save.error) : '')} />
      <Action primary label="Save workout" loading={save.isPending} onPress={() => void submit()} />
    </ScrollView>
    <ConfirmDialog visible={confirmClose} title="Discard workout?" detail="Your changes will be lost."
      confirmLabel="Discard" dismissLabel="Keep editing" onConfirm={() => {
        if (retryInput) void fitness.refetch();
        close();
      }}
      onDismiss={() => setConfirmClose(false)} loading={false} error="" />
  </FitnessSheet>;
}
