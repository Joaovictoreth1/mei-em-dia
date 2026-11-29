import '../global.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuth } from '../src/services/supabase';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, networkMode: 'always' }, mutations: { networkMode: 'always' } } });

function Routes() {
  useAuth();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#f4f7f5' } }} />;
}

export default function Layout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Routes />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
