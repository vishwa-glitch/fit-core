/**
 * Today: the screen the owner opens every morning (DEMO-SCRIPT beat 1).
 * One hero number (money in today), three counts that each open the matching
 * list, and the people who need a call, most urgent first.
 */

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MemberRow } from '@/components/member-row';
import { Empty, Group, LargeTitle, Screen, SectionHeader, Segmented, T, TopBar, toneColors, type Tone } from '@/components/ui';
import type { Member } from '@/data/model';
import { attention, longDate, monthLabel, rollup, rs } from '@/data/model';
import { useBranchMembers, useBranchName, useStore } from '@/data/store';
import { radii, useTheme } from '@/theme';

/** Ended first, then money owed, then ending soon; each member once. */
function needsACall(groups: ReturnType<typeof attention>): Member[] {
  const seen = new Set<string>();
  return [...groups.ended, ...groups.owing, ...groups.ending].filter((m) => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}

export default function TodayScreen() {
  const { c } = useTheme();
  const { today, gymName, endingWithin } = useStore();
  const [period, setPeriod] = useState<'today' | 'month'>('today');
  const branch = useBranchName();
  const members = useBranchMembers();
  const groups = attention(members, today, endingWithin);
  const totals = rollup(members, today, endingWithin);
  const list = needsACall(groups);
  const place = `${gymName} · ${branch}`;

  return (
    <Screen>
      <TopBar place={place} />
      <LargeTitle title="Today" sub={longDate(today)} />

      <View style={[styles.hero, { backgroundColor: c.surface }]}>
        <View style={styles.heroTop}>
          <T v="footnote" ink="muted">
            {period === 'today' ? 'Collected today' : `Collected in ${monthLabel(today)}`}
          </T>
          <View style={styles.switch}>
            <Segmented
              options={[
                { key: 'today', label: 'Today' },
                { key: 'month', label: 'This month' },
              ]}
              value={period}
              onChange={setPeriod}
            />
          </View>
        </View>
        <T v="display" ink="heroNum" num style={styles.heroNum}>
          {rs(period === 'today' ? totals.collectedToday : totals.collectedMonth)}
        </T>
        <T v="callout" ink="muted" num>
          {period === 'today'
            ? `${totals.collectedTodayCount} ${totals.collectedTodayCount === 1 ? 'payment' : 'payments'}`
            : `${totals.collectedMonthCount} payments · ${totals.newThisMonth} new · ${totals.renewalsThisMonth} renewed`}
        </T>
        <View style={styles.split}>
          <View style={[styles.heroChip, { backgroundColor: c.surface2 }]}>
            <T v="footnote" num>
              UPI {rs(period === 'today' ? totals.upiToday : totals.upiMonth)}
            </T>
          </View>
          <View style={[styles.heroChip, { backgroundColor: c.surface2 }]}>
            <T v="footnote" num>
              Cash {rs(period === 'today' ? totals.cashToday : totals.cashMonth)}
            </T>
          </View>
        </View>
      </View>

      <View style={styles.tiles}>
        <Tile n={groups.ended.length} title="Plan ended" sub="call to renew" tone="red" filter="ended" />
        <Tile n={groups.owing.length} title="Owe money" sub={`${rs(totals.outstanding)} due`} tone="amber" filter="owing" />
        <Tile n={groups.ending.length} title="Ending soon" sub={`next ${endingWithin} days`} tone="blue" filter="ending" />
      </View>

      <SectionHeader title="Needs a call" action="All members" onAction={() => router.navigate('/members')} />
      {list.length > 0 ? (
        <Group>
          {list.map((m) => (
            <MemberRow key={m.id} member={m} today={today} gym={place} />
          ))}
        </Group>
      ) : (
        <Group>
          <Empty icon="checkmark-circle-outline" title="All clear" sub="No dues and no plans ending this week." />
        </Group>
      )}
    </Screen>
  );
}

function Tile({
  n,
  title,
  sub,
  tone,
  filter,
}: {
  n: number;
  title: string;
  sub: string;
  tone: Tone;
  filter: 'ended' | 'owing' | 'ending';
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${n} ${title}, ${sub}`}
      onPress={() => router.navigate({ pathname: '/members', params: { filter } })}
      style={({ pressed }) => [styles.tile, { backgroundColor: pressed ? c.surface2 : c.surface }]}
    >
      <T v="title" num style={{ color: toneColors(c, tone).fg, fontSize: 26, lineHeight: 30 }}>
        {n}
      </T>
      <T v="footnote" numberOfLines={1}>
        {title}
      </T>
      <T v="caption" ink="muted" numberOfLines={1} num>
        {sub}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radii.xl, padding: 20 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  switch: { width: 190 },
  heroNum: { marginTop: 8, marginBottom: 4 },
  split: { flexDirection: 'row', gap: 8, marginTop: 12 },
  heroChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 10 },
  tile: { flex: 1, borderRadius: radii.lg, paddingHorizontal: 12, paddingVertical: 14, gap: 1, minHeight: 96 },
});
