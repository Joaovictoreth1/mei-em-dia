import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Protected } from '../src/components/Protected';
import { Brand, Button, Card, celebrate, Feedback, haptic, Heading, Icon, Screen, StateCard } from '../src/components/ui';
import { useLedger, usePayDas } from '../src/services/ledger';
import { signOut, useSession } from '../src/services/supabase';
import { useMeiStore } from '../src/store/useMeiStore';
import { brl, dayLabel, monthKey, monthLabel, summarize, YEAR_LIMIT, type Transaction } from '../src/utils/finance';
import { DAS_EXAMPLE, demoProfile } from '../src/utils/seed';

function RecentTransaction({ entry }: { entry: Transaction }) {
  const income = entry.kind === 'entrada';
  return (
    <View className="flex-row items-center gap-3 border-t border-line py-3">
      <View className={`h-10 w-10 items-center justify-center rounded-xl ${income ? 'bg-mint' : 'bg-orange-50'}`}>
        <Icon name={income ? 'arrow-down-outline' : 'arrow-up-outline'} color={income ? '#14664e' : '#9a3412'} />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-ink">{entry.title}</Text>
        <Text className="text-xs leading-5 text-muted">{entry.category} · {entry.method} · {dayLabel(entry.date)}</Text>
      </View>
      <Text className={`text-right text-sm font-extrabold ${income ? 'text-brand' : 'text-ink'}`}>{income ? '+' : '−'}{brl(entry.cents)}</Text>
    </View>
  );
}

function Dashboard() {
  const demo = useMeiStore((state) => state.demo);
  const setDemo = useMeiStore((state) => state.setDemo);
  const notice = useMeiStore((state) => state.notice);
  const setNotice = useMeiStore((state) => state.setNotice);
  const session = useSession();
  const ledger = useLedger();
  const pay = usePayDas();
  const exit = useMutation({ mutationFn: signOut, onSuccess: () => { setDemo(false); router.replace('/'); } });
  const displayName = demo ? demoProfile.name : session.data?.user.user_metadata.full_name;
  const firstName = typeof displayName === 'string' ? displayName.trim().split(/\s+/)[0] : '';
  const now = new Date();
  const month = monthKey(now);
  const entries = ledger.data?.transactions ?? [];
  const paid = ledger.data?.paidMonths.includes(month);
  const totals = summarize(entries, now);
  const percent = Math.round(totals.usage * 100);

  return (
    <Screen showNav>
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
          <Button label="Nova transação" icon="add" onPress={() => { setNotice(null); router.replace('/transacao'); }} />
          <Card>
            <View className="flex-row items-center justify-between gap-2">
              <Text accessibilityRole="header" className="flex-1 text-base font-extrabold text-ink">Limite anual do MEI</Text>
              <Text className={`rounded-full px-3 py-1 text-xs font-extrabold ${percent >= 80 ? 'bg-orange-100 text-orange-900' : 'bg-mint text-brand'}`}>{percent}% utilizado</Text>
            </View>
            <View accessibilityRole="progressbar" accessibilityLabel="Uso do limite anual"
              accessibilityValue={{ now: Math.min(percent, 100), min: 0, max: 100, text: `${percent}%` }} className="h-2.5 overflow-hidden rounded-full bg-canvas">
              <View className={`h-full rounded-full ${percent >= 80 ? 'bg-orange-600' : 'bg-brand'}`} style={{ width: `${Math.min(percent, 100)}%` }} />
            </View>
            <Text className="text-sm text-muted">{brl(totals.annual)} de {brl(YEAR_LIMIT)} em faturamento bruto</Text>
            {percent >= 80 && <Text className="text-sm font-semibold text-orange-900">{percent >= 100 ? 'Você atingiu ou ultrapassou o limite anual. Busque orientação contábil.' : 'Você está se aproximando do limite anual.'}</Text>}
          </Card>
          <Card>
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-mint"><Icon name="calendar-outline" /></View>
              <View className="flex-1">
                <Text accessibilityRole="header" className="text-base font-extrabold text-ink">Guia DAS de {monthLabel(now)}</Text>
                <Text className="text-xs leading-5 text-muted">{demo ? `Valor de exemplo: ${brl(DAS_EXAMPLE)}` : 'Consulte o valor na guia oficial.'}</Text>
              </View>
              <Text className={`rounded-full px-3 py-1 text-xs font-bold ${paid ? 'bg-mint text-brand' : 'bg-orange-100 text-orange-900'}`}>{paid ? 'Paga' : 'Pendente'}</Text>
            </View>
            <Text className="text-sm text-muted">{paid ? 'Pagamento registrado no controle do mês.' : 'Já pagou a guia? Marque abaixo. O app não realiza pagamentos.'}</Text>
            {!paid && <Button secondary label="Marcar como pago" icon="checkmark" busy={pay.isPending}
              onPress={() => pay.mutate(month, { onSuccess: celebrate })} />}
            {pay.isError && <Feedback error message="Não foi possível marcar a guia. Tente novamente." />}
          </Card>
          {entries.length ? (
            <Card>
              <Text accessibilityRole="header" className="text-base font-extrabold text-ink">Movimentações recentes</Text>
              <View>{entries.slice(0, 4).map((entry) => <RecentTransaction key={entry.id} entry={entry} />)}</View>
            </Card>
          ) : <StateCard title="Nenhuma transação ainda" detail="Use Nova transação para registrar sua primeira venda ou despesa." />}
        </>
      )}
    </Screen>
  );
}

export default function DashboardRoute() {
  return <Protected><Dashboard /></Protected>;
}
