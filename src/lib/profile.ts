// Supabase queries for the signed-in user's profile row.

import type { User, WeightUnit } from '../types';
import { check, currentUserId, unwrap } from './db';
import { supabase } from './supabase';

export async function getProfile(): Promise<User> {
  const userId = await currentUserId();
  return unwrap(await supabase.from('users').select('*').eq('id', userId).single());
}

export async function updateUnit(unit: WeightUnit): Promise<void> {
  const userId = await currentUserId();
  check(await supabase.from('users').update({ unit }).eq('id', userId));
}
