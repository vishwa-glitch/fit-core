/**
 * The counter sheet: the first inch of the screen answers "who owes money and
 * who expired today". Nothing else is on it.
 *
 * Milestone 1 reads seed data. Recording a payment is milestone 3, so the
 * buttons lead to the member and say so instead of pretending to save.
 */

import { router } from 'expo-router';
import { Text, View, StyleSheet } from 'react-native';

import {
  Button,
  Card,
  EmptyNote,
  Eyebrow,
  Headline,
  Lede,
  MemberRow,
  Nav,
  NotYet,
  Rule,
  Screen,
  SectionTitle,
  Stat,
} from '@/components/counter';
import { attention, balance, dayDiff, rollup, rs, shortDate } from '@/data/model';
import { DEFAULT_BRANCH_ID, SEED_MEMBERS, TODAY, branchName } from '@/data/seed';
import { color, font, space, tabular } from '@/theme';

export default function CounterScreen() {
  const branch = branchName(DEFAULT_BRANCH_ID);
  const members = SEED_MEMBERS.filter((m) => m.branchId === DEFAULT_BRANCH_ID);
  const { ended, owing, ending } = attention(members, TODAY);
  const totals = rollup(members, TODAY);

  const firstOwed = owing[0];
  const firstEnded = ended[0];
  const toCollect = owing.length;

  const headline =
    toCollect === 0
      ? 'Nothing to collect today'
      : `${toCollect} ${toCollect === 1 ? 'payment' : 'payments'} to collect before close`;

  const parts: string[] = [];
  if (firstOwed) {
    parts.push(
      `${firstOwed.name} still owes ${rs(balance(firstOwed))} of ${rs(firstOwed.fee)}.`,
    );
  }
  if (firstEnded) {
    const days = Math.abs(dayDiff(TODAY, firstEnded.expiryDate));
    const when = days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
    parts.push(`${firstEnded.name}'s plan ended ${when}.`);
  }
  // The lede names at most one owing member and one ended member, so "everyone
  // else is current" is only allowed once those named add up to the whole
  // attention list. Counting the named ones keeps the sentence true whichever
  // list is empty.
  const named = (firstOwed ? 1 : 0) + (firstEnded ? 1 : 0);
  const rest = owing.length + ended.length - named;
  if (parts.length === 0) {
    parts.push('Everyone on this branch is settled and current.');
  } else if (rest <= 0) {
    parts.push('Everyone else on this branch is current.');
  } else if (rest === 1) {
    parts.push('1 more below still owes or has lapsed \u2014 the rest of the branch is current.');
  } else {
    parts.push(`${rest} more below still owe or have lapsed \u2014 the rest of the branch is current.`);
  }

  return (
    <Screen>
      <View style={styles.head}>
        <Eyebrow>{`Heartbeat \u00b7 ${branch} \u00b7 ${shortDate(TODAY)}`}</Eyebrow>
        <Headline>{headline}</Headline>
        <Lede>{parts.join(' ')}</Lede>
      </View>

      <Nav active="counter" />

      <View style={styles.actions}>
        <Button
          label="Record payment"
          onPress={() => {
            const target = firstOwed ?? members[0];
            if (target) router.push({ pathname: '/member/[id]', params: { id: target.id } });
          }}
        />
        <Button label="Members" tone="quiet" onPress={() => router.push('/members')} />
      </View>

      <Card>
        <View style={styles.stats}>
          <Stat
            label="Cash today"
            value={rs(totals.collectedToday)}
            hint={`${totals.collectedTodayCount} ${totals.collectedTodayCount === 1 ? 'payment' : 'payments'}`}
            emphasis
          />
          <Stat
            label="Owes money"
            value={String(totals.owingCount)}
            hint={rs(totals.outstanding)}
          />
          <Stat
            label="Ending this week"
            value={String(totals.endingThisWeek)}
            hint="next 7 days"
          />
        </View>
      </Card>

      {owing.length > 0 && (
        <View style={styles.block}>
          <SectionTitle count={owing.length}>Money still owed</SectionTitle>
          <Card>
            {owing.map((member) => (
              <MemberRow key={member.id} member={member} today={TODAY} />
            ))}
          </Card>
        </View>
      )}

      {ended.length > 0 && (
        <View style={styles.block}>
          <SectionTitle count={ended.length}>Plans ended</SectionTitle>
          <Card>
            {ended.map((member) => (
              <MemberRow key={member.id} member={member} today={TODAY} />
            ))}
          </Card>
        </View>
      )}

      {ending.length > 0 && (
        <View style={styles.block}>
          <SectionTitle count={ending.length}>Ending this week</SectionTitle>
          <Card>
            {ending.map((member) => (
              <MemberRow key={member.id} member={member} today={TODAY} />
            ))}
          </Card>
        </View>
      )}

      {owing.length === 0 && ended.length === 0 && ending.length === 0 && (
        <Card>
          <EmptyNote>No dues and no endings on this branch today.</EmptyNote>
        </Card>
      )}

      <Rule />

      <NotYet>
        Milestone 1 shows these lists from seed data. Recording a payment, sending the WhatsApp
        receipt and the owner login arrive in milestones 3 to 5.
      </NotYet>

      <View style={styles.footnote}>
        <Text style={styles.footnoteText}>
          {`${members.length} members on ${branch} \u00b7 ${totals.active} current \u00b7 seed data, not the gym's records`}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm, paddingTop: space.lg },
  actions: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  stats: { flexDirection: 'row', flexWrap: 'wrap' },
  block: { gap: space.sm },
  footnote: { paddingBottom: space.lg },
  footnoteText: { ...font.micro, ...tabular, color: color.muted },
});

