import { StyleSheet, Text, View } from 'react-native';

import { estimateOneRepMax, type PrKind } from '../lib/progress';
import type { WorkoutSet } from '../types';

interface SetSummaryProps {
  set: Pick<WorkoutSet, 'weight' | 'reps' | 'rpe'>;
  /** 1-based number shown next to the set. */
  number: number;
  records?: readonly PrKind[];
}

const PR_LABELS: Record<PrKind, string> = {
  weight: 'Weight PR',
  e1rm: 'e1RM PR',
};

/** Formats a number with at most one decimal place (e.g. 262.5, 233.3, 200). */
function round1(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/** One logged set: "225 × 5 @8", its estimated 1RM, and any PR badges. */
export default function SetSummary({ set, number, records = [] }: SetSummaryProps) {
  const e1rm = estimateOneRepMax(set.weight, set.reps);
  return (
    <View style={styles.row}>
      <Text style={styles.number}>{number}</Text>
      <View style={styles.body}>
        <Text style={styles.text}>
          {set.weight === null ? 'BW' : set.weight} × {set.reps ?? 0}
          {set.rpe !== null && <Text style={styles.rpe}>{`  @${set.rpe}`}</Text>}
        </Text>
        <View style={styles.meta}>
          {e1rm !== null && set.reps !== 1 && (
            <Text style={styles.e1rm}>e1RM {round1(e1rm)}</Text>
          )}
          {records.map((kind) => (
            <Text key={kind} style={styles.badge}>
              {PR_LABELS[kind]}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  number: {
    width: 24,
    color: '#666',
    fontWeight: '600',
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  text: {
    fontSize: 16,
    marginRight: 8,
  },
  rpe: {
    color: '#666',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  e1rm: {
    fontSize: 12,
    color: '#666',
    marginRight: 6,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8a5a00',
    backgroundColor: '#fde293',
    borderRadius: 4,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginRight: 4,
  },
});
