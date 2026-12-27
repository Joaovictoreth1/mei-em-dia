import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { loadTransactions } from '../src/services/transactions.ts';

const owner = '330a11d0-c0d4-4947-8497-3ed2bf0c2471';

function mockSupabase(fetch: typeof globalThis.fetch) {
  return createClient('https://example.test', 'public-key-fixture', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch },
  });
}

test('carrega todos os lançamentos do titular quando a API limita cada resposta', async () => {
  const entries = Array.from({ length: 1001 }, (_, index) => ({ id: String(index) }));
  const offsets: number[] = [];
  const client = mockSupabase(async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.pathname, '/rest/v1/transactions');
    assert.equal(url.searchParams.get('owner'), 'eq.' + owner);
    assert.equal(url.searchParams.get('order'), 'date.desc,created_at.desc,id.asc');
    const offset = Number(url.searchParams.get('offset'));
    offsets.push(offset);
    const batch = entries.slice(offset, offset + 400);
    const prefer = new Headers(init?.headers).get('prefer');
    assert.equal(prefer, offset === 0 ? 'count=exact' : null);
    return Response.json(batch, { headers: { 'Content-Range': offset + '-' + (offset + batch.length - 1) + '/' + entries.length } });
  });
  assert.deepEqual((await loadTransactions(client, owner)).map(entry => entry.id), entries.map(entry => entry.id));
  assert.deepEqual(offsets, [0, 400, 800]);
});

test('não solicita outra página quando o titular ainda não tem lançamentos', async () => {
  let requests = 0;
  const client = mockSupabase(async () => {
    requests += 1;
    return Response.json([], { headers: { 'Content-Range': '*/0' } });
  });
  assert.deepEqual(await loadTransactions(client, owner), []);
  assert.equal(requests, 1);
});

test('encerra a consulta sem contagem quando recebe uma página incompleta', async () => {
  let requests = 0;
  const client = mockSupabase(async () => {
    requests += 1;
    return Response.json([{ id: 'unico' }]);
  });
  assert.deepEqual((await loadTransactions(client, owner)).map(entry => entry.id), ['unico']);
  assert.equal(requests, 1);
});

test('não retorna um caixa parcial quando uma página falha', async () => {
  const client = mockSupabase(async input => {
    const offset = Number(new URL(String(input)).searchParams.get('offset'));
    return offset === 0
      ? Response.json([{ id: 'primeiro' }], { headers: { 'Content-Range': '0-0/2' } })
      : Response.json({ message: 'Falha de consulta' }, { status: 400 });
  });
  await assert.rejects(loadTransactions(client, owner), /Não foi possível carregar o caixa/);
});
