import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { Protected } from '../src/components/Protected';
import { Button, Card, celebrate, Feedback, haptic, Heading, Icon, Screen } from '../src/components/ui';
import { useAddTransaction } from '../src/services/ledger';
import { useMeiStore } from '../src/store/useMeiStore';
import { brl, CATEGORIES, localDate, parseCents, type Transaction, type TransactionKind } from '../src/utils/finance';

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => { haptic(); onPress(); }}
      className={`min-h-[44px] justify-center rounded-xl border px-3 py-2 ${selected ? 'border-brand bg-mint' : 'border-line bg-white'}`}>
      <Text className={`text-center text-sm font-bold ${selected ? 'text-brand' : 'text-muted'}`}>{label}</Text>
    </Pressable>
  );
}

type Method = Transaction['method'];

function TransactionForm() {
  const [kind, setKind] = useState<TransactionKind>('entrada');
  const [title, setTitle] = useState('');
  const [cents, setCents] = useState(0);
  const [category, setCategory] = useState<string>(CATEGORIES.entrada[0]);
  const [method, setMethod] = useState<Method>('Pix');
  const [error, setError] = useState('');
  const mutation = useAddTransaction();
  const setNotice = useMeiStore((state) => state.setNotice);

  function changeKind(next: TransactionKind) {
    if (next !== kind) {
      setKind(next);
      setCategory(CATEGORIES[next][0]);
    }
  }

  function submit() {
    if (mutation.isPending) return;
    if (title.trim().length < 2) {
      setError('Informe uma descrição com pelo menos 2 caracteres.');
      return;
    }
    if (!cents) {
      setError('Informe um valor acima de R$ 0,00.');
      return;
    }
    setError('');
    mutation.mutate({
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
      kind, title: title.trim(), cents, category, method, date: localDate(),
    }, {
      onSuccess: () => {
        celebrate();
        setNotice(kind === 'entrada' ? 'Entrada registrada com sucesso.' : 'Despesa registrada com sucesso.');
        router.replace('/painel');
      },
      onError: () => setError('Não foi possível salvar. Confira sua conexão e tente novamente.'),
    });
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen showNav keyboard>
        <Pressable accessibilityRole="button" className="min-h-[44px] flex-row items-center gap-2 self-start px-1"
          onPress={() => { haptic(); router.replace('/painel'); }}>
          <Icon name="arrow-back" /><Text className="text-sm font-bold text-brand">Voltar ao início</Text>
        </Pressable>
        <Heading kicker="Seu caixa" title="Nova transação" detail="Registre o dinheiro que entrou ou saiu hoje." />
        <Card>
          <Text className="text-sm font-bold text-ink">Tipo de transação</Text>
          <View className="flex-row gap-2">
            <Choice label="↓ Entrada" selected={kind === 'entrada'} onPress={() => changeKind('entrada')} />
            <Choice label="↑ Despesa" selected={kind === 'saida'} onPress={() => changeKind('saida')} />
          </View>
          <Text className="mt-1 text-sm font-bold text-ink">Valor</Text>
          <TextInput accessibilityLabel="Valor" keyboardType="number-pad" inputMode="numeric" selectTextOnFocus
            value={cents ? brl(cents) : ''} placeholder="R$ 0,00" placeholderTextColor="#496259"
            onChangeText={(value) => setCents(parseCents(value))} className="min-h-[60px] rounded-xl border border-line px-3 text-2xl font-extrabold text-ink" />
          <Text className="mt-1 text-sm font-bold text-ink">Descrição</Text>
          <TextInput accessibilityLabel="Descrição" maxLength={70} value={title} onChangeText={setTitle}
            placeholder={kind === 'entrada' ? 'Ex.: Encomenda de bolo' : 'Ex.: Compra de ingredientes'} placeholderTextColor="#496259"
            className="min-h-12 rounded-xl border border-line px-3 text-base text-ink" />
          <Text className="mt-1 text-sm font-bold text-ink">Categoria</Text>
          <View className="flex-row flex-wrap gap-2">
            {CATEGORIES[kind].map((item) => <Choice key={item} label={item} selected={category === item} onPress={() => setCategory(item)} />)}
          </View>
          <Text className="mt-1 text-sm font-bold text-ink">Forma de pagamento</Text>
          <View className="flex-row flex-wrap gap-2">
            {(['Pix', 'Dinheiro'] as const).map((item) => <Choice key={item} label={item} selected={method === item} onPress={() => setMethod(item)} />)}
          </View>
        </Card>
        {error ? <Feedback message={error} error /> : null}
        <Button label="Salvar transação" icon="checkmark" busy={mutation.isPending} onPress={submit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

export default function TransactionRoute() {
  return <Protected><TransactionForm /></Protected>;
}
