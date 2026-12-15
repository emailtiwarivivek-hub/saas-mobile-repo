import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import type { Home } from '../../lib/portal';
import { Entrance } from '../../motion';
import { Text } from '../../text';
import { type, useTheme } from '../../theme';
import { Action, Card, Copy } from '../../ui';
import { useAppActive } from '../core';
import type { Portal } from '../customer-home/interactor';
import { WorkoutHistory } from './history';
import { LogWorkout } from './log';
import { visitStreak } from './stats';
import { fitnessStyles } from './view';

type Mode = 'log' | 'history';

function FitnessRouter({ rib, home, today, mode, close }: {
  rib: Portal; home: Home; today: string; mode: Mode; close: () => void;
}) {
  const active = useAppActive();
  const fitness = useQuery({ queryKey: rib.fitnessKey, queryFn: rib.fitness, enabled: active });
  return mode === 'log' ? <LogWorkout rib={rib} today={today} fitness={fitness} close={close} />
    : <WorkoutHistory rib={rib} home={home} today={today} fitness={fitness} close={close} />;
}

export function MyWorkouts({ rib, home }: { rib: Portal; home: Home }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const c = useTheme();
  const today = rib.clock().day;
  const streak = visitStreak(home.visits_by_week, today);
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const streakLabel = streak ? `${streak}-week streak` : home.visits_by_week?.length ? 'No current streak' : 'No streak data yet';
  return <>
    <Entrance><Card>
      <Copy heading>My workouts</Copy>
      <Text style={[type.text, { color: streak ? accent : c.muted }]}>{streakLabel}</Text>
      <View style={fitnessStyles.wrap}>
        <Action compact primary label="Log workout" onPress={() => setMode('log')} />
        <Action compact label="See all" onPress={() => setMode('history')} />
      </View>
    </Card></Entrance>
    {mode ? <FitnessRouter rib={rib} home={home} today={today} mode={mode} close={() => setMode(null)} /> : null}
  </>;
}
