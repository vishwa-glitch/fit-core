/**
 * Members: the notebook, searchable. Alphabetical, with a status filter that
 * the Today tiles open pre-set.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { MemberRow } from '@/components/member-row';
import { Empty, Group, LargeTitle, Screen, Segmented, TopBar, noWebOutline } from '@/components/ui';
import { endingSoon, expired, owes, type Member } from '@/data/model';
import { useBranchMembers, useBranchName, useStore } from '@/data/store';
import { inter, radii, useTheme } from '@/theme';

type Filter = 'all' | 'ended' | 'owing' | 'ending';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'ended', label: 'Ended' },
  { key: 'owing', label: 'Owes' },
  { key: 'ending', label: 'Ending' },
];

function isFilter(value: unknown): value is Filter {
  return value === 'all' || value === 'ended' || value === 'owing' || value === 'ending';
}

function matches(member: Member, filter: Filter, today: string, within: number): boolean {
  switch (filter) {
    case 'ended':
      return expired(member, today);
    case 'owing':
      return owes(member);
    case 'ending':
      return endingSoon(member, today, within);
    default:
      return true;
  }
}

export default function MembersScreen() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<Filter>(isFilter(params.filter) ? params.filter : 'all');
  const [query, setQuery] = useState('');

  // A Today tile can open this tab again with a different filter.
  useEffect(() => {
    if (isFilter(params.filter)) setFilter(params.filter);
  }, [params.filter]);

  const { today, gymName, endingWithin } = useStore();
  const branch = useBranchName();
  const place = `${gymName} · ${branch}`;
  const all = useBranchMembers();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return all
      .filter((m) => matches(m, filter, today, endingWithin))
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          (digits.length > 0 && (String(m.number) === digits || (digits.length >= 4 && m.phone.includes(digits)))),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [all, filter, query, today, endingWithin]);

  return (
    <Screen>
      <TopBar place={place} />
      <LargeTitle title="Members" sub={`${all.length} on ${branch}`} />

      <View style={[styles.search, { backgroundColor: c.surface }]}>
        <Ionicons name="search" size={18} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Name, ID No. or phone"
          placeholderTextColor={c.muted}
          accessibilityLabel="Search members by name, ID number or phone"
          autoCorrect={false}
          style={[styles.searchInput, { color: c.ink }, noWebOutline]}
        />
      </View>

      <View style={styles.filters}>
        <Segmented options={FILTERS} value={filter} onChange={setFilter} />
      </View>

      <Group>
        {shown.length > 0 ? (
          shown.map((m) => <MemberRow key={m.id} member={m} today={today} gym={place} />)
        ) : (
          <Empty icon="search-outline" title="No one here" sub="Try another name, number or filter." />
        )}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  searchInput: { flex: 1, fontFamily: inter.regular, fontSize: 17, minHeight: 48 },
  filters: { marginTop: 12, marginBottom: 14 },
});
