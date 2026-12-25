import { useMutation, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, View } from 'react-native';
import { message } from '../../lib/api';
import type { Fitness, Home, Workout } from '../../lib/portal';
import { Entrance, EntranceGroup, Refreshing, RefreshRow, TabContent } from '../../motion';
import { Text } from '../../text';
import { space, type, useTheme } from '../../theme';
import { Action, Card, ConfirmDialog, Copy, DateGroupCard, EmptyState, Notice, Pressable, Segmented, Skeleton } from '../../ui';
import { TrendAreaChart } from '../customer-home/home/chart';
import { groupByDay, shortDay, type DayGroup } from '../customer-home/home/shared';
import type { Portal } from '../customer-home/interactor';
import { describeSet, exerciseBests, fitnessBadges, validateBodyWeight } from './stats';
import { FitnessField, FitnessSheet, FitnessSuccess, fitnessStyles, refreshFitness } from './view';

const tabs = [{ value: 'workouts', label: 'Workouts' }, { value: 'progress', label: 'Progress' }] as const;
type Tab = typeof tabs[number]['value'];
type Weight = Fitness['body_weights'][number];
const weightChartLimit = 30;

function weightChartEntries(weights: Weight[]) {
  if (weights.length <= weightChartLimit) return weights;
  return Array.from({ length: weightChartLimit }, (_, index) =>
    weights[Math.round(index * (weights.length - 1) / (weightChartLimit - 1))]);
}

type DeleteTarget = { kind: 'workout'; workout: Workout } | { kind: 'weight'; weight: Weight };
type ProgressRow =
  | { kind: 'weight'; weight: Weight }
  | { kind: 'best'; best: ReturnType<typeof exerciseBests>[number] }
  | { kind: 'heading'; title: string; detail?: string };

