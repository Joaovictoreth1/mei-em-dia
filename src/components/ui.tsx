import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname } from 'expo-router';
import * as Haptics from 'expo-haptics';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const haptic = () => { if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {}); };
export const celebrate = () => {
  if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};

export function Icon({ name, color = '#14664e', size = 20 }: { name: IconName; color?: string; size?: number }) {
  return <Ionicons name={name} color={color} size={size} />;
}

export function Brand() {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-brand">
        <Icon name="checkmark-done" color="#fff" size={23} />
      </View>
      <Text className="text-xl font-extrabold tracking-tight text-ink">MEI em Dia</Text>
    </View>
  );
}

export function Button({ label, onPress, icon, secondary, busy, disabled }: {
  label: string; onPress: () => void; icon?: IconName; secondary?: boolean; busy?: boolean; disabled?: boolean;
}) {
  const scale = useSharedValue(1);
  const feedback = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={feedback}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
        disabled={disabled || busy} onPress={() => { haptic(); onPress(); }}
        onPressIn={() => { scale.value = withTiming(0.982, { duration: 100, reduceMotion: ReduceMotion.System }); }}
        onPressOut={() => { scale.value = withTiming(1, { duration: 150, reduceMotion: ReduceMotion.System }); }}
        className={`min-h-[50px] flex-row items-center justify-center gap-2 rounded-2xl px-4 py-2 active:opacity-75 ${secondary ? 'border border-line bg-white' : 'bg-brand'} ${disabled ? 'opacity-50' : ''}`}>
        {busy ? <ActivityIndicator color={secondary ? '#14664e' : '#fff'} /> : icon && <Icon name={icon} color={secondary ? '#14664e' : '#fff'} />}
        <Text className={`text-center text-[15px] font-bold ${secondary ? 'text-brand' : 'text-white'}`}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Screen({ children, showNav = false, keyboard = false, avoidKeyboard = false }: {
  children: ReactNode; showNav?: boolean; keyboard?: boolean; avoidKeyboard?: boolean;
}) {
  const body = (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView className="flex-1" keyboardShouldPersistTaps={keyboard ? 'handled' : 'never'}>
        <View className="mx-auto w-full max-w-[620px] gap-5 px-5 pb-7 pt-5 sm:px-8 sm:pt-8">{children}</View>
      </ScrollView>
      {showNav && <Navigation />}
    </SafeAreaView>
  );
  return avoidKeyboard ? <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{body}</KeyboardAvoidingView> : body;
}

const tabs = [
  { path: '/painel', label: 'Início', icon: 'grid-outline' },
  { path: '/transacao', label: 'Lançar', icon: 'add-circle-outline' },
  { path: '/resumo', label: 'Resumo', icon: 'bar-chart-outline' },
] as const;

function Navigation() {
  const path = usePathname();
  return (
    <View className="border-t border-line bg-white">
      <View className="mx-auto w-full max-w-[620px] flex-row px-4 py-1">
        {tabs.map((tab) => {
          const active = path === tab.path;
          return (
            <Pressable key={tab.path} accessibilityRole="tab" accessibilityState={{ selected: active }}
              onPress={() => { if (!active) { haptic(); router.replace(tab.path); } }}
              className="min-h-[54px] flex-1 items-center justify-center gap-0.5 rounded-xl active:bg-canvas">
              <View className={`rounded-full px-3 py-0.5 ${active ? 'bg-mint' : ''}`}><Icon name={tab.icon} color={active ? '#14664e' : '#496259'} /></View>
              <Text className={`text-xs ${active ? 'font-bold text-brand' : 'font-medium text-muted'}`}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View className="gap-3 rounded-2xl border border-line bg-white p-4">{children}</View>;
}

export function Heading({ kicker, title, detail }: { kicker: string; title: string; detail: string }) {
  return (
    <View className="gap-1.5">
      <Text className="text-[11px] font-extrabold uppercase tracking-[2px] text-brand">{kicker}</Text>
      <Text accessibilityRole="header" className="text-[32px] font-extrabold leading-9 tracking-tight text-ink">{title}</Text>
      <Text className="text-[14px] leading-5 text-muted">{detail}</Text>
    </View>
  );
}

export function StateCard({ title, detail, loading, retry }: {
  title: string; detail?: string; loading?: boolean; retry?: () => void;
}) {
  return (
    <Card>
      <View accessibilityLiveRegion="polite" className="items-center gap-2 py-5">
        {loading ? <ActivityIndicator color="#14664e" /> : <Icon name={retry ? 'cloud-offline-outline' : 'receipt-outline'} size={26} />}
        <Text className="text-center text-base font-bold text-ink">{title}</Text>
        {detail && <Text className="text-center text-sm leading-5 text-muted">{detail}</Text>}
      </View>
      {retry && <Button secondary label="Tentar novamente" onPress={retry} />}
    </Card>
  );
}

export function Feedback({ message, error }: { message: string; error?: boolean }) {
  return (
    <View accessibilityLiveRegion="polite" className={`flex-row items-center gap-2 rounded-xl px-3 py-3 ${error ? 'bg-red-50' : 'bg-mint'}`}>
      <Icon name={error ? 'alert-circle-outline' : 'checkmark-circle-outline'} color={error ? '#991b1b' : '#14664e'} />
      <Text className={`flex-1 text-sm font-semibold ${error ? 'text-red-800' : 'text-brand'}`}>{message}</Text>
    </View>
  );
}
