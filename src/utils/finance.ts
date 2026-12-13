export type TransactionKind = 'entrada' | 'saida';
export type Transaction = {
  id: string;
  title: string;
  kind: TransactionKind;
  cents: number;
  category: string;
  method: 'Pix' | 'Dinheiro';
  date: string;
};

export const YEAR_LIMIT = 8_100_000;
export const DEFAULT_GOAL = 700_000;
export const CATEGORIES = {
  entrada: ['Vendas', 'Serviços', 'Outras entradas'],
  saida: ['Ingredientes', 'Embalagens', 'Transporte', 'Outras despesas'],
} as const;
export const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const brl = (cents: number) => currency.format(cents / 100);
export const parseCents = (text: string) =>
  /^(?:R\$\s*)?[\d.,\s]*$/.test(text.trim()) ? Number(text.replace(/\D/g, '').slice(0, 9)) : 0;
export const localDate = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
export const monthKey = (date = new Date()) => localDate(date).slice(0, 7);
export const monthLabel = (date = new Date()) => new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(date);
export const dayLabel = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
export const fullDateLabel = (date: string) => `${dayLabel(date)}/${date.slice(0, 4)}`;

export function limitStatus(annualCents: number): { percent: number; level: 'normal' | 'watch' | 'close' | 'reached' } {
  const ratio = annualCents / YEAR_LIMIT;
  const level = ratio >= 1 ? 'reached' : ratio >= 0.9 ? 'close' : ratio >= 0.7 ? 'watch' : 'normal';
  return {
    percent: Math.floor(annualCents * 100 / YEAR_LIMIT),
    level,
  };
}

export function goalProgress(income: number, goal: number) {
  const percent = Math.floor(income / goal * 100);
  return { percent, remaining: Math.max(0, goal - income), reached: income >= goal };
}

const calendarDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

export function dasDeadline(competence: Date, today: Date) {
  const due = new Date(competence.getFullYear(), competence.getMonth() + 1, 20);
  while (due.getDay() === 0 || due.getDay() === 6) due.setDate(due.getDate() + 1);
  return { date: localDate(due), daysLeft: calendarDay(due) - calendarDay(today) };
}

export function trackedDas(today: Date, paidMonths: string[]) {
  const competence = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const month = monthKey(competence);
  return { month, label: monthLabel(competence), paid: paidMonths.includes(month), ...dasDeadline(competence, today) };
}

export function filterTransactions(transactions: Transaction[], category: string | null) {
  return category === null ? transactions : transactions.filter((entry) => entry.category === category);
}

export function summarize(transactions: Transaction[], now = new Date()) {
  const today = localDate(now);
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);
  const series = Array.from({ length: now.getMonth() + 1 }, () => 0);
  let income = 0;
  let expense = 0;
  for (const entry of transactions) {
    if (entry.date > today) continue;
    const entryMonth = entry.date.slice(0, 7);
    if (entryMonth === month) {
      if (entry.kind === 'entrada') income += entry.cents;
      else expense += entry.cents;
    }
    if (entry.kind === 'entrada' && entryMonth.startsWith(year + '-')) {
      const index = Number(entryMonth.slice(5, 7)) - 1;
      if (index >= 0 && index < series.length) series[index] += entry.cents;
    }
  }
  const annual = series.reduce((total, amount) => total + amount, 0);
  return {
    income, expense, balance: income - expense, annual, series,
    projected: Math.round(annual / series.length * 12),
    usage: annual / YEAR_LIMIT,
    remaining: Math.max(0, YEAR_LIMIT - annual),
  };
}
