import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import finance from '../landing/finance.js';
import tools from '../landing/tools.js';
import { configure, sanitizeInput } from '../server/assistant.mjs';
import { createSite } from '../server/index.mjs';

const sample = { activity: 'Alimentação', uf: 'PE', income: 620000, expenses: 72250, annual: 7165265, projection: 7816653, goal: 700000, dasPaid: false, dasDays: -9 };
const question = 'Como está meu caixa?';
const environment = { API_KEY: 'chave-de-teste', AI_PROVIDER: 'compatible', AI_MODEL: 'modelo-teste', AI_BASE_URL: 'https://example.test/v1' };
const post = (base, data, extra) => fetch(base + '/api/assistente', {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...extra }, body: JSON.stringify(data),
});

test('Pix valida a chave e gera BR Code com campos EMV e CRC16 CCITT-FALSE', () => {
  const charge = { type: 'email', key: 'pix@example.com', name: 'Ana MEI', city: 'São Pau', amount: 4990 };
  const expected = '00020126370014br.gov.bcb.pix0115pix@example.com520400005303986540549.905802BR5907ANA MEI6007SAO PAU62070503***6304';
  assert.equal(tools.crc16('123456789'), '29B1');
  assert.equal(tools.pixPayload(charge), expected + 'DC4E');
  assert.ok(!tools.pixPayload({ ...charge, amount: null }).includes('5405'));
  assert.ok(tools.pixPayload({ ...charge, type: 'phone', key: '+55 (81) 99999-0000' }).includes('+5581999990000'));
  assert.equal(tools.pixPayload({ ...charge, key: 'sem-arroba' }), null);
  assert.equal(tools.pixPayload({ ...charge, amount: 0 }), null);
});

test('CSV exporta valores BRL, conserva aspas e não ativa fórmulas de planilha', () => {
  const content = tools.csv([
    { date: '2026-11-29', kind: 'income', description: 'Venda "feira"; Pix', category: 'Vendas', method: 'Pix', cents: 18000 },
    { date: '2026-11-29', kind: 'expense', description: ' =1+1', category: 'Materiais', method: 'Dinheiro', cents: 4500 },
  ]);
  assert.equal(content, '\uFEFF"Data";"Tipo";"Descrição";"Categoria";"Pagamento";"Valor (R$)"\r\n' +
    '"2026-11-29";"Entrada";"Venda ""feira""; Pix";"Vendas";"Pix";"180,00"\r\n' +
    '"2026-11-29";"Despesa";"\' =1+1";"Materiais";"Dinheiro";"-45,00"\r\n');
});

async function run(t, options) {
  const { server } = createSite(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
}

test('landing serve as duas resoluções das fotos WebP e inclui ambas no cache offline', async t => {
  const base = await run(t, { env: {} });
  const html = await (await fetch(base)).text();
  const worker = await (await fetch(base + '/service-worker.js')).text();
  const photos = new Set([...html.matchAll(/\.\/img\/[a-z]+-(?:480|960)\.webp/g)].map(([path]) => path));
  assert.equal(photos.size, 12);
  await Promise.all([...photos].map(async path => {
    const image = await fetch(new URL(path, base));
    assert.equal(image.status, 200, path);
    assert.equal(image.headers.get('content-type'), 'image/webp');
    const bytes = Buffer.from(await image.arrayBuffer());
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(worker.includes("'" + path + "'"), path);
  }));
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
  assert.equal(finance.monthKey(date), '2027-01');
  const base = finance.seed('Alimentação', date);
  const totals = finance.summarize(base, date);
  assert.equal(totals.income, 620_000);
  assert.equal(totals.expenses, 72_250);
  assert.equal(totals.annual, 620_000);
  assert.equal(finance.das(date, ['2026-12']).paid, true);
  assert.equal(finance.das(new Date(2026, 11, 20), []).days, 1);
});

test('configuração rejeita chave sem provedor reconhecível e URLs sem HTTPS', () => {
  assert.match(configure({ API_KEY: 'chave-sem-assinatura' }).error, /Provedor não identificado/);
  assert.match(configure({ ...environment, AI_BASE_URL: 'http://example.test/' }).error, /inválidos/);
  assert.deepEqual(sanitizeInput({ question, context: { ...sample, email: 'teste@exemplo.com' } }), { question, context: sample });
  assert.equal(sanitizeInput({ question: 'x'.repeat(601) }), null);
  assert.equal(sanitizeInput({ question, context: { ...sample, annual: '71800' } }), null);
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
