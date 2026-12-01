import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { PrKind } from '../lib/progress';
import { useUnit } from '../lib/unit';
import { fromLb, toLb } from '../lib/units';
import { parseSetInput, type SetInput } from '../lib/validation';
import type { LoggedSet } from '../lib/workouts';
import type { Exercise, WeightUnit } from '../types';
import SetSummary from './SetSummary';
import SmallButton from './SmallButton';

interface ExerciseLogCardProps {
  exercise: Exercise;
  /** Planned target from the split day, if any. */
  target: { sets: number; reps: number } | null;
  sets: readonly LoggedSet[];
  /** PRs set in this workout, by set id. */
  records: ReadonlyMap<string, PrKind[]>;
  disabled: boolean;
  /** Saves a new set (weight in lb), or updates `editing` when it's given. */
  onSave: (input: SetInput, editing: LoggedSet | null) => void;
  onDelete: (set: LoggedSet) => void;
  onInvalid: (message: string) => void;
}

function toText(value: number | null): string {
  return value === null ? '' : String(value);
}

/** A stored lb weight as input text in the user's unit. */
function weightToText(lb: number | null, unit: WeightUnit): string {
  return lb === null ? '' : String(fromLb(lb, unit));
}

export default function ExerciseLogCard({
  exercise,
  target,
  sets,
  records,
  disabled,
  onSave,
  onDelete,
  onInvalid,
}: ExerciseLogCardProps) {
  const { unit } = useUnit();
  // Start from the last logged set so repeating a set is one tap.
  const last = sets.length > 0 ? sets[sets.length - 1] : null;
  const [weightText, setWeightText] = useState(weightToText(last?.weight ?? null, unit));
  const [repsText, setRepsText] = useState(toText(last?.reps ?? null));
  const [rpeText, setRpeText] = useState(toText(last?.rpe ?? null));
  const [editing, setEditing] = useState<LoggedSet | null>(null);

  /** Fills the inputs from a set (weight in lb). */
  function fill(set: Pick<LoggedSet, 'weight' | 'reps' | 'rpe'> | null) {
    setWeightText(weightToText(set?.weight ?? null, unit));
    setRepsText(toText(set?.reps ?? null));
    setRpeText(toText(set?.rpe ?? null));
  }

  // Re-show the weight in the new unit if it changes in Settings (unit only).
  useEffect(() => {
    setEditing(null);
    fill(last);
  }, [unit]);

  function startEditing(set: LoggedSet) {
    setEditing(set);
    fill(set);
  }

  function stopEditing() {
    setEditing(null);
    fill(last);
  }

  function handleSave() {
    const result = parseSetInput(weightText, repsText, rpeText);
    if (!result.ok) {
      onInvalid(result.error);
      return;
    }
    const { weight } = result.value;
    const input: SetInput = { ...result.value, weight: weight === null ? null : toLb(weight, unit) };
    onSave(input, editing);
    // Keep the values after adding (the next set is usually the same); after an
    // edit, go back to the last set's values.
    if (editing) {
      setEditing(null);
      fill(last && last.id !== editing.id ? last : input);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.name}>{exercise.name}</Text>
        {target && (
          <Text style={styles.target}>
            {sets.length}/{target.sets} sets · {target.reps} reps
          </Text>
        )}
      </View>

      {sets.map((set, index) => (
        <View key={set.id} style={[styles.setRow, editing?.id === set.id && styles.setRowEditing]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit set ${index + 1} of ${exercise.name}`}
            onPress={() => startEditing(set)}
            disabled={disabled}
            style={styles.setInfo}
          >
            <SetSummary set={set} number={index + 1} records={records.get(set.id)} />
          </Pressable>
          <SmallButton
            label="✕"
            accessibilityLabel={`Delete set ${index + 1} of ${exercise.name}`}
            onPress={() => onDelete(set)}
            disabled={disabled}
            color="#d93025"
          />
        </View>
      ))}

      <View style={styles.inputRow}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Weight ({unit})</Text>
          <TextInput
            style={styles.input}
            value={weightText}
            onChangeText={setWeightText}
            keyboardType="decimal-pad"
            placeholder="BW"
            placeholderTextColor="#999"
            selectTextOnFocus
            accessibilityLabel={`${exercise.name} weight`}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Reps</Text>
          <TextInput
            style={styles.input}
            value={repsText}
            onChangeText={setRepsText}
            keyboardType="number-pad"
            placeholder={target ? String(target.reps) : ''}
            placeholderTextColor="#999"
            maxLength={3}
            selectTextOnFocus
            accessibilityLabel={`${exercise.name} reps`}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>RPE</Text>
          <TextInput
            style={styles.input}
            value={rpeText}
            onChangeText={setRpeText}
            keyboardType="decimal-pad"
            placeholder="–"
            placeholderTextColor="#999"
            maxLength={4}
            selectTextOnFocus
            accessibilityLabel={`${exercise.name} RPE`}
          />
        </View>
        <View style={styles.actions}>
          <SmallButton
            label={editing ? 'Save' : 'Add Set'}
            onPress={handleSave}
            disabled={disabled}
          />
          {editing && <SmallButton label="Cancel" onPress={stopEditing} color="#555" />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
  target: {
    color: '#666',
    fontSize: 13,
    marginLeft: 8,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  setRowEditing: {
    backgroundColor: '#e8f0fe',
  },
  setInfo: {
    flex: 1,
    paddingVertical: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 8,
  },
  field: {
    marginRight: 8,
  },
  fieldLabel: {
    fontSize: 12,
    color: '#555',
    marginBottom: 4,
  },
  input: {
    width: 64,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    paddingVertical: 6,
    textAlign: 'center',
    fontSize: 16,
  },
  actions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
  },
});
