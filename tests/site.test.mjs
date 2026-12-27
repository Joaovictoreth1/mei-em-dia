import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import finance from '../landing/finance.js';
import { configure, sanitizeInput } from '../server/assistant.mjs';
import { createSite } from '../server/index.mjs';

const sample = { activity: 'Alimentação', uf: 'PE', income: 620000, expenses: 72250, annual: 7165265, projection: 7816653, goal: 700000, dasPaid: false, dasDays: -9 };
const question = 'Como está meu caixa?';
const environment = { API_KEY: 'chave-de-teste', AI_PROVIDER: 'compatible', AI_MODEL: 'modelo-teste', AI_BASE_URL: 'https://example.test/v1' };
const post = (base, data, extra) => fetch(base + '/api/assistente', {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...extra }, body: JSON.stringify(data),
});

async function run(t, options) {
  const { server } = createSite(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
}

test('serve os arquivos da página com tipos corretos e aceita HEAD sem conteúdo', async t => {
  const base = await run(t, { env: {} });
  for (const [path, type] of [
    ['/', 'text/html'],
    ['/site.css', 'text/css'],
    ['/site.js', 'text/javascript'],
    ['/finance.js', 'text/javascript'],
  ]) {
    const url = base + path + '?v=teste';
    const get = await fetch(url);
    assert.equal(get.status, 200, path);
    assert.equal(get.headers.get('content-type'), type + '; charset=utf-8');
    assert.equal(get.headers.get('x-content-type-options'), 'nosniff');
    const body = await get.arrayBuffer();
    assert.ok(body.byteLength > 0);
    const head = await fetch(url, { method: 'HEAD' });
    assert.equal(head.status, 200, path);
    assert.equal(head.headers.get('content-type'), get.headers.get('content-type'));
    assert.equal(head.headers.get('content-length'), String(body.byteLength));
    assert.equal(await head.text(), '');
  }
  const invalidMethod = await fetch(base + '/site.js', { method: 'POST' });
  assert.equal(invalidMethod.status, 405);
  assert.equal(invalidMethod.headers.get('allow'), 'GET, HEAD');
});

test('calcula valores em reais, alerta do limite proporcional e DAS estimado', () => {
  assert.equal(finance.parseAmount('7.390,50'), 739050);
  assert.equal(finance.parseAmount('180.50'), 18050);
  assert.equal(finance.parseAmount('1.000'), 100000);
  assert.equal(finance.parseAmount('1e7'), null);
  assert.equal(finance.parseAmount('-0,20'), null);
  assert.equal(finance.openingLimit(7), 4_050_000);
  assert.equal(finance.limit(2_835_000, finance.openingLimit(7)).level, 'watch');
  assert.equal(finance.limit(3_645_000, finance.openingLimit(7)).level, 'close');
  assert.equal(finance.dasEstimate(162100, 'both'), 8705);
});

test('soma apenas receitas no teto e transporta a competência do DAS entre anos', () => {
  const date = new Date(2027, 0, 21);
  const base = finance.seed('Alimentação', date);
  const totals = finance.summarize(base, date);
  assert.equal(totals.income, 620_000);
  assert.equal(totals.expenses, 72_250);
  assert.equal(totals.annual, 620_000);
  assert.equal(finance.das(date, ['2026-12']).paid, true);
  assert.equal(finance.das(new Date(2026, 11, 20), []).days, 1);
});

test('limita valores em centavos e calcula o teto proporcional em todos os meses de abertura', () => {
  assert.equal(finance.parseAmount('0,01'), 1);
  assert.equal(finance.parseAmount('9.999.999,99'), 999_999_999);
  assert.equal(finance.parseAmount('10.000.000,00'), null);
  assert.equal(finance.parseAmount('1.23,45'), null);
  assert.deepEqual(Array.from({ length: 12 }, (_, index) => finance.openingLimit(index + 1)), [
    8_100_000, 7_425_000, 6_750_000, 6_075_000, 5_400_000, 4_725_000,
    4_050_000, 3_375_000, 2_700_000, 2_025_000, 1_350_000, 675_000,
  ]);
  const december = finance.openingLimit(12);
  assert.equal(finance.limit(december - 1, december).remaining, 1);
  assert.equal(finance.limit(december - 1, december).level, 'close');
  assert.equal(finance.limit(december, december).level, 'reached');
});

test('configuração rejeita chave sem provedor reconhecível e URLs sem HTTPS', () => {
  assert.match(configure({ API_KEY: 'chave-sem-assinatura' }).error, /Provedor não identificado/);
  assert.match(configure({ ...environment, AI_BASE_URL: 'http://example.test/' }).error, /inválidos/);
  assert.deepEqual(sanitizeInput({ question, context: { ...sample, email: 'teste@exemplo.com' } }), { question, context: sample });
  assert.equal(sanitizeInput({ question: 'x'.repeat(601) }), null);
  assert.equal(sanitizeInput({ question, context: { ...sample, annual: '71800' } }), null);
});

test('sanitização aceita perguntas com 600 caracteres depois de remover espaços', () => {
  const question = 'x'.repeat(600);
  assert.deepEqual(sanitizeInput({ question: ' ' + question + ' ' }), { question, context: null });
  assert.equal(sanitizeInput({ question: '   ' }), null);
});

test('landing and assistant advertise different supported methods', async t => {
  const base = await run(t, { env: {} });
  for (const [path, method, allowed] of [['/', 'POST', 'GET, HEAD'], ['/api/assistente', 'GET', 'POST']]) {
    const response = await fetch(base + path, { method });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), allowed);
  }
});

