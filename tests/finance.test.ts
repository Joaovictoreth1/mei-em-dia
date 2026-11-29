import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { brl, localDate, monthKey, parseCents, summarize, YEAR_LIMIT, type Transaction } from '../src/utils/finance.ts';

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

test('calcula saldo, entradas brutas e projeção sem misturar anos ou meses futuros', () => {
  const entry = (date: string, cents: number, kind: Transaction['kind'] = 'entrada'): Transaction =>
    ({ date, cents, kind, id: date + kind, title: 'Bolo', category: 'Vendas', method: 'Pix' });
  const now = new Date(2026, 2, 10);
  const report = summarize([
    entry('2025-12-31', 90000),
    entry('2026-01-02', 60000),
    entry('2026-03-10', 120000),
    entry('2026-03-10', 15000, 'saida'),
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
