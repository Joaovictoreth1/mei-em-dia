import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publicKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && publicKey ? createClient(url, publicKey, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
}) : null;

const sessionKey = ['session'] as const;

export function useAuth() {
  const client = useQueryClient();
  useEffect(() => {
    const listener = supabase?.auth.onAuthStateChange((_event, session) => client.setQueryData(sessionKey, session));
    return () => listener?.data.subscription.unsubscribe();
  }, [client]);
}

export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: async (): Promise<Session | null> => {
      if (!supabase) return null;
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data.session;
    },
    staleTime: Infinity,
    retry: false,
  });
}

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error('Login indisponível');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  const result = await supabase?.auth.signOut({ scope: 'local' });
  if (result?.error) throw result.error;
}
