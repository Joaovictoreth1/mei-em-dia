const MeiFinance = (() => {
  const LIMIT = 8_100_000;
  const GOAL = 700_000;
  const CATEGORIES = {
    income: ['Vendas', 'Serviços', 'Outras entradas'],
    expense: ['Materiais', 'Embalagens', 'Transporte', 'Outras despesas'],
  };
  const UF = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
  const labels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' });
  const brl = cents => money.format(cents / 100);
  const dayKey = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const shortDate = date => date.slice(8, 10) + '/' + date.slice(5, 7);
  const monthKey = date => dayKey(date).slice(0, 7);
  const todayNumber = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  function parseAmount(value) {
    const str = String(value ?? '').trim();
    if (!/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(str) && !/^\d+\.\d{1,2}$/.test(str)) return null;
    const number = str.includes(',') ? Number(str.replaceAll('.', '').replace(',', '.')) :
      /^\d{1,3}(?:\.\d{3})+$/.test(str) ? Number(str.replaceAll('.', '')) : Number(str);
    const cents = Math.round(number * 100);
    return cents >= 0 && cents <= 999_999_999 ? cents : null;
  }
  function limit(annual, cap = LIMIT) {
    const ratio = annual / cap;
    const level = ratio >= 1 ? 'reached' : ratio >= .9 ? 'close' : ratio >= .7 ? 'watch' : 'normal';
    const remaining = Math.max(0, cap - annual);
    const messages = { normal: 'Dentro da faixa de acompanhamento.', watch: 'Atenção: você já usou pelo menos 70% do limite.', close: 'Alerta: você já usou pelo menos 90% do limite.', reached: 'Limite atingido ou ultrapassado. Procure orientação contábil.' };
    return { percent: Math.floor(annual * 100 / cap), level, remaining, message: messages[level] };
  }
  const openingLimit = month => (13 - month) * (LIMIT / 12);
  const dasEstimate = (wage, kind) => Math.round(wage * .05) + ({ commerce: 100, services: 500, both: 600 })[kind];
  function das(now, paidMonths) {
    const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const due = new Date(now.getFullYear(), now.getMonth(), 20);
    while ([0, 6].includes(due.getDay())) due.setDate(due.getDate() + 1);
    const days = todayNumber(due) - todayNumber(now);
    const date = shortDate(dayKey(due));
    const count = Math.abs(days) + (Math.abs(days) === 1 ? ' dia' : ' dias');
    const key = monthKey(previous);
    return { key, label: monthName.format(previous), days, paid: paidMonths.includes(key),
      reminder: days === 0 ? 'Vencimento estimado hoje (' + date + ').' : days < 0 ? 'Prazo estimado passou há ' + count + ' (' + date + ').' : 'Faltam ' + count + ' para o vencimento estimado (' + date + ').' };
  }
  function summarize(entries, now) {
    const month = monthKey(now);
    const year = month.slice(0, 4);
    const months = Array.from({ length: now.getMonth() + 1 }, () => 0);
    let income = 0, expenses = 0;
    for (const entry of entries) {
      if (entry.date > dayKey(now)) continue;
      const key = entry.date.slice(0, 7);
      if (key === month) {
        if (entry.kind === 'income') income += entry.cents;
        else expenses += entry.cents;
      }
      if (entry.kind === 'income' && key.startsWith(year + '-')) {
        const index = Number(key.slice(5)) - 1;
        if (index >= 0 && index < months.length) months[index] += entry.cents;
      }
    }
    const annual = months.reduce((sum, value) => sum + value, 0);
    return { income, expenses, balance: income - expenses, annual, projection: Math.round(annual / months.length * 12), months };
  }
  function seed(activity, now) {
    const suggestions = {
      'Alimentação': ['Encomenda de fim de semana', 'Doces e salgados'],
      'Comércio': ['Pedido da loja', 'Venda no balcão'],
      'Beleza e bem-estar': ['Pacote de atendimentos', 'Atendimento avulso'],
      'Serviços': ['Serviço concluído', 'Atendimento de cliente'],
      'Artesanato': ['Encomenda de peças', 'Venda na feira'],
    };
    const [first, second] = suggestions[activity] ?? ['Pedido confirmado', 'Atendimento de cliente'];
    const services = ['Serviços', 'Beleza e bem-estar'].includes(activity);
    const revenue = services ? 'Serviços' : 'Vendas';
    const row = (id, days, kind, cents, description, category, method) =>
      ({ id, date: dayKey(new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - days))), kind, cents, description, category, method });
    return [
      row('seed-1', 0, 'income', 38500, first, revenue, 'Pix'),
      row('seed-2', 1, 'expense', 12450, 'Compra de materiais', 'Materiais', 'Pix'),
      row('seed-3', 2, 'income', 23500, second, revenue, 'Dinheiro'),
      row('seed-4', 3, 'income', 558000, 'Fechamento parcial de pedidos', revenue, 'Pix'),
      row('seed-5', 4, 'expense', 59800, 'Reposição de insumos', 'Materiais', 'Dinheiro'),
      ...Array.from({ length: now.getMonth() }, (_, i) => ({
        id: 'seed-history-' + i, date: dayKey(new Date(now.getFullYear(), now.getMonth() - i - 1, 15)),
        kind: 'income', cents: 588000 + (i * 76117 % 138000), description: 'Fechamento de pedidos do mês', category: revenue, method: 'Pix',
      })),
    ];
  }
  return { LIMIT, GOAL, CATEGORIES, UF, labels, brl, dayKey, shortDate, monthKey, monthName, parseAmount, limit, openingLimit, dasEstimate, das, summarize, seed };
})();

if (typeof module !== 'undefined') module.exports = MeiFinance;
