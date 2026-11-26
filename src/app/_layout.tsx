import '@/lib/sqlite/db'; 
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BG } from '@/lib/theme';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BG } }}>
        <Stack.Screen name="week" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}