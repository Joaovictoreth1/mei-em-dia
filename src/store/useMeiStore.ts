import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Transaction } from '../utils/finance';

type MeiState = {
  demo: boolean;
  demoTransactions: Transaction[] | null;
  demoPaidMonths: string[];
  notice: string | null;
  setDemo: (demo: boolean) => void;
  initializeDemo: (seed: Transaction[]) => void;
  addDemoTransaction: (entry: Transaction, seed: Transaction[]) => void;
  payDemoMonth: (month: string) => void;
  setNotice: (notice: string | null) => void;
};

export const useMeiStore = create<MeiState>()(persist((set) => ({
  demo: false,
  demoTransactions: null,
  demoPaidMonths: [],
  notice: null,
  setDemo: (demo) => set({ demo, notice: null }),
  initializeDemo: (seed) => set((state) => ({ demoTransactions: state.demoTransactions ?? seed })),
  addDemoTransaction: (entry, seed) => set((state) => ({ demoTransactions: [entry, ...(state.demoTransactions ?? seed)] })),
  payDemoMonth: (month) => set((state) => ({
    demoPaidMonths: state.demoPaidMonths.includes(month) ? state.demoPaidMonths : [...state.demoPaidMonths, month],
  })),
  setNotice: (notice) => set({ notice }),
}), {
  name: 'mei-em-dia-v1',
  storage: createJSONStorage(() => AsyncStorage),
  partialize: ({ demo, demoTransactions, demoPaidMonths }) => ({ demo, demoTransactions, demoPaidMonths }),
}));
