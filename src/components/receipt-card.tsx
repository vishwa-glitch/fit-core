/**
 * The membership receipt as a card (decision 26b). Always in FitCore's dark
 * look, whatever the app theme, so every member receives the same object. The
 * receipt screen shows it and captures this exact view as the picture sent on
 * WhatsApp. It carries the paper card's fields: ID No., name, plan, dates, who.
 */

import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';

import { receiptFacts, type ReceiptInput } from '@/data/messages';
import { PLAN_LABEL, fullDate, rs, shortDate } from '@/data/model';
import { dark, inter } from '@/theme';

const INK = dark.ink;
const MUTED = '#A1A1A8';
const VOLT = dark.accent;
const AMBER = dark.amber;

function Label({ children }: { children: string }) {
  return (
    <Text style={styles.label} maxFontSizeMultiplier={1}>
      {children}
    </Text>
  );
}

function Value({ children, style }: { children: string; style?: TextStyle }) {
  return (
    <Text style={[styles.value, style]} maxFontSizeMultiplier={1} numberOfLines={1}>
      {children}
    </Text>
  );
}

/** Text inside never scales with the phone's font size: the picture must look the same for everyone. */
export type CardHandle = ComponentRef<typeof View>;

export const ReceiptCard = forwardRef<CardHandle, ReceiptInput & { voided?: boolean }>(function ReceiptCard(props, ref) {
  const f = receiptFacts(props);
  const statusColor = props.voided ? '#FF6B61' : f.paidInFull ? VOLT : AMBER;
  const statusText = props.voided ? 'VOIDED' : f.paidInFull ? 'PAID IN FULL' : 'PART PAID';

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.gym} maxFontSizeMultiplier={1}>
            {props.gym.toUpperCase()}
          </Text>
          <Text style={styles.branch} maxFontSizeMultiplier={1}>
            {props.branch} · Membership receipt
          </Text>
        </View>
        <View style={[styles.status, { borderColor: statusColor }]}>
          <Text style={[styles.statusText, { color: statusColor }]} maxFontSizeMultiplier={1}>
            {statusText}
          </Text>
        </View>
      </View>

      <Text style={styles.name} maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit>
        {props.member.name}
      </Text>
      <Text style={styles.idNo} maxFontSizeMultiplier={1}>
        ID No. {props.member.number}
      </Text>

      <View style={styles.perforation}>
        {Array.from({ length: 22 }, (_, i) => (
          <View key={i} style={styles.dot} />
        ))}
      </View>

      <View style={styles.grid}>
        <View style={styles.cell}>
          <Label>PLAN</Label>
          <Value>{PLAN_LABEL[props.term.plan]}</Value>
        </View>
        <View style={styles.cell}>
          <Label>VALID TILL</Label>
          <Value>{fullDate(props.term.end)}</Value>
        </View>
        <View style={styles.cell}>
          <Label>PAID</Label>
          <Value style={{ color: VOLT }}>{rs(props.payment.amount)}</Value>
          <Text style={styles.sub} maxFontSizeMultiplier={1}>
            {f.method} · {shortDate(props.payment.date)}
          </Text>
        </View>
        <View style={styles.cell}>
          <Label>BALANCE</Label>
          <Value style={{ color: f.left > 0 ? AMBER : INK }}>{rs(f.left)}</Value>
          <Text style={styles.sub} maxFontSizeMultiplier={1}>
            {f.left > 0 && props.term.promisedBy ? `by ${shortDate(props.term.promisedBy)}` : f.left > 0 ? 'still due' : 'nothing due'}
          </Text>
        </View>
      </View>

      <View style={styles.foot}>
        <Text style={styles.footText} maxFontSizeMultiplier={1}>
          {props.payment.receiptNo ?? '—'} · by {props.staffName}
        </Text>
        <View style={styles.brand}>
          <View style={styles.mark}>
            <View style={[styles.bar, { left: 4, top: 3.75, width: 7.2, height: 2 }]} />
            <View style={[styles.bar, { left: 4, top: 6.6, width: 4.9, height: 2 }]} />
            <View style={[styles.bar, { left: 4, top: 3.75, width: 2, height: 7.5 }]} />
          </View>
          <Text style={styles.footText} maxFontSizeMultiplier={1}>
            fitcore
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: 340,
    alignSelf: 'center',
    backgroundColor: '#111113',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2A2A2E',
    padding: 22,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  gym: { fontFamily: inter.bold, fontSize: 15, letterSpacing: 2, color: INK },
  branch: { fontFamily: inter.medium, fontSize: 12, color: MUTED, marginTop: 2 },
  status: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontFamily: inter.bold, fontSize: 11, letterSpacing: 1 },
  name: { fontFamily: inter.bold, fontSize: 28, letterSpacing: -0.8, color: INK, marginTop: 22 },
  idNo: { fontFamily: inter.semibold, fontSize: 14, color: MUTED, marginTop: 2, fontVariant: ['tabular-nums'] },
  perforation: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 18 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#2E2E33' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  cell: { width: '50%', paddingRight: 8 },
  label: { fontFamily: inter.semibold, fontSize: 10.5, letterSpacing: 1.2, color: MUTED },
  value: { fontFamily: inter.bold, fontSize: 19, letterSpacing: -0.3, color: INK, marginTop: 3, fontVariant: ['tabular-nums'] },
  sub: { fontFamily: inter.medium, fontSize: 12, color: MUTED, marginTop: 1 },
  foot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#2A2A2E',
  },
  footText: { fontFamily: inter.medium, fontSize: 11.5, color: MUTED, fontVariant: ['tabular-nums'] },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mark: { width: 15, height: 15, borderRadius: 4.6, backgroundColor: VOLT },
  bar: { position: 'absolute', backgroundColor: '#0B0B0C', borderRadius: 1 },
});
