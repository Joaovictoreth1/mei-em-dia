import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useMeiStore } from '../store/useMeiStore';
import type { Transaction } from '../utils/finance';
import { seedTransactions } from '../utils/seed';
import { supabase, useSession } from './supabase';

const demoSeed = seedTransactions();
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
type Ledger = { transactions: Transaction[]; paidMonths: string[] };
const ledgerKey = (id?: string) => ['ledger', id] as const;

export function useLedger() {
  const demo = useMeiStore((state) => state.demo);
  const localTransactions = useMeiStore((state) => state.demoTransactions);
  const localPaidMonths = useMeiStore((state) => state.demoPaidMonths);
  const session = useSession();
  const userId = session.data?.user.id;
  const demoQuery = useQuery({
    queryKey: ['demo-ledger'],
    queryFn: async () => {
      await pause(340);
      return demoSeed;
    },
    enabled: demo && localTransactions === null,
    staleTime: Infinity,
    retry: false,
  });
  useEffect(() => {
    if (demo && (demoQuery.data || demoQuery.isError)) {
      useMeiStore.getState().initializeDemo(demoQuery.data ?? demoSeed);
    }
  }, [demo, demoQuery.data, demoQuery.isError]);
  const remote = useQuery({
    queryKey: ledgerKey(userId),
    enabled: !demo && Boolean(userId),
    queryFn: async (): Promise<Ledger> => {
      if (!supabase || !userId) throw new Error('Conta indisponível');
      const [transactions, payments] = await Promise.all([
        supabase.from('transactions').select('id,title,kind,cents,category,method,date')
          .eq('owner', userId).order('date', { ascending: false }).order('created_at', { ascending: false }),
        supabase.from('das_payments').select('month').eq('owner', userId),
      ]);
      if (transactions.error || payments.error) throw new Error('Não foi possível carregar o caixa');
      return { transactions: transactions.data as Transaction[], paidMonths: payments.data.map((row) => row.month) };
    },
    retry: false,
  });
  return demo ? {
    data: localTransactions ? { transactions: localTransactions, paidMonths: localPaidMonths } : undefined,
    isPending: localTransactions === null,
    isError: false,
    refetch: demoQuery.refetch,
  } : remote;
}

export function useAddTransaction() {
  const client = useQueryClient();
  const session = useSession();
  return useMutation({
    mutationFn: async (entry: Transaction) => {
      if (useMeiStore.getState().demo) {
        await pause(230);
        useMeiStore.getState().addDemoTransaction(entry, demoSeed);
        return;
      }
      const owner = session.data?.user.id;
      if (!supabase || !owner) throw new Error('Conta indisponível');
      const { error } = await supabase.from('transactions').insert({ ...entry, owner });
      if (error) throw error;
      client.setQueryData<Ledger>(ledgerKey(owner), (ledger) =>
        ledger ? { ...ledger, transactions: [entry, ...ledger.transactions] } : undefined);
      void client.invalidateQueries({ queryKey: ledgerKey(owner) });
    },
  });
}

export function usePayDas() {
  const client = useQueryClient();
  const session = useSession();
  return useMutation({
    mutationFn: async (month: string) => {
      if (useMeiStore.getState().demo) {
        await pause(230);
        useMeiStore.getState().payDemoMonth(month);
        return;
      }
      const owner = session.data?.user.id;
      if (!supabase || !owner) throw new Error('Conta indisponível');
      const { error } = await supabase.from('das_payments').upsert({ owner, month }, { onConflict: 'owner,month', ignoreDuplicates: true });
      if (error) throw error;
      client.setQueryData<Ledger>(ledgerKey(owner), (ledger) =>
        ledger ? { ...ledger, paidMonths: [...new Set([...ledger.paidMonths, month])] } : undefined);
      void client.invalidateQueries({ queryKey: ledgerKey(owner) });
    },
  });
}
