/**
 * Owner roll-up: three numbers across branches, read-only, no charts.
 *
 * Milestone 5 makes this an owner-only login and adds the spreadsheet export.
 * Milestone 1 shows the numbers against seed data for two branches, which is
 * the check that the arithmetic reconciles with the member rows.
 */

import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Eyebrow, Headline, Lede, Nav, NotYet, Rule, Screen, SectionTitle, Stat } from '@/components/counter';
import { perBranch, rollup, rs } from '@/data/model';
import { BRANCHES, SEED_MEMBERS, TODAY } from '@/data/seed';
import { color, font, space, tabular } from '@/theme';

export default function OwnerScreen() {
  const all = rollup(SEED_MEMBERS, TODAY);
  const branches = perBranch(SEED_MEMBERS, BRANCHES, TODAY);

  return (
    <Screen>
      <View style={styles.head}>
        <Eyebrow>{`Heartbeat \u00b7 all branches \u00b7 ${BRANCHES.length} of 8 seeded`}</Eyebrow>
        <Headline>This month, across the gym</Headline>
        <Lede>
          Three numbers the owner asks for and cannot get from the notebook without flipping pages.
        </Lede>
      </View>

      <Nav active="owner" />

      <Card>
        <View style={styles.stats}>
          <Stat
            label="Collected this month"
            value={rs(all.collectedMonth)}
            hint={`${all.collectedMonthCount} payments`}
            emphasis
          />
          <Stat
            label="Outstanding"
            value={rs(all.outstanding)}
            hint={`${all.owingCount} members owe`}
          />
          <Stat
            label="Ending this week"
            value={String(all.endingThisWeek)}
            hint={`${all.ended} already ended`}
          />
        </View>
      </Card>

      <SectionTitle>By branch</SectionTitle>
      <Card>
        <View style={styles.branchHead}>
          <Text style={[styles.branchCell, styles.branchName]}>Branch</Text>
          <Text style={styles.branchCell}>Members</Text>
          <Text style={styles.branchCell}>Collected</Text>
          <Text style={styles.branchCell}>Outstanding</Text>
        </View>
        {branches.map(({ branch, rollup: row }) => (
          <View key={branch.id} style={styles.branchRow}>
            <Text style={[styles.branchCell, styles.branchName]} numberOfLines={1}>
              {branch.name}
            </Text>
            <Text style={styles.branchCell}>{row.memberCount}</Text>
            <Text style={styles.branchCell}>{rs(row.collectedMonth)}</Text>
            <Text style={styles.branchCell}>{rs(row.outstanding)}</Text>
          </View>
        ))}
        <Rule />
        <View style={styles.branchRow}>
          <Text style={[styles.branchCell, styles.branchName, styles.total]}>Total</Text>
          <Text style={[styles.branchCell, styles.total]}>{all.memberCount}</Text>
          <Text style={[styles.branchCell, styles.total]}>{rs(all.collectedMonth)}</Text>
          <Text style={[styles.branchCell, styles.total]}>{rs(all.outstanding)}</Text>
        </View>
      </Card>

      <Card tint="white">
        <View style={styles.note}>
          <Text style={styles.noteText}>
            {`Reconciles with ${SEED_MEMBERS.length} member rows: ${all.active} current, ${all.ended} ended, ${rs(all.outstanding)} owed across ${all.owingCount} people.`}
          </Text>
        </View>
      </Card>

      <View style={styles.actions}>
        <Button label="Back to counter" tone="quiet" onPress={() => router.push('/')} />
      </View>

      <NotYet>
        Milestone 5 adds the owner login (a staff login must not open this screen) and the one-tap
        spreadsheet export. Milestone 1 shows two seeded branches, not the real eight.
      </NotYet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm, paddingTop: space.lg },
  stats: { flexDirection: 'row', flexWrap: 'wrap' },

  branchHead: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  branchRow: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.rule,
  },
  branchCell: { ...font.small, ...tabular, color: color.ink2, flex: 1, textAlign: 'right' },
  branchName: { flex: 1.4, textAlign: 'left' },
  total: { color: color.ink, fontWeight: '700' },

  note: { padding: space.lg },
  noteText: { ...font.small, ...tabular, color: color.ink2 },
  actions: { flexDirection: 'row' },
});

