import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { shareWebReceipt } from '../src/utils/shareReceipt.ts';

const title = 'Recibo';
const text = 'Entrada de R$ 10,00';

test('compartilha pelo navegador sem copiar quando o envio funciona ou é cancelado', async () => {
  const clipboard = { writeText: async () => assert.fail('não deve copiar') } as unknown as Clipboard;
  const share = async (data?: ShareData) => assert.deepEqual(data, { title, text });
  assert.equal(await shareWebReceipt({ share, clipboard }, title, text), 'shared');
  const cancelled = async () => { throw new DOMException('Cancelado', 'AbortError'); };
  assert.equal(await shareWebReceipt({ share: cancelled, clipboard }, title, text), 'cancelled');
});

test('copia o recibo se o compartilhamento estiver ausente ou bloqueado', async () => {
  const clipboard = { writeText: async (value: string) => assert.equal(value, text) } as Clipboard;
  const share = async () => { throw new DOMException('Bloqueado', 'NotAllowedError'); };
  assert.equal(await shareWebReceipt({ clipboard }, title, text), 'copied');
  assert.equal(await shareWebReceipt({ share, clipboard }, title, text), 'copied');
  assert.equal(await shareWebReceipt({ share }, title, text), 'unavailable');
});