function WorkoutRow({ workout, remove }: { workout: Workout; remove: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const c = useTheme();
  const Chevron = expanded ? ChevronUp : ChevronDown;
  return <Entrance><RefreshRow revision={workout}>
    <View style={{ borderTopWidth: 1, borderColor: c.line, paddingVertical: space.xs }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={[type.text, { color: c.ink, fontWeight: '600' }]}>{workout.title}</Text>
          <Copy muted>{workout.exercises.length} {workout.exercises.length === 1 ? 'exercise' : 'exercises'}
            {workout.minutes !== null ? ` · ${workout.minutes} min` : ''}</Copy>
        </View>
        <Chevron size={18} color={c.muted} />
      </Pressable>
      {expanded ? <View style={{ gap: space.sm, paddingVertical: space.sm }}>
        {workout.exercises.map((exercise, index) => <View key={index}>
          <Copy>{exercise.name}</Copy>
          <Copy muted>{exercise.sets.map(describeSet).join(' · ')}</Copy>
        </View>)}
        {workout.note ? <Copy muted>{workout.note}</Copy> : null}
        <Action compact label="Delete workout" onPress={remove} />
      </View> : null}
    </View>
  </RefreshRow></Entrance>;
}

export function WorkoutHistory({ rib, home, today, fitness, close }: {
  rib: Portal; home: Home; today: string; fitness: UseQueryResult<Fitness>; close: () => void;
}) {
  const client = useQueryClient();
  const c = useTheme();
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const [tab, setTab] = useState<Tab>('workouts');
  const [target, setTarget] = useState<DeleteTarget | null>(null);
  const [weightInput, setWeightInput] = useState('');
  const [weightError, setWeightError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const writing = useRef(false);
  const remove = useMutation({
    mutationFn: (item: DeleteTarget) => item.kind === 'workout' ? rib.deleteWorkout(item.workout.id) : rib.deleteBodyWeight(item.weight.on_date),
    onSuccess: async (_, item) => {
      client.setQueryData<Fitness>(rib.fitnessKey, data => data && (item.kind === 'workout'
        ? { ...data, workouts: data.workouts.filter(workout => workout.id !== item.workout.id) }
        : { ...data, body_weights: data.body_weights.filter(weight => weight.on_date !== item.weight.on_date) }));
      await refreshFitness(client, rib);
      setTarget(null);
      setSuccess(item.kind === 'workout' ? 'Workout deleted' : 'Weight deleted');
    },
  });
  const saveWeight = useMutation({
    mutationFn: ({ day, kg }: { day: string; kg: number }) => rib.saveBodyWeight(day, kg),
    onSuccess: async weight => {
      client.setQueryData<Fitness>(rib.fitnessKey, data => data && {
        ...data,
        body_weights: [...data.body_weights.filter(entry => entry.on_date !== weight.on_date), weight]
          .sort((a, b) => a.on_date.localeCompare(b.on_date)),
      });
      await refreshFitness(client, rib);
      setWeightInput('');
      setSuccess('Weight saved');
    },
  });
  const busy = saveWeight.isPending || remove.isPending;
  const groups = useMemo(() => groupByDay(fitness.data?.workouts ?? [], workout => workout.on_date, rib)
    .sort((a, b) => b.day.localeCompare(a.day)), [fitness.data?.workouts, rib]);
  const weights = fitness.data?.body_weights;
  const savedToday = weights?.find(weight => weight.on_date === today);
  const points = useMemo(() => weightChartEntries(weights ?? []).map(weight => {
    const date = rib.date(weight.on_date);
    return { label: shortDay.format(new Date(weight.on_date)), tagLabel: date, value: weight.kg, display: weight.kg + ' kg', caption: date };
  }), [rib, weights]);
  const rows = useMemo(() => {
    if (!fitness.data) return [];
    const bests = exerciseBests(fitness.data.workouts);
    const result: ProgressRow[] = [];
    if (fitness.data.body_weights.length) {
      result.push({ kind: 'heading', title: 'Weight log' },
        ...fitness.data.body_weights.slice().reverse().map(weight => ({ kind: 'weight' as const, weight })));
    }
    result.push({ kind: 'heading', title: 'Best lifts',
      detail: bests.length ? 'From your latest workouts.' : 'Log an exercise with weight to see your best.' },
      ...bests.map(best => ({ kind: 'best' as const, best })));
    return result;
  }, [fitness.data]);

  const refresh = async () => {
    setRefreshing(true);
    try { await Promise.all([fitness.refetch(), client.refetchQueries({ queryKey: ['portal', rib.profile.person_id, 'home'] })]); }
    finally { setRefreshing(false); }
  };

  const submitWeight = () => {
    if (writing.current || busy) return;
    setSuccess('');
    const kg = validateBodyWeight(weightInput);
    if (kg === null) { setWeightError('Enter 20 to 400 kg with up to one decimal place.'); return; }
    setWeightError('');
    Keyboard.dismiss();
    writing.current = true;
    saveWeight.mutate({ day: rib.clock().day, kg }, { onSettled: () => { writing.current = false; } });
  };
  const requestDelete = (item: DeleteTarget) => {
    Keyboard.dismiss();
    remove.reset();
    setSuccess('');
    setTarget(item);
  };
  const confirmDelete = () => {
    if (!target || writing.current || busy) return;
    writing.current = true;
    remove.mutate(target, { onSettled: () => { writing.current = false; } });
  };

  const status = <>
    {success ? <FitnessSuccess>{success}</FitnessSuccess> : null}
    {fitness.error ? <View style={{ gap: space.sm }}>
      <Notice text={message(fitness.error)} />
      <Action compact label="Retry" loading={fitness.isFetching} onPress={() => void fitness.refetch()} />
    </View> : null}
    {fitness.isPending ? <Skeleton /> : null}
  </>;

  const workoutGroup = ({ item }: { item: DayGroup<Workout> }) => <Entrance>
    <DateGroupCard date={rib.date(item.day)} total={item.items.length} totalLabel="Workouts">
      {item.items.map(workout => <WorkoutRow key={workout.id} workout={workout}
        remove={() => requestDelete({ kind: 'workout', workout })} />)}
    </DateGroupCard>
  </Entrance>;

  const progressRow = ({ item }: { item: ProgressRow }) => {
    if (item.kind === 'heading') return <View style={{ gap: space.xs }}>
      <Copy heading>{item.title}</Copy>
      {item.detail ? <Copy muted>{item.detail}</Copy> : null}
    </View>;
    if (item.kind === 'best') return <Entrance><RefreshRow revision={item.best}><Card>
      <Copy>{item.best.name}</Copy>
      <Copy muted>{item.best.kg} kg · {rib.date(item.best.date)}</Copy>
    </Card></RefreshRow></Entrance>;
    return <Entrance><RefreshRow revision={item.weight}><Card>
      <Copy>{item.weight.kg} kg · {rib.date(item.weight.on_date)}</Copy>
      <Action compact label="Delete weight" disabled={busy} onPress={() => requestDelete({ kind: 'weight', weight: item.weight })} />
    </Card></RefreshRow></Entrance>;
  };

  return <FitnessSheet title="My workouts" locked={busy} close={close}>
    <View style={{ paddingHorizontal: space.lg, paddingVertical: space.sm }}>
      <Segmented<Tab> label="Workout views" options={[...tabs]} value={tab} change={next => {
        Keyboard.dismiss();
        setSuccess('');
        setTab(next);
      }} />
    </View>
    <TabContent active={tab}><Refreshing.Provider value={refreshing}><EntranceGroup>
      {tab === 'workouts' ? <FlatList key="workouts" data={groups} renderItem={workoutGroup} keyExtractor={item => item.day}
        contentContainerStyle={fitnessStyles.list} refreshing={refreshing} onRefresh={refresh}
        ListHeaderComponent={status}
        ListEmptyComponent={fitness.data && !fitness.error ? <EmptyState text="No workouts logged yet." /> : undefined} />
        : <FlatList key="progress" data={rows} renderItem={progressRow}
          keyExtractor={item => item.kind === 'heading' ? item.title : item.kind === 'weight' ? item.weight.on_date : item.best.name}
          keyboardShouldPersistTaps="handled" contentContainerStyle={fitnessStyles.list} refreshing={refreshing} onRefresh={refresh}
          ListHeaderComponent={<View style={{ gap: space.md }}>
            {status}
            <Entrance><Card>
              <Copy heading>Body weight</Copy>
              <Copy muted>{savedToday ? `Today · ${savedToday.kg} kg` : 'Add today’s weight.'}</Copy>
              <FitnessField label="Today's weight (kg)" value={weightInput} keyboardType="decimal-pad"
                onChangeText={setWeightInput} editable={!busy} />
              <Notice text={weightError || (saveWeight.error ? message(saveWeight.error) : '')} />
              <Action primary label={savedToday ? 'Update weight' : 'Save weight'} loading={saveWeight.isPending} onPress={submitWeight} />
            </Card></Entrance>
            {points.length ? <Entrance><TrendAreaChart title="Weight trend" points={points} accent={accent} /></Entrance> : null}
            {fitness.data ? <Entrance><Card>
              <Copy heading>Badges</Copy>
              {fitnessBadges(home, today, fitness.data.workouts).map(badge => <View key={badge.label}
                style={{ gap: space.xs, paddingVertical: space.xs }}>
                <Text style={[type.text, { color: badge.earned ? accent : c.muted, fontWeight: '600' }]}>
                  {badge.earned ? '✓ ' : ''}{badge.label}
                </Text>
                {!badge.earned ? <Copy muted>{badge.goal}</Copy> : null}
              </View>)}
            </Card></Entrance> : null}
          </View>} />}
    </EntranceGroup></Refreshing.Provider></TabContent>
    <ConfirmDialog visible={target !== null} title={target?.kind === 'weight' ? 'Delete weight?' : 'Delete workout?'}
      detail={target?.kind === 'weight' ? rib.date(target.weight.on_date) : target?.workout.title ?? ''}
      confirmLabel="Delete" dismissLabel="Cancel" onConfirm={confirmDelete} onDismiss={() => setTarget(null)}
      loading={remove.isPending} error={remove.error ? message(remove.error) : ''} />
  </FitnessSheet>;
}
