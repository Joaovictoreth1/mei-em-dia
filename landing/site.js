(() => {
  const F = MeiFinance;
  const T = MeiTools;
  const $ = id => document.getElementById(id);
  const put = (id, value) => { $(id).textContent = value; };
  const text = (tag, value, className) => {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  };
  const input = (form, name) => $(form).elements.namedItem(name);
  const storageKey = 'mei-em-dia-site-v1';
  const fresh = () => ({ profile: null, active: false, entries: [], goal: F.GOAL, paidMonths: [] });
  let state = fresh(), hasStorage = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.profile && Array.isArray(saved.entries) && Array.isArray(saved.paidMonths)) state = { ...fresh(), ...saved };
  } catch {
    hasStorage = false;
  }
  const save = () => {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); }
    catch { hasStorage = false; }
  };
  const announce = message => {
    put('workspace-status', message);
    $('workspace-status').hidden = !message;
  };
  const setOutput = (id, message, error = false) => {
    put(id, message);
    $(id).classList.toggle('error', error);
  };
  const themeKey = 'mei-em-dia-theme';
  const themePreference = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('theme-toggle').setAttribute('aria-pressed', String(dark));
  }
  function savedTheme() {
    try { return localStorage.getItem(themeKey); } catch { return null; }
  }
  applyTheme((savedTheme() ?? (themePreference.matches ? 'dark' : 'light')) === 'dark');
  themePreference.addEventListener('change', ({ matches }) => { if (!savedTheme()) applyTheme(matches); });
  $('theme-toggle').addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    applyTheme(dark);
    try { localStorage.setItem(themeKey, dark ? 'dark' : 'light'); } catch {}
  });
  if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
  let installPrompt;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    $('install-app').hidden = false;
  });
  $('install-app').addEventListener('click', async () => {
    if (!installPrompt) return;
    try { await installPrompt.prompt(); }
    finally { installPrompt = null; $('install-app').hidden = true; }
  });
  window.addEventListener('appinstalled', () => { installPrompt = null; $('install-app').hidden = true; });

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const audienceTrack = $('audience-track');
  const galleryButtons = [...document.querySelectorAll('[data-gallery]')];
  const updateGallery = () => {
    const end = audienceTrack.scrollWidth - audienceTrack.clientWidth;
    $('audience-controls').hidden = end <= 1;
    galleryButtons[0].setAttribute('aria-disabled', String(audienceTrack.scrollLeft <= 1));
    galleryButtons[1].setAttribute('aria-disabled', String(audienceTrack.scrollLeft >= end - 1));
  };
  for (const button of galleryButtons) button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const step = audienceTrack.children[1].offsetLeft - audienceTrack.children[0].offsetLeft;
    audienceTrack.scrollBy({ left: step * Number(button.dataset.gallery), behavior: motionPreference.matches ? 'instant' : 'smooth' });
  });
  audienceTrack.addEventListener('scroll', updateGallery, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(updateGallery).observe(audienceTrack);
  else window.addEventListener('resize', updateGallery);
  updateGallery();

  function countUp(node, from, to, format, duration) {
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      if (motionPreference.matches || progress === 1) { node.textContent = format(to); return; }
      node.textContent = format(Math.round(from + (to - from) * (1 - (1 - progress) ** 3)));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (motionPreference.matches) continue;
        if (target.classList.contains('hero-visual')) countUp($('mock-sum'), 543250, 561250, F.brl, 1150);
        else {
          target.classList.add('landing-reveal');
          for (const counter of target.querySelectorAll('[data-count]')) {
            countUp(counter, 0, Number(counter.dataset.count), String, 850);
          }
        }
      }
    }, { threshold: 0.12 });
    for (const target of document.querySelectorAll('#landing > :not(.hero), .hero-visual')) reveal.observe(target);
  }
  const appendOptions = (select, choices) => choices.forEach(value => select.add(new Option(value, value)));
  appendOptions(input('signup-form', 'uf'), F.UF);
  appendOptions($('category-filter'), [...F.CATEGORIES.income, ...F.CATEGORIES.expense]);
  for (const control of document.querySelectorAll('input,select')) {
    control.addEventListener('invalid', () => {
      if (control.validity.valueMissing) control.setCustomValidity('Preencha este campo.');
      else if (control.validity.typeMismatch) control.setCustomValidity('Informe um e-mail válido.');
      else if (control.validity.tooShort) control.setCustomValidity('Informe pelo menos dois caracteres.');
    });
    control.addEventListener('input', () => control.setCustomValidity(''));
  }

  function showView(focus = false) {
    const active = state.active && state.profile;
    $('landing').hidden = Boolean(active);
    $('workspace').hidden = !active;
    $('skip-link').href = active ? '#workspace' : '#landing';
    for (const item of document.querySelectorAll('.nav-links a')) item.hidden = Boolean(active);
    for (const item of document.querySelectorAll('[data-demo]')) item.hidden = Boolean(active);
    if (active) {
      render();
      announce(hasStorage ? '' : 'O navegador não permitiu salvar. Os dados ficam disponíveis enquanto esta página estiver aberta.');
    }
    if (focus) {
      (active ? $('welcome-user') : document.querySelector('.logo')).focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function openDemo() {
    $('signup-form').reset();
    setOutput('signup-error', '');
    $('resume').hidden = !state.profile;
    if (state.profile) put('resume-profile', 'Perfil salvo: ' + state.profile.business);
    $('signup').showModal();
  }
  for (const button of document.querySelectorAll('[data-demo]')) button.addEventListener('click', openDemo);
  for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => $(button.dataset.close).close());
  document.querySelector('.logo').addEventListener('click', event => {
    if (state.active) { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  function activate() {
    state.active = true;
    save();
    $('signup').close();
    clearChat();
    $('category-filter').value = '';
    showView(true);
  }
  $('resume-demo').addEventListener('click', activate);
  $('signup-form').addEventListener('submit', event => {
    event.preventDefault();
    const profile = Object.fromEntries(Array.from(new FormData(event.currentTarget), ([key, value]) => [key, String(value).trim()]));
    if (['person', 'business', 'city'].some(key => profile[key].length < 2) || !F.UF.includes(profile.uf)) {
      setOutput('signup-error', 'Confira nome, negócio, cidade e UF.', true);
      return;
    }
    if (state.profile) {
      setOutput('signup-error', 'Já existe um perfil neste navegador. Continue na sua demo e apague os dados no painel antes de criar outra.', true);
      return;
    }
    state = { ...fresh(), profile, entries: F.seed(profile.activity, new Date()) };
    activate();
  });
  function logout() {
    state.active = false;
    save();
    clearChat();
    setChat(false);
    showView(true);
  }
  $('logout').addEventListener('click', logout);
  $('reset-demo').addEventListener('click', event => {
    event.preventDefault();
    $('reset-dialog').returnValue = '';
    $('reset-dialog').showModal();
  });
  $('reset-dialog').addEventListener('close', event => {
    if (event.currentTarget.returnValue !== 'apagar') return;
    state = fresh();
    try { localStorage.removeItem(storageKey); } catch { hasStorage = false; }
    clearChat();
    setChat(false);
    showView(true);
  });

  const progress = (id, value, tone = 'normal') => {
    $(id).value = Math.min(100, Math.max(0, value));
    $(id).dataset.tone = tone;
  };
  function render() {
    const now = new Date();
    const totals = F.summarize(state.entries, now);
    const cap = F.limit(totals.annual);
    const das = F.das(now, state.paidMonths);
    const goalPercent = Math.floor(totals.income * 100 / state.goal);
    put('welcome-user', 'Olá, ' + state.profile.person.split(/\s+/)[0] + '!');
    put('business-line', [state.profile.business, state.profile.activity, state.profile.city + ' — ' + state.profile.uf].join(' · '));
    put('balance-month', 'Caixa de ' + F.monthName.format(now));
    put('balance', F.brl(totals.balance));
    put('income', F.brl(totals.income));
    put('expenses', F.brl(totals.expenses));
    put('annual', cap.percent + '% utilizado · ' + F.brl(totals.annual));
    put('annual-alert', cap.message + ' Teto anual geral: ' + F.brl(F.LIMIT) + '.');
    $('annual-alert').dataset.tone = cap.level;
    progress('annual-bar', cap.percent, cap.level);
    put('das-title', 'Guia DAS de ' + das.label);
    put('das-status', das.paid ? 'Paga' : 'Pendente');
    put('das-reminder', das.paid ? 'Pagamento registrado.' : das.reminder);
    $('das-reminder').dataset.tone = !das.paid && das.days <= 5 ? 'watch' : 'normal';
    $('pay-das').hidden = das.paid;
    put('goal-progress', F.brl(totals.income) + ' de ' + F.brl(state.goal));
    put('goal-note', goalPercent >= 100 ? 'Meta alcançada! Continue registrando.' : 'Faltam ' + F.brl(state.goal - totals.income) + ' para bater a meta.');
    progress('goal-bar', goalPercent);
    input('goal-form', 'goal').value = (state.goal / 100).toFixed(2).replace('.', ',');
    put('projection', 'Projeção anual: ' + F.brl(totals.projection));
    const max = Math.max(...totals.months, 1);
    $('monthly-chart').replaceChildren(...totals.months.map((value, i) => {
      const item = text('li', '');
      const bar = text('span', '', 'chart-bar');
      bar.style.setProperty('--height', Math.round(105 * value / max) + 'px');
      bar.title = F.labels[i] + ': ' + F.brl(value);
      item.setAttribute('aria-label', bar.title);
      item.append(bar, text('span', F.labels[i]));
      return item;
    }));
    renderList();
  }
  function renderList() {
    const category = $('category-filter').value;
    const entries = state.entries.filter(entry => !category || entry.category === category);
    $('empty-transactions').hidden = Boolean(entries.length);
    $('transaction-list').replaceChildren(...entries.slice(0, 8).map(entry => {
      const li = document.createElement('li'), info = document.createElement('div');
      info.append(text('strong', entry.description), text('span', [entry.category, entry.method, F.shortDate(entry.date)].join(' · '), 'fine'));
      li.append(info, text('span', (entry.kind === 'income' ? '+' : '−') + F.brl(entry.cents), 'entry-value' + (entry.kind === 'expense' ? ' exp' : '')));
      return li;
    }));
  }
  $('category-filter').addEventListener('change', renderList);
  $('export-csv').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([T.csv(state.entries)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mei-em-dia-lancamentos-' + F.dayKey(new Date()) + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Exportação CSV preparada com todos os lançamentos.');
  });
  function renderPrintReport() {
    if (!state.active || !state.profile) return;
    const now = new Date();
    const totals = F.summarize(state.entries, now);
    const rows = [];
    for (const entry of state.entries) {
      if (!entry.date.startsWith(F.monthKey(now) + '-')) continue;
      const row = document.createElement('tr');
      const amount = F.brl(entry.kind === 'income' ? entry.cents : -entry.cents);
      row.append(...[F.shortDate(entry.date), entry.description, entry.category, entry.method, amount].map(value => text('td', value)));
      rows.push(row);
    }
    put('print-title', 'Relatório mensal · ' + F.monthName.format(now) + ' de ' + now.getFullYear());
    put('print-business', state.profile.business);
    put('print-totals', 'Entradas: ' + F.brl(totals.income) + ' · Despesas: ' + F.brl(totals.expenses) + ' · Saldo: ' + F.brl(totals.balance));
    $('print-rows').replaceChildren(...rows);
    $('print-report').hidden = false;
  }
  window.addEventListener('beforeprint', renderPrintReport);
  window.addEventListener('afterprint', () => { $('print-report').hidden = true; });
  $('print-month').addEventListener('click', () => window.print());
  function entryCategories() {
    const select = input('entry-form', 'category');
    select.replaceChildren();
    appendOptions(select, F.CATEGORIES[input('entry-form', 'kind').value]);
  }
  $('add-entry').addEventListener('click', () => {
    $('entry-form').reset();
    entryCategories();
    setOutput('entry-error', '');
    $('entry-dialog').showModal();
  });
  input('entry-form', 'kind').addEventListener('change', entryCategories);
  $('entry-form').addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const cents = F.parseAmount(values.get('amount'));
    const description = values.get('description').trim();
    if (!cents || description.length < 2) {
      setOutput('entry-error', 'Informe um valor acima de zero e uma descrição.', true);
      return;
    }
    const kind = values.get('kind');
    state.entries.unshift({
      id: globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36), cents, description, kind,
      category: values.get('category'), method: values.get('method'), date: F.dayKey(new Date()),
    });
    $('category-filter').value = '';
    $('entry-dialog').close();
    save();
    render();
    announce((kind === 'income' ? 'Entrada' : 'Despesa') + (hasStorage ? ' registrada com sucesso.' : ' registrada só nesta sessão.'));
  });
  $('goal-form').addEventListener('submit', event => {
    event.preventDefault();
    const amount = F.parseAmount(input('goal-form', 'goal').value);
    if (!amount) { announce('Informe uma meta acima de R$ 0,00.'); return; }
    state.goal = amount;
    save();
    render();
    announce(hasStorage ? 'Meta mensal atualizada.' : 'Meta atualizada só nesta sessão.');
  });
  $('pay-das').addEventListener('click', () => {
    const das = F.das(new Date(), state.paidMonths);
    if (das.paid) return;
    state.paidMonths.push(das.key);
    save();
    render();
    announce('Pagamento do DAS registrado.');
  });
  $('limit-calculator').addEventListener('submit', event => {
    event.preventDefault();
    const amount = F.parseAmount(input('limit-calculator', 'income').value);
    if (amount === null) { setOutput('limit-result', 'Informe um valor válido, como 35.000,00.', true); return; }
    const cap = F.openingLimit(Number(input('limit-calculator', 'opening').value));
    const status = F.limit(amount, cap);
    setOutput('limit-result', 'Teto estimado: ' + F.brl(cap) + ' · ' + status.percent + '% usado · Restam ' + F.brl(status.remaining) + '. ' + status.message);
  });
  $('das-calculator').addEventListener('submit', event => {
    event.preventDefault();
    const wage = F.parseAmount(input('das-calculator', 'wage').value);
    if (!wage) { setOutput('das-result', 'Informe o salário mínimo oficial da competência.', true); return; }
    const estimate = F.dasEstimate(wage, input('das-calculator', 'kind').value);
    setOutput('das-result', 'DAS estimado: ' + F.brl(estimate) + '. Confirme na guia oficial.');
  });

  function clearPix() {
    $('pix-result').hidden = true;
    $('pix-code').value = '';
    $('pix-qr').width = 0;
    put('pix-error', '');
    put('pix-status', '');
  }
  for (const button of document.querySelectorAll('[data-pix]')) button.addEventListener('click', () => {
    $('pix-form').reset();
    if (state.active) {
      input('pix-form', 'recipient').value = state.profile.business;
      input('pix-form', 'city').value = state.profile.city;
    }
    clearPix();
    $('pix-dialog').showModal();
  });
  $('pix-dialog').addEventListener('close', () => { $('pix-form').reset(); clearPix(); });
  $('pix-form').addEventListener('input', clearPix);
  $('pix-form').addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const entry = String(values.get('amount')).trim();
    const amount = entry ? F.parseAmount(entry) : null;
    if (entry && !amount) { put('pix-error', 'Informe um valor positivo com até duas casas decimais ou deixe em branco.'); return; }
    const payload = T.pixPayload({
      type: values.get('keyType'), key: values.get('key'), name: values.get('recipient'), city: values.get('city'), amount,
    });
    if (!payload) { put('pix-error', 'Confira o formato da chave Pix, o nome e a cidade do recebedor.'); return; }
    const qr = qrcode(0, 'M');
    qr.addData(payload);
    qr.make();
    const canvas = $('pix-qr');
    const count = qr.getModuleCount(), size = 5, quiet = 4;
    canvas.width = canvas.height = (count + 2 * quiet) * size;
    const drawing = canvas.getContext('2d');
    drawing.fillStyle = '#fff';
    drawing.fillRect(0, 0, canvas.width, canvas.height);
    drawing.fillStyle = '#000';
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (qr.isDark(y, x)) drawing.fillRect((x + quiet) * size, (y + quiet) * size, size, size);
      }
    }
    $('pix-code').value = payload;
    $('pix-result').hidden = false;
    put('pix-status', 'QR Code e código Pix prontos. Confira o recebedor no seu banco antes de pagar.');
    $('pix-code').focus();
  });
  $('copy-pix').addEventListener('click', async () => {
    const code = $('pix-code');
    try {
      await navigator.clipboard.writeText(code.value);
      put('pix-status', 'Código Pix copiado.');
    } catch {
      code.focus();
      code.select();
      put('pix-status', 'Código selecionado para copiar.');
    }
  });

  let request = null;
  const intro = 'Olá! Pode me perguntar sobre caixa, DAS, metas ou limite do MEI.';
  function message(value, kind) {
    const node = text('p', value, 'message ' + kind);
    $('messages').append(node);
    while ($('messages').children.length > 21) $('messages').firstElementChild.remove();
    $('messages').scrollTop = $('messages').scrollHeight;
    return node;
  }
  function clearChat() {
    request?.abort();
    request = null;
    $('chat-form').querySelector('button').disabled = false;
    $('chat-form').reset();
    $('messages').replaceChildren(text('p', intro, 'message reply'));
    put('assistant-mode', 'Orientação geral, não contábil.');
  }
  function setChat(open, focus = false) {
    $('chat').hidden = !open;
    $('chat-toggle').setAttribute('aria-expanded', String(open));
    if (focus) (open ? input('chat-form', 'question') : $('chat-toggle')).focus();
  }
  function context() {
    if (!state.active || !state.profile) return null;
    const now = new Date(), totals = F.summarize(state.entries, now);
    const das = F.das(now, state.paidMonths);
    return {
      activity: state.profile.activity, uf: state.profile.uf, income: totals.income, expenses: totals.expenses,
      annual: totals.annual, projection: totals.projection, goal: state.goal, dasPaid: das.paid, dasDays: das.days,
    };
  }
  function localAnswer(question, data) {
    const key = question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const disclaimer = ' Informação geral, não é orientação contábil.';
    if (/\bdas\b|guia|vencimento/.test(key)) {
      if (data?.dasPaid) return 'O DAS da última competência já está registrado como pago neste painel.' + disclaimer;
      const when = !data ? '' : data.dasDays === 0 ? ' No seu painel, o vencimento estimado é hoje.' :
        data.dasDays < 0 ? ' No seu painel, o prazo estimado já passou.' : ' No seu painel, faltam ' + data.dasDays + ' dia(s) para a data estimada.';
      return 'O DAS costuma vencer no dia 20 do mês seguinte.' + when + ' Confirme o prazo e o valor na guia oficial.' + disclaimer;
    }
    if (/limite|teto|81\.?000/.test(key)) {
      if (!data) return 'O teto anual geral do MEI é R$ 81.000 e pode ser proporcional no ano de abertura. Use o simulador da página.' + disclaimer;
      const limit = F.limit(data.annual);
      return 'Você registrou ' + F.brl(data.annual) + ' no ano (' + limit.percent + '% do teto geral). ' + limit.message + (limit.remaining ? ' Restam ' + F.brl(limit.remaining) + '.' : '') + disclaimer;
    }
    if (/meta/.test(key)) {
      if (!data) return 'Entre na demo para definir uma meta mensal e ver quanto falta para alcançá-la.' + disclaimer;
      const remaining = Math.max(0, data.goal - data.income);
      return 'Sua meta é ' + F.brl(data.goal) + ' e as entradas do mês somam ' + F.brl(data.income) + '. ' + (remaining ? 'Faltam ' + F.brl(remaining) + '.' : 'Você alcançou a meta.') + disclaimer;
    }
    if (data) {
      const status = F.limit(data.annual);
      return 'Entradas: ' + F.brl(data.income) + '. Despesas: ' + F.brl(data.expenses) + '. Saldo: ' + F.brl(data.income - data.expenses) + '. Você já registrou ' + status.percent + '% do teto geral. Compare as maiores despesas do mês antes de assumir novos custos.' + disclaimer;
    }
    return 'Posso ajudar com caixa, meta, DAS e limite do MEI. Entre na demo se quiser uma análise dos seus totais fictícios.' + disclaimer;
  }
  async function ask(question) {
    question = question.trim();
    if (!question || question.length > 600 || request) return;
    setChat(true);
    message(question, 'question');
    const reply = message('Preparando resposta…', 'reply');
    const data = context();
    const controller = new AbortController();
    request = controller;
    const send = $('chat-form').querySelector('button');
    send.disabled = true;
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      if (location.protocol === 'file:' || location.hostname.endsWith('.github.io')) throw new Error();
      const response = await fetch('./api/assistente', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, context: data }), signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw new Error();
      if (request === controller) {
        reply.textContent = result.answer;
        put('assistant-mode', 'IA online · orientação geral, não contábil.');
      }
    } catch {
      if (request === controller) {
        reply.textContent = localAnswer(question, data);
        put('assistant-mode', 'Modo local · orientação pelas regras do app.');
      }
    } finally {
      clearTimeout(timeout);
      if (request === controller) {
        request = null;
        send.disabled = false;
        $('messages').scrollTop = $('messages').scrollHeight;
      }
    }
  }
  $('chat-toggle').addEventListener('click', () => setChat($('chat').hidden, true));
  $('chat-close').addEventListener('click', () => setChat(false, true));
  $('chat').addEventListener('keydown', event => { if (event.key === 'Escape') setChat(false, true); });
  $('analyze').addEventListener('click', () => void ask('Analise meu caixa deste mês e sugira um próximo passo.'));
  $('chat-form').addEventListener('submit', event => {
    event.preventDefault();
    const question = input('chat-form', 'question').value;
    if (!question.trim() || request) return;
    input('chat-form', 'question').value = '';
    void ask(question);
  });
  showView();
})();
