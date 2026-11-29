import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GoalCard, Progress, Reveal } from '../src/components/DashboardCards';
import { Protected } from '../src/components/Protected';
import { Receipt } from '../src/components/Receipt';
import { Brand, Button, Card, celebrate, Feedback, haptic, Heading, Icon, Screen, StateCard } from '../src/components/ui';
import { useLedger, usePayDas } from '../src/services/ledger';
import { signOut, useSession } from '../src/services/supabase';
import { useMeiStore } from '../src/store/useMeiStore';
import { brl, CATEGORIES, dayLabel, DEFAULT_GOAL, filterTransactions, limitStatus, monthLabel, summarize, trackedDas, YEAR_LIMIT, type Transaction } from '../src/utils/finance';
import { DAS_EXAMPLE, demoProfile } from '../src/utils/seed';

const allCategories = [...CATEGORIES.entrada, ...CATEGORIES.saida];
const limitMessages = {
  normal: null,
  watch: 'Atenção: você já usou pelo menos 70% do limite anual.',
  close: 'Alerta: você já usou pelo menos 90% do limite. Planeje os próximos recebimentos.',
  reached: 'Você atingiu ou ultrapassou o limite anual. Busque orientação contábil.',
};

function RecentTransaction({ entry, onOpen }: { entry: Transaction; onOpen: () => void }) {
  const income = entry.kind === 'entrada';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Ver recibo: ${entry.title}`} onPress={() => { haptic(); onOpen(); }}
      className="min-h-[52px] flex-row items-center gap-3 border-t border-line py-3 active:bg-canvas">
      <View className={`h-10 w-10 items-center justify-center rounded-xl ${income ? 'bg-mint' : 'bg-orange-50'}`}>
        <Icon name={income ? 'arrow-down-outline' : 'arrow-up-outline'} color={income ? '#14664e' : '#9a3412'} />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-ink">{entry.title}</Text>
        <Text className="text-xs leading-5 text-muted">{entry.category} · {entry.method} · {dayLabel(entry.date)}</Text>
      </View>
      <Text className={`text-right text-sm font-extrabold ${income ? 'text-brand' : 'text-ink'}`}>{income ? '+' : '−'}{brl(entry.cents)}</Text>
      <Icon name="chevron-forward-outline" size={15} />
    </Pressable>
  );
}

function Dashboard() {
  const demo = useMeiStore((state) => state.demo);
  const setDemo = useMeiStore((state) => state.setDemo);
  const notice = useMeiStore((state) => state.notice);
  const setNotice = useMeiStore((state) => state.setNotice);
  const session = useSession();
  const profile = demo ? 'demo' : session.data?.user.id ?? '';
  const goal = useMeiStore((state) => state.goals[profile] ?? DEFAULT_GOAL);
  const setGoal = useMeiStore((state) => state.setGoal);
  const [category, setCategory] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Transaction | null>(null);
  const ledger = useLedger();
  const pay = usePayDas();
  const exit = useMutation({ mutationFn: signOut, onSuccess: () => { setDemo(false); router.replace('/'); } });
  const displayName = demo ? demoProfile.name : session.data?.user.user_metadata.full_name;
  const firstName = typeof displayName === 'string' ? displayName.trim().split(/\s+/)[0] : '';
  const now = new Date();
  const entries = ledger.data?.transactions ?? [];
  const filtered = filterTransactions(entries, category);
  const das = trackedDas(now, ledger.data?.paidMonths ?? []);
  const dayCount = Math.abs(das.daysLeft);
  const dueDate = dayLabel(das.date);
  const days = `${dayCount} ${dayCount === 1 ? 'dia' : 'dias'}`;
  const reminder = das.daysLeft === 0 ? `Vencimento estimado: hoje (${dueDate}).`
    : das.daysLeft < 0 ? `Prazo estimado passou há ${days} (${dueDate}).` : `Faltam ${days} para o vencimento estimado (${dueDate}).`;
  const totals = summarize(entries, now);
  const limit = limitStatus(totals.annual);
  const limitTone = limit.level === 'normal' ? 'brand' : limit.level === 'watch' ? 'watch' : 'close';
  const limitMessage = limitMessages[limit.level];
  const limitBadge = limitTone === 'brand' ? 'bg-mint text-brand' : limitTone === 'watch' ? 'bg-orange-100 text-orange-900' : 'bg-red-50 text-red-800';

  return (
    <Screen showNav keyboard avoidKeyboard>
      <View className="flex-row items-center justify-between">
        <Brand />
        <Pressable accessibilityRole="button" accessibilityLabel="Sair" disabled={exit.isPending}
          onPress={() => { haptic(); if (demo) { setDemo(false); router.replace('/'); } else exit.mutate(); }}
          className="min-h-[44px] flex-row items-center gap-1.5 rounded-xl px-2 active:bg-mint">
          <Icon name="log-out-outline" size={19} /><Text className="text-sm font-semibold text-brand">Sair</Text>
        </Pressable>
      </View>
      <Heading kicker={demo ? 'Modo demo · Recife, PE' : 'Visão geral'} title={firstName ? `Olá, ${firstName}!` : 'Olá!'}
        detail={demo ? `${demoProfile.name} · ${demoProfile.business}` : 'Veja como está o caixa do seu negócio.'} />
      {notice && <Feedback message={notice} />}
      {exit.isError && <Feedback error message="Não foi possível sair. Tente novamente." />}
      {ledger.isPending ? <StateCard loading title="Carregando seu caixa…" /> : ledger.isError ? (
        <StateCard title="Não foi possível carregar seu caixa" detail="Confira sua conexão e tente novamente." retry={() => void ledger.refetch()} />
      ) : (
        <>
          <Reveal>
            <View className="gap-3 rounded-[26px] bg-deep p-5 sm:p-6">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-[11px] font-extrabold uppercase tracking-[1.5px] text-accent">Caixa de {monthLabel(now)}</Text>
              <View className="rounded-xl bg-white/10 p-2"><Icon name="wallet-outline" color="#dcf394" size={19} /></View>
            </View>
            <View>
              <Text className="text-sm text-[#d2e9df]">Saldo do mês</Text>
              <Text className="text-[36px] font-extrabold leading-[42px] tracking-tight text-white">{brl(totals.balance)}</Text>
            </View>
            <View className="flex-row gap-3 border-t border-white/20 pt-3">
              <View className="flex-1">
                <Text className="text-xs text-[#d2e9df]">Entradas</Text>
                <Text className="text-base font-bold text-accent">{brl(totals.income)}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-xs text-[#d2e9df]">Despesas</Text>
                <Text className="text-base font-bold text-white">{brl(totals.expense)}</Text>
              </View>
            </View>
            </View>
          </Reveal>
          <Button label="Nova transação" icon="add" onPress={() => { setNotice(null); router.replace('/transacao'); }} />
          <Card>
            <View className="flex-row items-center justify-between gap-2">
              <Text accessibilityRole="header" className="flex-1 text-base font-extrabold text-ink">Limite anual do MEI</Text>
              <Text className={`rounded-full px-3 py-1 text-xs font-extrabold ${limitBadge}`}>{limit.percent}% utilizado</Text>
            </View>
            <Progress label="Uso do limite anual" percent={limit.percent} tone={limitTone} />
            <Text className="text-sm text-muted">{brl(totals.annual)} de {brl(YEAR_LIMIT)} em faturamento bruto</Text>
            {limitMessage && <Text role="status" className={`text-sm font-semibold ${limitTone === 'watch' ? 'text-orange-900' : 'text-red-800'}`}>{limitMessage}</Text>}
          </Card>
          <Card>
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-mint"><Icon name="calendar-outline" /></View>
              <View className="flex-1">
                <Text accessibilityRole="header" className="text-base font-extrabold text-ink">Guia DAS de {das.label}</Text>
                <Text className="text-xs leading-5 text-muted">{demo ? `Valor de exemplo: ${brl(DAS_EXAMPLE)}` : 'Consulte o valor na guia oficial.'}</Text>
              </View>
              <Text className={`rounded-full px-3 py-1 text-xs font-bold ${das.paid ? 'bg-mint text-brand' : 'bg-orange-100 text-orange-900'}`}>{das.paid ? 'Paga' : 'Pendente'}</Text>
            </View>
            {!das.paid && <Text className={`text-sm font-bold ${das.daysLeft <= 5 ? 'text-orange-900' : 'text-ink'}`}>{reminder}</Text>}
            <Text className="text-sm text-muted">{das.paid ? 'Pagamento registrado no controle do mês.' : 'Consulte a guia oficial para confirmar a data. O app não realiza pagamentos.'}</Text>
            {!das.paid && <Button secondary label="Marcar como pago" icon="checkmark" busy={pay.isPending}
              onPress={() => pay.mutate(das.month, { onSuccess: celebrate })} />}
            {pay.isError && <Feedback error message="Não foi possível marcar a guia. Tente novamente." />}
          </Card>
          <Reveal delay={90}>
            <GoalCard income={totals.income} goal={goal} onSave={(cents) => setGoal(profile, cents)} />
          </Reveal>
          {entries.length ? (
            <Card>
              <Text accessibilityRole="header" className="text-base font-extrabold text-ink">Movimentações recentes</Text>
              <Text className="text-sm text-muted">Filtre por categoria ou toque em um lançamento para ver o recibo.</Text>
              <View className="flex-row flex-wrap gap-2">
                {[null, ...allCategories].map((item) => (
                  <Pressable key={item ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: item === category }}
                    onPress={() => { haptic(); setCategory(item); }}
                    className={`min-h-[44px] justify-center rounded-xl border px-3 py-2 ${item === category ? 'border-brand bg-mint' : 'border-line bg-white'}`}>
                    <Text className={`text-sm font-bold ${item === category ? 'text-brand' : 'text-muted'}`}>{item ?? 'Todas'}</Text>
                  </Pressable>
                ))}
              </View>
              {filtered.length ? (
                <View>{filtered.slice(0, 4).map((entry) => <RecentTransaction key={entry.id} entry={entry} onOpen={() => setReceipt(entry)} />)}</View>
              ) : (
                <StateCard title="Nenhuma movimentação nesta categoria" detail="Escolha outra categoria ou selecione Todas para voltar à lista." />
              )}
            </Card>
          ) : <StateCard title="Nenhuma transação ainda" detail="Use Nova transação para registrar sua primeira venda ou despesa." />}
        </>
      )}
      {receipt && <Receipt entry={receipt} onClose={() => setReceipt(null)} />}
    </Screen>
  );
}

export default function DashboardRoute() {
  return <Protected><Dashboard /></Protected>;
}
