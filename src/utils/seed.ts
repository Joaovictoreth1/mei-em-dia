import { localDate, type Transaction } from './finance';

export const demoProfile = { name: 'Ana Souza', business: 'Confeiteira · Recife, PE' };
export const DAS_EXAMPLE = 7_600;

export function seedTransactions(now = new Date()): Transaction[] {
  const date = (day: number, monthsAgo = 0) => {
    const month = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    month.setDate(monthsAgo ? day : Math.max(1, now.getDate() - day));
    return localDate(month);
  };
  const recent: Transaction[] = [
    { id: 'demo-1', title: 'Bolo de aniversário', kind: 'entrada', cents: 28500, category: 'Vendas', method: 'Pix', date: date(0) },
    { id: 'demo-2', title: 'Compra no mercado', kind: 'saida', cents: 9450, category: 'Ingredientes', method: 'Pix', date: date(1) },
    { id: 'demo-3', title: 'Brownies para evento', kind: 'entrada', cents: 42000, category: 'Vendas', method: 'Pix', date: date(2) },
    { id: 'demo-4', title: 'Kits de festa do mês', kind: 'entrada', cents: 413000, category: 'Vendas', method: 'Pix', date: date(3) },
    { id: 'demo-5', title: 'Docinhos por encomenda', kind: 'entrada', cents: 136500, category: 'Vendas', method: 'Dinheiro', date: date(4) },
    { id: 'demo-6', title: 'Caixas para encomendas', kind: 'saida', cents: 62800, category: 'Embalagens', method: 'Dinheiro', date: date(5) },
  ];
  const previous = Array.from({ length: now.getMonth() }, (_, index): Transaction => ({
    id: `demo-mês-${index}`, title: 'Encomendas do mês', kind: 'entrada',
    cents: 588000 + ((index * 76117) % 138000), category: 'Vendas', method: 'Pix', date: date(18, index + 1),
  }));
  return [...recent, ...previous];
}
