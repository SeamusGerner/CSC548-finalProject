import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import { clearActiveWorkoutId } from '../lib/activeWorkout';
import { useAuth } from '../lib/auth';
import { errorMessage } from '../lib/errors';
import { supabase } from '../lib/supabase';
import { useUnit } from '../lib/unit';
import type { WeightUnit } from '../types';

const UNITS: { value: WeightUnit; label: string }[] = [
  { value: 'lb', label: 'Pounds (lb)' },
  { value: 'kg', label: 'Kilograms (kg)' },
];

export default function SettingsScreen() {
  const { session } = useAuth();
  const { unit, setUnit } = useUnit();
  const [error, setError] = useState<string | null>(null);

  async function handleUnit(next: WeightUnit) {
    if (next === unit) return;
    try {
      await setUnit(next);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function signOut() {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) Alert.alert('Sign out failed', signOutError.message);
    else await clearActiveWorkoutId();
  }

  return (
    <View style={styles.container}>
      {error && <Text style={styles.error}>{error}</Text>}

      <Text style={styles.heading}>Weight unit</Text>
      <Text style={styles.hint}>
        Past workouts are converted automatically, so you can switch any time.
      </Text>
      <View style={styles.segment}>
        {UNITS.map((option) => {
          const selected = option.value === unit;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => handleUnit(option.value)}
              style={[styles.segmentItem, selected && styles.segmentItemSelected]}
            >
              <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.heading}>Account</Text>
      <Text style={styles.email}>{session?.user.email}</Text>
      <Button title="Sign Out" variant="secondary" onPress={signOut} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  error: {
    color: '#d93025',
    marginBottom: 12,
  },
  heading: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 6,
  },
  hint: {
    color: '#666',
    marginBottom: 12,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#1a73e8',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 24,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  segmentItemSelected: {
    backgroundColor: '#1a73e8',
  },
  segmentText: {
    color: '#1a73e8',
    fontSize: 15,
  },
  segmentTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  email: {
    color: '#333',
    fontSize: 15,
    marginBottom: 12,
  },
});
