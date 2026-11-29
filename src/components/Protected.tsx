import { Redirect } from 'expo-router';
import { useSyncExternalStore, type ReactNode } from 'react';
import { useSession } from '../services/supabase';
import { useMeiStore } from '../store/useMeiStore';
import { Screen, StateCard } from './ui';

const subscribe = (callback: () => void) => {
  const start = useMeiStore.persist.onHydrate(callback);
  const end = useMeiStore.persist.onFinishHydration(callback);
  return () => { start(); end(); };
};

export function useHydrated() {
  return useSyncExternalStore(subscribe, useMeiStore.persist.hasHydrated, () => false);
}

export function Protected({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const demo = useMeiStore((state) => state.demo);
  const session = useSession();
  if (!hydrated || (!demo && session.isPending)) {
    return <Screen><StateCard loading title="Preparando seu espaço…" /></Screen>;
  }
  if (!demo && !session.data) return <Redirect href="/" />;
  return children;
}