test('an unavailable assistant response is not cacheable', async t => {
  const base = await run(t, { env: {} });
  const response = await post(base, { question });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('proxy NVIDIA usa a rota NIM e permite configurar o modelo', async t => {
  const env = { API_KEY: 'chave-de-teste-nvidia', AI_PROVIDER: 'nvidia' };
  assert.equal(configure({ ...env, AI_MODEL: 'google/gemma-3-4b-it' }).model, 'google/gemma-3-4b-it');
  const base = await run(t, { env, fetcher: async (url, init) => {
    assert.equal(url, 'https://integrate.api.nvidia.com/v1/chat/completions');
    assert.equal(init.headers.Authorization, 'Bearer chave-de-teste-nvidia');
    assert.equal(JSON.parse(init.body).model, 'nvidia/nemotron-3.5-bolt-e4b');
    return Response.json({ choices: [{ message: { content: 'Acompanhe as entradas e despesas.' } }] });
  } });
  const response = await post(base, { question, context: sample });
  assert.equal(response.status, 200);
  assert.match((await response.json()).answer, /Acompanhe as entradas e despesas/);
});

test('proxy reúne todos os blocos de texto visíveis do provedor', async t => {
  const cases = [
    ['anthropic', { content: [
      { type: 'thinking', thinking: 'Não exibir' },
      { type: 'text', text: 'Confira as entradas.' },
      { type: 'text', text: 'Compare com as despesas.' },
    ] }],
    ['google', { candidates: [{ content: { parts: [
      { thought: true, text: 'Não exibir' },
      { functionCall: { name: 'ignored' } },
      { text: 'Confira as entradas.' },
      { text: 'Compare com as despesas.' },
    ] } }] }],
  ];
  for (const [provider, payload] of cases) {
    const base = await run(t, {
      env: { API_KEY: 'chave-de-teste', AI_PROVIDER: provider },
      fetcher: async () => Response.json(payload),
    });
    const response = await post(base, { question });
    assert.equal(response.status, 200, provider);
    const { answer } = await response.json();
    assert.match(answer, /Confira as entradas\./);
    assert.match(answer, /Compare com as despesas\./);
    assert.doesNotMatch(answer, /Não exibir/);
  }
});

test('proxy encaminha contexto agregado, não devolve a chave e limita abuso', async t => {
  let attempts = 0;
  const base = await run(t, { env: environment, fetcher: async (url, init) => {
    attempts++;
    assert.equal(url, 'https://example.test/v1/chat/completions');
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers.Authorization, 'Bearer chave-de-teste');
    const request = JSON.parse(init.body);
    assert.equal(request.model, 'modelo-teste');
    assert.equal(request.messages[1].content, question);
    assert.match(request.messages[0].content, /Alimentação; UF: PE/);
    assert.doesNotMatch(init.body, /pessoa@local\.test|Negócio privado/);
    return Response.json({ choices: [{ message: { content: 'Confira suas maiores despesas do mês.' } }] });
  } });
  assert.equal((await fetch(base + '/')).status, 200);
  assert.equal((await fetch(base + '/.env')).status, 404);
  const response = await post(base, { question, context: { ...sample, business: 'Negócio privado', email: 'pessoa@local.test' } });
  assert.equal(response.status, 200);
  const reply = await response.text();
  assert.match(reply, /Confira suas maiores despesas/);
  assert.match(reply, /não substitui orientação contábil/);
  assert.doesNotMatch(reply, /chave-de-teste/);
  assert.equal((await post(base, { question }, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await post(base, { question: 'x'.repeat(4200) })).status, 413);
  for (let n = 1; n < 10; n++) assert.equal((await post(base, { question, context: sample })).status, 200);
  assert.equal((await post(base, { question, context: sample })).status, 429);
  assert.equal(attempts, 10);
});

test('proxy retorna status de indisponibilidade sem configuração ou com falha do provedor', async t => {
  const local = await run(t, { env: {} });
  assert.equal((await post(local, { question })).status, 503);
  const configured = await run(t, { env: environment, fetcher: async () => new Response('', { status: 401 }) });
  assert.equal((await post(configured, { question })).status, 502);
});

test('proxy informa os segundos restantes no limite e libera no início da próxima janela', async t => {
  let now = 0;
  const base = await run(t, {
    env: environment,
    clock: () => now,
    fetcher: async () => Response.json({ choices: [{ message: { content: 'Confira seu caixa.' } }] }),
  });
  for (let n = 0; n < 10; n++) assert.equal((await post(base, { question })).status, 200);
  now = 56_001;
  const limited = await post(base, { question });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '4');
  now = 60_000;
  assert.equal((await post(base, { question })).status, 200);
});
