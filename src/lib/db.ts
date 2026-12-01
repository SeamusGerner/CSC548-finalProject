// Small helpers for Supabase query results. Both throw on error.

import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from './supabase';

export function unwrap<T>({ data, error }: { data: T | null; error: PostgrestError | null }): T {
  if (error) throw new Error(error.message);
  return data as T;
}

export function check({ error }: { error: PostgrestError | null }): void {
  if (error) throw new Error(error.message);
}

/** The signed-in user's id. Throws if there's no session. */
export async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('You need to be signed in.');
  return data.session.user.id;
}
