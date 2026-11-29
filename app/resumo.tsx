import { Text, View } from 'react-native';
import { Protected } from '../src/components/Protected';
import { Brand, Card, Heading, Icon, Screen, StateCard } from '../src/components/ui';
import { useLedger } from '../src/services/ledger';
import { brl, MONTHS, summarize, YEAR_LIMIT } from '../src/utils/finance';

function Summary() {
  const ledger = useLedger();
  const now = new Date();
  const totals = summarize(ledger.data?.transactions ?? [], now);
  const max = Math.max(1, ...totals.series);
  const projectedOver = totals.projected > YEAR_LIMIT;

  return (
    <Screen showNav>
      <Brand />
      <Heading kicker={`Seu negócio · ${now.getFullYear()}`} title="Resumo e impacto"
        detail="Entenda seu faturamento, veja a projeção para o ano e antecipe os próximos passos." />
      {ledger.isPending ? <StateCard loading title="Preparando seu resumo…" /> : ledger.isError ? (
        <StateCard title="Não foi possível carregar o resumo" detail="Confira sua conexão e tente novamente." retry={() => void ledger.refetch()} />
      ) : !totals.annual ? <StateCard title="Sem entradas neste ano" detail="Registre sua primeira venda para ver o gráfico e a projeção." /> : (
        <>
          <View className="gap-2 rounded-[26px] bg-deep p-5 sm:p-6">
            <View className="flex-row items-center gap-2">
              <Icon name="trending-up-outline" color="#dcf394" />
              <Text className="text-[11px] font-extrabold uppercase tracking-[1.5px] text-accent">Projeção anual</Text>
            </View>
            <Text className="text-[34px] font-extrabold leading-[42px] tracking-tight text-white">{brl(totals.projected)}</Text>
            <Text className="text-sm leading-5 text-[#d2e9df]">Estimativa: média mensal de janeiro até o mês atual × 12. Não é uma previsão oficial.</Text>
          </View>
          <Card>
            <Text accessibilityRole="header" className="text-base font-extrabold text-ink">Faturamento por mês</Text>
            <Text className="text-sm text-muted">Entradas brutas, sem descontar despesas.</Text>
            <View className="flex-row items-end gap-1">
              {totals.series.map((value, index) => (
                <View key={MONTHS[index]} accessible accessibilityLabel={`${MONTHS[index]}: ${brl(value)}`} className="min-w-0 flex-1 items-center gap-2">
                  <View className="h-28 w-full items-center justify-end">
                    <View className={`w-full max-w-[35px] rounded-t-md ${index === now.getMonth() ? 'bg-brand' : 'bg-[#93c8b0]'}`}
                      style={{ height: Math.max(2, Math.round(106 * value / max)) }} />
                  </View>
                  <Text className="text-[9px] font-bold text-muted">{MONTHS[index]}</Text>
                </View>
              ))}
            </View>
            <View className="flex-row justify-between gap-2 border-t border-line pt-3">
              <Text className="flex-1 text-sm font-semibold text-muted">Total registrado no ano</Text>
              <Text className="text-sm font-extrabold text-brand">{brl(totals.annual)}</Text>
            </View>
          </Card>
          <Card>
            <View className="flex-row items-center gap-2">
              <View className="rounded-xl bg-mint p-2"><Icon name="bulb-outline" /></View>
              <Text accessibilityRole="header" className="text-base font-extrabold text-ink">Próximo passo</Text>
            </View>
            <Text className="text-sm leading-5 text-muted">{projectedOver
              ? 'Nesse ritmo, a estimativa supera o teto anual. Converse com um contador para planejar o próximo passo.'
              : `Ainda há ${brl(totals.remaining)} até o teto anual. Anote também as vendas em dinheiro para acompanhar o limite com mais precisão.`}</Text>
            <Text className="text-xs leading-5 text-muted">O teto pode ser proporcional no ano de abertura. Confirme as regras aplicáveis ao seu CNPJ.</Text>
          </Card>
        </>
      )}
    </Screen>
  );
}

export default function SummaryRoute() {
  return <Protected><Summary /></Protected>;
}
