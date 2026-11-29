const MeiTools = (() => {
  const field = (id, value) => id + String(value.length).padStart(2, '0') + value;

  function crc16(value) {
    let crc = 0xffff;
    for (const byte of new TextEncoder().encode(value)) {
      crc ^= byte << 8;
      for (let i = 0; i < 8; i++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
    return crc.toString(16).padStart(4, '0').toUpperCase();
  }

  function pixKey(type, value) {
    const key = value.trim();
    if (type === 'cpf' || type === 'cnpj') {
      const digits = key.replace(/[./ -]/g, '');
      const expected = type === 'cpf' ? 11 : 14;
      return new RegExp('^\\d{' + expected + '}$').test(digits) ? digits : '';
    }
    if (type === 'phone') {
      const phone = key.replace(/[() -]/g, '');
      return /^\+55[1-9][0-9]{9,10}$/.test(phone) ? phone : '';
    }
    if (type === 'email') return key.length <= 77 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(key) ? key.toLowerCase() : '';
    return type === 'random' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key) ? key.toLowerCase() : '';
  }

  function merchantText(value, length) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
      .replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, length).trimEnd();
  }

  function pixPayload({ type, key, name, city, amount }) {
    const account = pixKey(type, key), receiver = merchantText(name, 25), locality = merchantText(city, 15);
    if (!account || !receiver || !locality || (amount != null && (!Number.isSafeInteger(amount) || amount < 1 || amount > 999_999_999))) return null;
    const info = field('00', 'br.gov.bcb.pix') + field('01', account);
    const payload = field('00', '01') + field('26', info) + field('52', '0000') + field('53', '986') +
      (amount == null ? '' : field('54', (amount / 100).toFixed(2))) + field('58', 'BR') +
      field('59', receiver) + field('60', locality) + field('62', field('05', '***')) + '6304';
    return payload + crc16(payload);
  }

  function csv(entries) {
    const cell = (value, untrusted = false) => {
      const text = String(value);
      const safe = untrusted && /^\s*[=+\-@\t\r\n]/.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const rows = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Pagamento', 'Valor (R$)'].map(value => cell(value)).join(';')];
    for (const row of entries) {
      const amount = ((row.kind === 'income' ? row.cents : -row.cents) / 100).toFixed(2).replace('.', ',');
      rows.push([cell(row.date, true), cell(row.kind === 'income' ? 'Entrada' : 'Despesa'),
        cell(row.description, true), cell(row.category, true), cell(row.method, true), cell(amount)].join(';'));
    }
    return '\uFEFF' + rows.join('\r\n') + '\r\n';
  }

  return { crc16, pixPayload, csv };
})();

if (typeof module !== 'undefined') module.exports = MeiTools;
