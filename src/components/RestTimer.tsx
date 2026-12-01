import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, Vibration, View } from 'react-native';

import {
  ADJUST_STEP_SECONDS,
  formatDuration,
  remainingSeconds,
  REST_PRESETS,
} from '../lib/restTimer';
import SmallButton from './SmallButton';

interface RestTimerProps {
  /** When the current rest ends (ms timestamp), or null when no rest is running. */
  endsAt: number | null;
  duration: number;
  onChangeDuration: (seconds: number) => void;
  onStart: () => void;
  onAdjust: (deltaSeconds: number) => void;
  onStop: () => void;
}

export default function RestTimer({
  endsAt,
  duration,
  onChangeDuration,
  onStart,
  onAdjust,
  onStop,
}: RestTimerProps) {
  const [now, setNow] = useState(Date.now());
  const vibratedFor = useRef<number | null>(null);

  useEffect(() => {
    if (endsAt === null) return;
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [endsAt]);

  const remaining = endsAt === null ? 0 : remainingSeconds(endsAt, now);
  const done = endsAt !== null && remaining === 0;

  // Buzz once when a rest finishes.
  useEffect(() => {
    if (done && vibratedFor.current !== endsAt) {
      vibratedFor.current = endsAt;
      Vibration.vibrate([0, 400, 200, 400]);
    }
  }, [done, endsAt]);

  if (endsAt === null) {
    return (
      <View style={styles.bar}>
        <Text style={styles.label}>Rest</Text>
        <View style={styles.presets}>
          {REST_PRESETS.map((seconds) => (
            <Pressable
              key={seconds}
              accessibilityRole="button"
              accessibilityState={{ selected: seconds === duration }}
              onPress={() => onChangeDuration(seconds)}
              style={[styles.chip, seconds === duration && styles.chipSelected]}
            >
              <Text style={[styles.chipText, seconds === duration && styles.chipTextSelected]}>
                {formatDuration(seconds)}
              </Text>
            </Pressable>
          ))}
        </View>
        <SmallButton label="Start" onPress={onStart} />
      </View>
    );
  }

  if (done) {
    return (
      <View style={[styles.bar, styles.doneBar]}>
        <Text style={styles.doneText}>Rest over. Next set!</Text>
        <SmallButton label="Dismiss" onPress={onStop} color="#fff" />
      </View>
    );
  }

  return (
    <View style={[styles.bar, styles.runningBar]}>
      <Text style={styles.time} accessibilityLabel={`Rest time left ${formatDuration(remaining)}`}>
        {formatDuration(remaining)}
      </Text>
      <View style={styles.presets}>
        <SmallButton
          label={`−${ADJUST_STEP_SECONDS}s`}
          accessibilityLabel={`Remove ${ADJUST_STEP_SECONDS} seconds`}
          onPress={() => onAdjust(-ADJUST_STEP_SECONDS)}
        />
        <SmallButton
          label={`+${ADJUST_STEP_SECONDS}s`}
          accessibilityLabel={`Add ${ADJUST_STEP_SECONDS} seconds`}
          onPress={() => onAdjust(ADJUST_STEP_SECONDS)}
        />
      </View>
      <SmallButton label="Skip" onPress={onStop} color="#555" />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f3f4',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  runningBar: {
    backgroundColor: '#e8f0fe',
  },
  doneBar: {
    backgroundColor: '#188038',
    justifyContent: 'space-between',
  },
  label: {
    fontWeight: '600',
    color: '#555',
    marginRight: 8,
  },
  presets: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginVertical: 2,
  },
  chipSelected: {
    backgroundColor: '#1a73e8',
    borderColor: '#1a73e8',
  },
  chipText: {
    fontSize: 13,
    color: '#333',
  },
  chipTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  time: {
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: '#1a73e8',
    marginRight: 12,
  },
  doneText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
