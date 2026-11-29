/**
 * Settings (decision 21): appearance (Dark is FitCore's default), how many days
 * count as "ending soon", and plainly whether this phone keeps what you enter.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';

import { Button, Group, KeyValue, Screen, SectionHeader, Segmented, T } from '@/components/ui';
import { oneTapStatus, openOneTapSettings } from '@/lib/send-card';
import { useBranchName, useStore } from '@/data/store';
import { useTheme, type Appearance } from '@/theme';

const APPEARANCES: { key: Appearance; label: string; sub: string; icon: 'moon' | 'sunny' | 'phone-portrait-outline' }[] = [
  { key: 'dark', label: 'Dark', sub: 'FitCore’s default', icon: 'moon' },
  { key: 'light', label: 'Light', sub: 'Brighter, for daylight', icon: 'sunny' },
  { key: 'system', label: 'Match phone', sub: 'Follows the phone’s setting', icon: 'phone-portrait-outline' },
];

const WINDOWS = [3, 5, 7, 10] as const;

export default function SettingsScreen() {
  const { c } = useTheme();
  const store = useStore();
  const branch = useBranchName();
  const [oneGo, setOneGo] = useState(oneTapStatus);
  // Coming back from Android's settings screen: show the new state.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') setOneGo(oneTapStatus());
    });
    return () => sub.remove();
  }, []);

  return (
    <Screen tabs={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        hitSlop={8}
        style={styles.back}
      >
        <Ionicons name="chevron-back" size={26} color={c.accent} />
        <T v="body" ink="accent">
          Back
        </T>
      </Pressable>
      <T v="largeTitle" accessibilityRole="header" style={styles.title}>
        Settings
      </T>

      <SectionHeader title="Appearance" />
      <Group inset={56}>
        {APPEARANCES.map((a) => {
          const on = store.appearance === a.key;
          return (
            <Pressable
              key={a.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => store.setAppearance(a.key)}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: c.surface2 }]}
            >
              <Ionicons name={a.icon} size={22} color={c.ink2} />
              <View style={{ flex: 1 }}>
                <T v="headline">{a.label}</T>
                <T v="callout" ink="muted">
                  {a.sub}
                </T>
              </View>
              {on ? <Ionicons name="checkmark-circle" size={24} color={c.accent} /> : null}
            </Pressable>
          );
        })}
      </Group>

      <SectionHeader title="Ending soon" />
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <T v="callout" ink="muted">
          A plan shows under &ldquo;Ending soon&rdquo; this many days before it ends.
        </T>
        <Segmented
          options={WINDOWS.map((d) => ({ key: String(d), label: `${d} days` }))}
          value={String(store.endingWithin)}
          onChange={(k) => store.setEndingWithin(Number(k))}
        />
      </View>

      <SectionHeader title="WhatsApp" />
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={styles.waRow}>
          <Ionicons name="logo-whatsapp" size={22} color={c.ink2} />
          <View style={{ flex: 1 }}>
            <T v="headline">One-tap card</T>
            <T v="callout" ink="muted">
              {!oneGo.supported
                ? 'Needs the phone app with WhatsApp installed.'
                : oneGo.allowed
                  ? 'On: the card goes straight into the member\u2019s chat.'
                  : 'Off: the receipt is sent as text first, then the card.'}
            </T>
          </View>
          {oneGo.allowed ? <Ionicons name="checkmark-circle" size={24} color={c.accent} /> : null}
        </View>
        {oneGo.supported && !oneGo.allowed ? (
          <>
            <T v="callout" ink="ink2">
              Turn on &ldquo;Display over other apps&rdquo; for FitCore on the next screen, then come back.
            </T>
            <Button label="Turn on one-tap card" variant="secondary" icon="open-outline" onPress={openOneTapSettings} />
          </>
        ) : null}
      </View>

      <SectionHeader title="This phone" />
      <Group inset={16}>
        <KeyValue k="Gym" v={`${store.gymName} · ${branch}`} />
        <KeyValue k="Records" v={store.persistent ? 'Saved on this phone' : 'Preview, not kept'} strong />
        <KeyValue k="Version" v={Constants.expoConfig?.version ?? '—'} />
      </Group>
      {store.dbError ? (
        <View style={[styles.card, { backgroundColor: c.redWash, marginTop: 10 }]}>
          <T v="callout" ink="red">
            The database could not open, so nothing you enter is being kept: {store.dbError}
          </T>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, alignSelf: 'flex-start', marginLeft: -8, paddingRight: 8 },
  title: { marginTop: 4, marginBottom: 2, marginHorizontal: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, minHeight: 64 },
  card: { borderRadius: 18, padding: 16, gap: 12 },
  waRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
