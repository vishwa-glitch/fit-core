/**
 * Milestone 1 shell: a plain stack, paper background, no tabs.
 *
 * The design direction is a counter sheet, not a dashboard of widgets: one
 * column, no bottom tab bar to learn. Login arrives in milestone 2.
 */

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { color } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.paper },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="members" />
        <Stack.Screen name="member/[id]" />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
        <Stack.Screen name="owner" />
      </Stack>
    </SafeAreaProvider>
  );
}

