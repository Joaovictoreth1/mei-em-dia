import { useMutation } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { useHydrated } from '../src/components/Protected';
import { Brand, Button, Card, Feedback, Icon, Screen, StateCard } from '../src/components/ui';
import { signIn, supabase, useSession } from '../src/services/supabase';
import { useMeiStore } from '../src/store/useMeiStore';

export default function Welcome() {
  const hydrated = useHydrated();
  const demo = useMeiStore((state) => state.demo);
  const setDemo = useMeiStore((state) => state.setDemo);
  const session = useSession();
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const login = useMutation({
    mutationFn: () => signIn(email.trim().toLowerCase(), password),
    onError: () => setMessage('Não foi possível entrar. Confira seu e-mail, sua senha e sua conexão.'),
  });

  if (!hydrated) return <Screen><StateCard loading title="Preparando seu espaço…" /></Screen>;
  if (demo || session.data) return <Redirect href="/painel" />;

  function enterDemo() {
    setDemo(true);
    router.replace('/painel');
  }

  function enterAccount() {
    if (!email.trim().includes('@') || !password) {
      setMessage('Preencha um e-mail válido e a senha.');
      return;
    }
    setMessage('');
    login.mutate();
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen keyboard>
        <Brand />
        <View className="gap-4 overflow-hidden rounded-[28px] bg-deep p-6 sm:p-8">
          <View className="min-h-[32px] flex-row items-center gap-2 self-start rounded-full bg-white/10 px-3">
            <Icon name="sparkles-outline" color="#dcf394" size={15} />
            <Text className="text-[11px] font-bold uppercase tracking-[1.5px] text-accent">Feito para quem empreende</Text>
          </View>
          <Text accessibilityRole="header" className="max-w-[470px] text-[39px] font-extrabold leading-[42px] tracking-tight text-white sm:text-[48px] sm:leading-[51px]">
            Seu negócio em dia. <Text className="text-accent">Sua cabeça em paz.</Text>
          </Text>
          <Text className="max-w-[410px] text-[15px] leading-6 text-[#d2e9df]">Registre vendas e despesas, acompanhe o limite do MEI e organize o DAS num só lugar.</Text>
          <View className="mt-1 flex-row items-center gap-3 rounded-2xl bg-white/10 p-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-accent"><Icon name="trending-up-outline" color="#103b2d" size={24} /></View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[11px] font-bold uppercase tracking-[1px] text-[#d2e9df]">Exemplo de saldo do mês</Text>
              <Text className="text-xl font-extrabold text-white">R$ 5.477,50</Text>
            </View>
          </View>
        </View>
        <View className="gap-3">
          <Button label="Entrar como Usuário Demo" icon="arrow-forward" onPress={enterDemo} disabled={login.isPending} />
          <Button secondary label={showLogin ? 'Ocultar formulário' : 'Já tenho uma conta'} icon="person-outline" onPress={() => setShowLogin(!showLogin)} />
          <Text className="text-center text-xs leading-5 text-muted">Explore com dados de exemplo, sem precisar criar conta.</Text>
        </View>
        {showLogin && (
          <Card>
            <Text accessibilityRole="header" className="text-lg font-bold text-ink">Entrar na sua conta</Text>
            {!supabase ? (
              <Feedback message="O login por e-mail não está configurado nesta versão. O modo demo está disponível." />
            ) : (
              <>
                <TextInput accessibilityLabel="E-mail" placeholder="Seu e-mail" placeholderTextColor="#496259" value={email} onChangeText={setEmail}
                  autoCapitalize="none" autoComplete="email" keyboardType="email-address" className="min-h-12 rounded-xl border border-line px-3 text-base text-ink" />
                <TextInput accessibilityLabel="Senha" placeholder="Sua senha" placeholderTextColor="#496259" value={password} onChangeText={setPassword}
                  secureTextEntry autoComplete="current-password" onSubmitEditing={enterAccount} className="min-h-12 rounded-xl border border-line px-3 text-base text-ink" />
                {message ? <Feedback error message={message} /> : null}
                <Button label="Entrar" busy={login.isPending} onPress={enterAccount} />
              </>
            )}
          </Card>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
