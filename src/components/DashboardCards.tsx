import { useState, type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { brl, goalProgress, parseCents } from '../utils/finance';
import { Button, Card, celebrate, Feedback, Icon } from './ui';

export function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return <Animated.View entering={FadeInDown.duration(280).delay(delay)}>{children}</Animated.View>;
}

const progressTones = { brand: 'bg-brand', watch: 'bg-orange-600', close: 'bg-red-700' };

export function Progress({ label, percent, tone = 'brand' }: {
  label: string; percent: number; tone?: keyof typeof progressTones;
}) {
  const width = Math.min(100, Math.max(0, percent));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ now: width, min: 0, max: 100, text: `${percent}%` }}
      className="h-2.5 overflow-hidden rounded-full bg-canvas">
      <View className={`h-full rounded-full ${progressTones[tone]}`} style={{ width: `${width}%` }} />
    </View>
  );
}

export function GoalCard({ income, goal, onSave }: { income: number; goal: number; onSave: (goal: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(goal);
  const [message, setMessage] = useState('');
  const progress = goalProgress(income, goal);
  const save = () => {
    if (!draft) {
      setMessage('Informe uma meta acima de R$ 0,00.');
      return;
    }
    onSave(draft);
    setEditing(false);
    setMessage('');
    celebrate();
  };

  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-mint"><Icon name="flag-outline" /></View>
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-base font-extrabold text-ink">Meta mensal de faturamento</Text>
          <Text className="text-xs leading-5 text-muted">{brl(income)} de {brl(goal)}</Text>
        </View>
        <Text className="rounded-full bg-mint px-3 py-1 text-xs font-extrabold text-brand">{progress.percent}%</Text>
      </View>
      <Progress label="Progresso da meta mensal" percent={progress.percent} />
      <Text className="text-sm text-muted">{progress.reached ? 'Meta alcançada! Continue registrando suas vendas.' : `Faltam ${brl(progress.remaining)} para bater a meta.`}</Text>
      {editing ? (
        <View className="gap-2">
          <Text className="text-sm font-bold text-ink">Novo valor da meta</Text>
          <TextInput accessibilityLabel="Novo valor da meta" autoFocus selectTextOnFocus inputMode="numeric" keyboardType="number-pad"
            value={draft ? brl(draft) : ''} placeholder="R$ 0,00" placeholderTextColor="#496259"
            onChangeText={(value) => setDraft(parseCents(value))} onSubmitEditing={save}
            className="min-h-12 rounded-xl border border-line px-3 text-lg font-bold text-ink" />
          {message ? <Feedback message={message} error /> : null}
          <View className="flex-row gap-2">
            <View className="flex-1"><Button label="Cancelar" secondary onPress={() => { setEditing(false); setMessage(''); }} /></View>
            <View className="flex-1"><Button label="Salvar meta" onPress={save} /></View>
          </View>
        </View>
      ) : <Button label="Editar meta" secondary icon="create-outline" onPress={() => { setDraft(goal); setEditing(true); }} />}
    </Card>
  );
}
