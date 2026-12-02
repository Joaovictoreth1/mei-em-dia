import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { askProvider, configure, sanitizeInput } from './assistant.mjs';

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/site.css', ['site.css', 'text/css; charset=utf-8']],
  ['/site.js', ['site.js', 'text/javascript; charset=utf-8']],
  ['/finance.js', ['finance.js', 'text/javascript; charset=utf-8']],
  ['/tools.js', ['tools.js', 'text/javascript; charset=utf-8']],
  ['/vendor/qrcode.js', ['vendor/qrcode.js', 'text/javascript; charset=utf-8']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json; charset=utf-8']],
  ['/service-worker.js', ['service-worker.js', 'text/javascript; charset=utf-8']],
  ['/icons/mei.svg', ['icons/mei.svg', 'image/svg+xml']],
  ['/icons/mei-192.png', ['icons/mei-192.png', 'image/png']],
  ['/icons/mei-512.png', ['icons/mei-512.png', 'image/png']],
  ['/icons/social-preview.png', ['icons/social-preview.png', 'image/png']],
  ['/img/beleza-480.webp', ['img/beleza-480.webp', 'image/webp']],
  ['/img/beleza-960.webp', ['img/beleza-960.webp', 'image/webp']],
  ['/img/caixa-480.webp', ['img/caixa-480.webp', 'image/webp']],
  ['/img/caixa-960.webp', ['img/caixa-960.webp', 'image/webp']],
  ['/img/confeitaria-480.webp', ['img/confeitaria-480.webp', 'image/webp']],
  ['/img/confeitaria-960.webp', ['img/confeitaria-960.webp', 'image/webp']],
  ['/img/entregas-480.webp', ['img/entregas-480.webp', 'image/webp']],
  ['/img/entregas-960.webp', ['img/entregas-960.webp', 'image/webp']],
  ['/img/feira-480.webp', ['img/feira-480.webp', 'image/webp']],
  ['/img/feira-960.webp', ['img/feira-960.webp', 'image/webp']],
  ['/img/loja-480.webp', ['img/loja-480.webp', 'image/webp']],
  ['/img/loja-960.webp', ['img/loja-960.webp', 'image/webp']],
]);
const sharedHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};
const maxBody = 4096;

function json(res, status, payload, headers = {}) {
  res.writeHead(status, { ...sharedHeaders, ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0, tooBig = false;
    const chunks = [];
    req.on('data', chunk => {
      if (tooBig) return;
      size += chunk.length;
      if (size > maxBody) {
        tooBig = true;
        chunks.length = 0;
        reject(413);
      } else chunks.push(chunk);
    });
    req.on('error', () => reject(400));
    req.on('end', () => {
      if (tooBig) return;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(400); }
    });
  });
}

function rateLimiter() {
  let resetAt = 0, total = 0;
  const clients = new Map();
  return ip => {
    if (Date.now() >= resetAt) {
      resetAt = Date.now() + 60_000;
      total = 0;
      clients.clear();
    }
    const count = clients.get(ip) ?? 0;
    if (count >= 10 || total >= 40) return false;
    total++;
    clients.set(ip, count + 1);
    return true;
  };
}

export function createSite({ env = process.env, fetcher = fetch } = {}) {
  const config = configure(env);
  const allow = rateLimiter();
  const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (req, res) => {
    const path = (req.url ?? '').split('?')[0];
    if (path === '/api/assistente') {
      if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' }, { Allow: 'POST' });
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) return json(res, 415, { error: 'Envie JSON.' });
      if (req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, { error: 'Origem não permitida.' });
      if (Number(req.headers['content-length']) > maxBody) {
        req.resume();
        return json(res, 413, { error: 'Dados acima do tamanho permitido.' });
      }
      if (config.error) return json(res, 503, { error: 'Assistente online indisponível.' });
      if (!allow(req.socket.remoteAddress ?? 'unknown')) return json(res, 429, { error: 'Limite de perguntas atingido. Tente em instantes.' }, { 'Retry-After': '60' });
      let input;
      try { input = sanitizeInput(await readJson(req)); }
      catch (status) { return json(res, status === 413 ? 413 : 400, { error: 'Não foi possível ler a pergunta.' }); }
      if (!input) return json(res, 400, { error: 'Confira a pergunta e os dados enviados.' });
      try {
        const answer = await askProvider(config, input, fetcher);
        return json(res, 200, { answer });
      } catch {
        return json(res, 502, { error: 'O serviço de IA não respondeu.' });
      }
    }
    const file = files.get(path);
    if (!file) return json(res, 404, { error: 'Página não encontrada.' });
    if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'Use GET ou HEAD.' }, { Allow: 'GET, HEAD' });
    try {
      const body = await readFile(new URL('../landing/' + file[0], import.meta.url));
      res.writeHead(200, { ...sharedHeaders, 'Content-Type': file[1], 'Cache-Control': 'no-cache', 'Content-Length': body.length });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      return json(res, 500, { error: 'Não foi possível abrir a página.' });
    }
  });
  return { server, provider: config.error ? { error: config.error } : { name: config.name, model: config.model } };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { server, provider } = createSite();
  const port = Number(process.env.SITE_PORT || 8091);
  const host = process.env.SITE_HOST || '127.0.0.1';
  server.listen(port, host, () => {
    console.log(`MEI em Dia — http://${host}:${port}`);
    console.log(provider.error ? 'IA em modo local: ' + provider.error : `IA configurada: ${provider.name} (${provider.model}).`);
  });
}
