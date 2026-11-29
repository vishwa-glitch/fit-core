/**
 * Owner (DEMO-SCRIPT beat 6): three numbers across every branch, then the same
 * numbers per branch. Read-only, no charts (decision 6).
 */

import { StyleSheet, View } from 'react-native';

import { Group, LargeTitle, Screen, SectionHeader, T, TopBar } from '@/components/ui';
import { monthLabel, perBranch, rollup, rs } from '@/data/model';
import { useStore } from '@/data/store';
import { radii, useTheme } from '@/theme';

export default function OwnerScreen() {
  const { c } = useTheme();
  const { members, branches: branchList, today, gymName, endingWithin } = useStore();
  const all = rollup(members, today, endingWithin);
  const branches = perBranch(members, branchList, today, endingWithin);

  return (
    <Screen>
      <TopBar place={`${gymName} · All branches`} />
      <LargeTitle title="Owner" sub={`${monthLabel(today)} · ${branchList.length} branches`} />

      <View style={[styles.hero, { backgroundColor: c.surface }]}>
        <T v="footnote" ink="muted">
          Collected this month
        </T>
        <T v="display" ink="heroNum" num style={{ marginTop: 4, marginBottom: 6 }}>
          {rs(all.collectedMonth)}
        </T>
        <T v="callout" ink="muted" num>
          {all.collectedMonthCount} payments across {branchList.length} branches
        </T>
      </View>

      <View style={styles.tiles}>
        <View style={[styles.tile, { backgroundColor: c.surface }]}>
          <T v="title" ink="amber" num numberOfLines={1} adjustsFontSizeToFit>
            {rs(all.outstanding)}
          </T>
          <T v="footnote">Still due</T>
          <T v="caption" ink="muted" num>
            {all.owingCount} members owe
          </T>
        </View>
        <View style={[styles.tile, { backgroundColor: c.surface }]}>
          <T v="title" ink="blue" num>
            {all.endingThisWeek}
          </T>
          <T v="footnote">Ending this week</T>
          <T v="caption" ink="muted" num>
            {all.ended} already ended
          </T>
        </View>
      </View>

      <SectionHeader title="By branch" />
      <Group inset={16}>
        {branches.map(({ branch, rollup: r }) => (
          <View key={branch.id} style={styles.branch}>
            <View style={{ flex: 1 }}>
              <T v="headline">{branch.name}</T>
              <T v="callout" ink="muted" num>
                {r.memberCount} members · {r.endingThisWeek} ending soon
              </T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T v="headline" num>
                {rs(r.collectedMonth)}
              </T>
              <T v="callout" ink={r.outstanding > 0 ? 'amber' : 'muted'} num>
                {rs(r.outstanding)} due
              </T>
            </View>
          </View>
        ))}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radii.xl, padding: 20 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 10 },
  tile: { flex: 1, borderRadius: radii.lg, padding: 14, gap: 1 },
  branch: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 64 },
});
