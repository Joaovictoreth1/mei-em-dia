import { useState } from 'react';
import { Modal, Platform, Share, Text, View } from 'react-native';
import { brl, fullDateLabel, type Transaction } from '../utils/finance';
import { shareWebReceipt } from '../utils/shareReceipt';
import { Button, Card, Feedback, Heading, Screen } from './ui';

export function Receipt({ entry, onClose }: { entry: Transaction; onClose: () => void }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const kind = entry.kind === 'entrada' ? 'Entrada' : 'Despesa';
  const details = [
    ['Tipo', kind],
    ['Data', fullDateLabel(entry.date)],
    ['Categoria', entry.category],
    ['Forma de pagamento', entry.method],
  ];
  const message = ['Recibo de lançamento · MEI em Dia', entry.title, brl(entry.cents),
    ...details.map(([label, value]) => `${label}: ${value}`), 'Registro de controle financeiro. Não é documento fiscal.'].join('\n');

  async function share() {
    setStatus('idle');
    try {
      if (Platform.OS !== 'web') {
        await Share.share({ title: 'Recibo · MEI em Dia', message });
      } else {
        const result = await shareWebReceipt(navigator, 'Recibo · MEI em Dia', message);
        if (result === 'copied') setStatus('copied');
        if (result === 'unavailable') setStatus('error');
      }
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'AbortError') setStatus('error');
    }
  }

  return (
    <Modal visible animationType="none" presentationStyle="fullScreen" onRequestClose={onClose}>
      <Screen>
        <Heading kicker="Movimentações" title="Recibo" detail="Confira os detalhes deste lançamento antes de compartilhar." />
        <View className="gap-2 rounded-[26px] bg-deep p-6">
          <Text className="text-sm font-bold text-accent">{entry.title}</Text>
          <Text className="text-[36px] font-extrabold leading-[42px] text-white">{brl(entry.cents)}</Text>
        </View>
        <Card>
          {details.map(([label, value]) => (
            <View className="flex-row justify-between gap-3 border-b border-line pb-2" key={label}>
              <Text className="text-sm text-muted">{label}</Text>
              <Text className="flex-shrink text-right text-sm font-bold text-ink">{value}</Text>
            </View>
          ))}
          <Text className="text-xs leading-5 text-muted">Registro de controle financeiro. Não é documento fiscal.</Text>
        </Card>
        {status === 'copied' && <Feedback message="Recibo copiado. Cole o texto onde quiser compartilhar." />}
        {status === 'error' && <Feedback error message="Não foi possível compartilhar o recibo neste dispositivo." />}
        <Button label="Compartilhar recibo" icon="share-outline" onPress={() => void share()} />
        <Button label="Voltar ao painel" secondary icon="arrow-back" onPress={onClose} />
      </Screen>
    </Modal>
  );
}
