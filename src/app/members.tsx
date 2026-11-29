/**
 * The full list for one branch, with a search box and a status filter.
 *
 * This is the notebook, in the same order a person would flip through it:
 * alphabetically by name, with the number that matters on the right.
 */

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  Card,
  EmptyNote,
  Eyebrow,
  Headline,
  MemberRow,
  Nav,
  Screen,
  SectionTitle,
} from '@/components/counter';
import { balance, expired, owes, rs, status, type Member } from '@/data/model';
import { DEFAULT_BRANCH_ID, SEED_MEMBERS, TODAY, branchName } from '@/data/seed';
import { color, font, radius, space, tabular } from '@/theme';

type Filter = 'all' | 'owing' | 'ended' | 'current';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Everyone' },
  { key: 'owing', label: 'Owes money' },
  { key: 'ended', label: 'Ended' },
  { key: 'current', label: 'Current' },
];

function matches(member: Member, filter: Filter): boolean {
  switch (filter) {
    case 'owing':
      return owes(member);
    case 'ended':
      return expired(member, TODAY);
    case 'current':
      return !expired(member, TODAY) && !owes(member);
    default:
      return true;
  }
}

export default function MembersScreen() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const branch = branchName(DEFAULT_BRANCH_ID);

  const members = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SEED_MEMBERS.filter((m) => m.branchId === DEFAULT_BRANCH_ID)
      .filter((m) => matches(m, filter))
      .filter((m) =>
        needle === ''
          ? true
          : m.name.toLowerCase().includes(needle) || m.phone.includes(needle),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [query, filter]);

  const outstanding = members.reduce((total, m) => total + balance(m), 0);

  return (
    <Screen>
      <View style={styles.head}>
        <Eyebrow>{`Heartbeat \u00b7 ${branch}`}</Eyebrow>
        <Headline>Members</Headline>
        <Text style={styles.meta}>
          {`${members.length} shown \u00b7 ${rs(outstanding)} outstanding`}
        </Text>
      </View>

      <Nav active="members" />

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Name or phone"
        placeholderTextColor={color.muted}
        autoCorrect={false}
        autoCapitalize="none"
        style={styles.search}
        accessibilityLabel="Search members by name or phone"
      />

      <View style={styles.filters}>
        {FILTERS.map((item) => {
          const active = item.key === filter;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(item.key)}
              style={({ pressed }) => [
                styles.filter,
                active && styles.filterActive,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/add')}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
        >
          <Text style={styles.addButtonText}>Add member</Text>
        </Pressable>
      </View>

      <SectionTitle count={members.length}>
        {filter === 'all' ? 'All members' : FILTERS.find((f) => f.key === filter)?.label}
      </SectionTitle>

      <Card>
        {members.length === 0 ? (
          <EmptyNote>Nobody matches that. Clear the search or pick another filter.</EmptyNote>
        ) : (
          members.map((member) => (
            <MemberRow key={member.id} member={member} today={TODAY} />
          ))
        )}
      </Card>

      <Text style={styles.footnote}>
        Sorted by name. Every row opens the member with their payment history.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm, paddingTop: space.lg },
  meta: { ...font.small, ...tabular, color: color.muted },
  search: {
    ...font.body,
    color: color.ink,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.rule,
    borderRadius: radius,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  },
  filters: { flexDirection: 'row', gap: space.xs, flexWrap: 'wrap' },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: color.rule,
    backgroundColor: color.card,
  },
  filterActive: { backgroundColor: color.accentWash, borderColor: color.accentWash },
  filterText: { ...font.smallStrong, color: color.muted },
  filterTextActive: { color: color.accentInk },
  actions: { flexDirection: 'row' },
  addButton: {
    borderRadius: radius,
    backgroundColor: color.accent,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  addButtonText: { ...font.bodyStrong, color: '#FFFFFF' },
  footnote: { ...font.micro, color: color.muted },
  pressed: { opacity: 0.6 },
});

