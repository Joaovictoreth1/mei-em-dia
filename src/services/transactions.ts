import type { SupabaseClient } from '@supabase/supabase-js';
import type { Transaction } from '../utils/finance';

const pageSize = 500;

export async function loadTransactions(client: SupabaseClient, owner: string): Promise<Transaction[]> {
  const entries: Transaction[] = [];
  let total: number | null = null;
  let offset = 0;
  while (true) {
    const { data, error, count } = await client.from('transactions')
      .select('id,title,kind,cents,category,method,date', offset === 0 ? { count: 'exact' } : {})
      .eq('owner', owner).order('date', { ascending: false }).order('created_at', { ascending: false })
      .order('id').range(offset, offset + pageSize - 1);
    if (error || !data) throw new Error('Não foi possível carregar o caixa');
    total ??= count;
    entries.push(...data);
    offset += data.length;
    if (!data.length || (total === null ? data.length < pageSize : offset >= total)) return entries;
  }
}
