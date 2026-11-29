/**
 * Bottom tab bar: Today, Members, a raised add button, Owner. Content stays in
 * the same place on every screen (Apple HIG: "Keep content and controls in
 * consistent, predictable positions").
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MAX_WIDTH, T, type IconName } from '@/components/ui';
import { useTheme } from '@/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, { on: IconName; off: IconName; label: string }> = {
  index: { on: 'today', off: 'today-outline', label: 'Today' },
  members: { on: 'people', off: 'people-outline', label: 'Members' },
  owner: { on: 'stats-chart', off: 'stats-chart-outline', label: 'Owner' },
};

export function TabBar({ state, navigateToTab, insets }: TabBarProps) {
  const { c } = useTheme();

  const tab = (routeIndex: number) => {
    const route = state.routes[routeIndex];
    const meta = ICONS[route.name];
    if (!meta) return null;
    const focused = state.index === routeIndex;
    const tint = focused ? c.accent : c.muted;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={meta.label}
        onPress={() => {
          if (!focused) navigateToTab(route.key);
        }}
        style={styles.tab}
      >
        <Ionicons name={focused ? meta.on : meta.off} size={25} color={tint} />
        <T v="tab" style={{ color: tint }}>
          {meta.label}
        </T>
      </Pressable>
    );
  };

  const order = state.routes.map((r) => r.name);
  const at = (name: string) => order.indexOf(name);

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: c.tabBar, borderTopColor: c.rule, paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <View style={styles.row}>
        {tab(at('index'))}
        {tab(at('members'))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add member"
          onPress={() => router.push('/add')}
          style={styles.tab}
        >
          {({ pressed }) => (
            <View style={[styles.plus, { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 }]}>
              <Ionicons name="add" size={28} color={c.accentInk} />
            </View>
          )}
        </Pressable>
        {tab(at('owner'))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', width: '100%', maxWidth: MAX_WIDTH },
  tab: { minWidth: 72, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  plus: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
