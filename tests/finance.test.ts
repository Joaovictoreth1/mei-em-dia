import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { brl, dasDeadline, filterTransactions, goalProgress, limitStatus, localDate, monthKey, parseCents, summarize, trackedDas, YEAR_LIMIT, type Transaction } from '../src/utils/finance.ts';

test('converte o campo de valor em centavos e formata em reais', () => {
  assert.equal(parseCents('R$ 1.234,56'), 123456);
  assert.equal(parseCents(''), 0);
  assert.equal(parseCents('1234567890'), 123456789);
  assert.equal(brl(123456).replace(/\s/g, ' '), 'R$ 1.234,56');
});

test('mantém a data local ao marcar o mês da guia ou lançar uma venda', () => {
  const date = new Date(2026, 0, 5, 23, 30);
  assert.equal(localDate(date), '2026-01-05');
  assert.equal(monthKey(date), '2026-01');
});

test('não transforma valores negativos colados em lançamentos ou metas positivas', () => {
  for (const input of ['-1250', 'R$ -12,50', '−12,50', '(R$ 12,50)']) {
    assert.equal(parseCents(input), 0, input);
  }
  assert.equal(parseCents('1250'), 1250);
});

test('não converte notação científica nem texto colado em valores financeiros', () => {
  for (const input of ['1e5', '10 reais', 'R$ 25 em 2 parcelas', 'US$ 12,50']) {
    assert.equal(parseCents(input), 0, input);
  }
  assert.equal(parseCents('  R$\u00a012,50  '), 1250);
});

test('calcula saldo, entradas brutas e projeção sem misturar anos ou datas futuras', () => {
  const entry = (date: string, cents: number, kind: Transaction['kind'] = 'entrada'): Transaction =>
    ({ date, cents, kind, id: date + kind, title: 'Bolo', category: 'Vendas', method: 'Pix' });
  const now = new Date(2026, 2, 10);
  const report = summarize([
    entry('2025-12-31', 90000),
    entry('2026-01-02', 60000),
    entry('2026-03-10', 120000),
    entry('2026-03-10', 15000, 'saida'),
    entry('2026-03-11', 100000),
    entry('2026-03-11', 20000, 'saida'),
    entry('2026-04-02', 100000),
  ], now);
  assert.deepEqual(report.series, [60000, 0, 120000]);
  assert.equal(report.balance, 105000);
  assert.equal(report.annual, 180000);
  assert.equal(report.projected, 720000);
  assert.equal(report.remaining, YEAR_LIMIT - 180000);
  assert.equal(summarize([entry('2026-03-10', YEAR_LIMIT + 1)], now).remaining, 0);
  assert.equal(summarize([], now).projected, 0);
});

test('mantém os meses sem movimento na série e na média de projeção', () => {
  const entry: Transaction = { id: 'a', title: 'Venda', date: '2026-02-10', cents: 30_000, kind: 'entrada', category: 'Vendas', method: 'Pix' };
  const summary = summarize([entry], new Date(2026, 2, 15));
  assert.deepEqual(summary.series, [0, 30_000, 0]);
  assert.equal(summary.projected, 120_000);
  assert.equal(summary.income, 0);
});

test('desconsidera despesas ao calcular o faturamento anual', () => {
  const expense: Transaction = { id: 's', title: 'Material', date: '2026-01-02', cents: 2_000, kind: 'saida', category: 'Outros', method: 'Pix' };
  const summary = summarize([expense], new Date(2026, 0, 3));
  assert.equal(summary.balance, -2_000);
  assert.equal(summary.annual, 0);
  assert.equal(summary.remaining, YEAR_LIMIT);
});

test('alerta exatamente nos limiares de 70%, 90% e 100% do teto', () => {
  assert.deepEqual(limitStatus(5_669_999), { percent: 69, level: 'normal' });
  assert.deepEqual(limitStatus(5_670_000), { percent: 70, level: 'watch' });
  assert.deepEqual(limitStatus(7_289_999), { percent: 89, level: 'watch' });
  assert.deepEqual(limitStatus(7_290_000), { percent: 90, level: 'close' });
  assert.deepEqual(limitStatus(YEAR_LIMIT), { percent: 100, level: 'reached' });
});

test('calcula progresso da meta sem saldo restante negativo', () => {
  assert.deepEqual(goalProgress(6_200_00, 7_000_00), { percent: 88, remaining: 80_000, reached: false });
  assert.deepEqual(goalProgress(730_000, 700_000), { percent: 104, remaining: 0, reached: true });
});

test('acompanha a última competência concluída, inclusive virada de ano e fins de semana', () => {
  const sunday = new Date(2026, 11, 20, 23);
  assert.deepEqual(dasDeadline(new Date(2026, 10, 1), sunday), { date: '2026-12-21', daysLeft: 1 });
  assert.equal(trackedDas(sunday, []).month, '2026-11');
  assert.equal(trackedDas(sunday, ['2026-11']).paid, true);
  assert.equal(trackedDas(new Date(2026, 11, 21), []).daysLeft, 0);
  assert.equal(trackedDas(new Date(2026, 11, 22), []).daysLeft, -1);
  const january = trackedDas(new Date(2027, 0, 19), []);
  assert.equal(january.month, '2026-12');
  assert.equal(january.date, '2027-01-20');
});

test('leva o vencimento de sábado para segunda sem contar horas do dia', () => {
  const competence = new Date(2026, 4, 1);
  assert.deepEqual(dasDeadline(competence, new Date(2026, 5, 20, 23, 59)), {
    date: '2026-06-22', daysLeft: 2,
  });
});

test('filtra a categoria sem alterar a ordem e admite resultado vazio', () => {
  const sale: Transaction = { id: 'x', title: 'Bolo', date: '2026-11-10', cents: 3000, kind: 'entrada', category: 'Vendas', method: 'Pix' };
  const expense: Transaction = { ...sale, id: 'y', kind: 'saida', category: 'Embalagens' };
  const entries = [sale, expense];
  assert.deepEqual(filterTransactions(entries, null), entries);
  assert.deepEqual(filterTransactions(entries, 'Embalagens'), [expense]);
  assert.deepEqual(filterTransactions(entries, 'Transporte'), []);
});
