/**
 * Receipt for one payment (decision 26): the card, "Give the card now" when the
 * plan is paid in full, and two ways to send it — the card as a picture to the
 * member's own WhatsApp chat, or the same details as a text message. Opened
 * right after saving a payment, or later from the member's payment list, where
 * a mistaken payment can be voided with a reason.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ReceiptCard, type CardHandle } from '@/components/receipt-card';
import { Button, Empty, Screen, T, noWebOutline } from '@/components/ui';
import { receiptFacts, receiptText, waLink, type ReceiptInput } from '@/data/messages';
import { RuleError, giveCard, rs, shortDate, voidPayment } from '@/data/model';
import { useBranchName, useStore } from '@/data/store';
import { canSendPicture, sendCardPicture } from '@/lib/send-card';
import { inter, radii, useTheme } from '@/theme';

export default function ReceiptScreen() {
  const { c } = useTheme();
  const store = useStore();
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const payment = store.allPayments.find((p) => p.id === id);
  const member = payment ? store.members.find((m) => m.id === payment.memberId) : undefined;
  const term = member && payment ? member.terms.find((t) => t.id === payment.termId) : undefined;
  const branch = useBranchName(member?.branchId);
  const card = useRef<CardHandle>(null);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState('');

  const done = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!payment || !member || !term) {
    return (
      <Screen tabs={false}>
        <Empty icon="receipt-outline" title="Receipt not found" />
        <Button label="Back" variant="secondary" onPress={done} />
      </Screen>
    );
  }

  const input: ReceiptInput = { gym: store.gymName, branch, member, payment, term, staffName: store.staffName(payment.createdBy) };
  const facts = receiptFacts(input);
  const voided = payment.voidedAt !== null;
  const isCurrent = term.id === member.term.id;
  const cardDue = facts.paidInFull && !term.cardGiven && !voided;
  const text = receiptText(input);

  const sendPicture = async () => {
    setSending(true);
    setNote(null);
    try {
      const how = await sendCardPicture(card, member.phone, text);
      if (how === 'sheet') setNote('WhatsApp did not open the chat directly, so the share menu opened instead.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not send the picture.');
    } finally {
      setSending(false);
    }
  };

  const confirmVoid = () => {
    try {
      store.saveVoid(voidPayment(payment, { reason, by: store.staffId }, store.ids));
      setVoiding(false);
      setNote('Payment voided. The balance is back on the member.');
    } catch (e) {
      setNote(e instanceof RuleError || e instanceof Error ? e.message : 'Could not void this payment.');
    }
  };

  return (
    <Screen tabs={false}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" onPress={done} hitSlop={8} style={styles.barButton}>
          <T v="body" ink="accent">
            Done
          </T>
        </Pressable>
      </View>

      <View style={styles.head}>
        <View style={[styles.tick, { backgroundColor: voided ? c.redWash : facts.paidInFull ? c.greenWash : c.amberWash }]}>
          <Ionicons
            name={voided ? 'close' : facts.paidInFull ? 'checkmark' : 'time-outline'}
            size={30}
            color={voided ? c.red : facts.paidInFull ? c.green : c.amber}
          />
        </View>
        <T v="title" accessibilityRole="header" style={{ textAlign: 'center' }}>
          {voided ? 'Payment voided' : fresh ? 'Payment saved' : `Receipt ${payment.receiptNo ?? ''}`}
        </T>
        <T v="callout" ink="muted" num style={{ textAlign: 'center' }}>
          {voided
            ? `Voided: ${payment.voidReason}`
            : facts.paidInFull
              ? `${member.name} is paid in full`
              : `${rs(facts.left)} still due${term.promisedBy ? ` by ${shortDate(term.promisedBy)}` : ''}`}
        </T>
      </View>

      {cardDue && isCurrent ? (
        <View style={[styles.cardDue, { backgroundColor: c.accentWash, borderColor: c.accent }]}>
          <Ionicons name="card-outline" size={22} color={c.ink} />
          <View style={{ flex: 1 }}>
            <T v="headline">Give the card now</T>
            <T v="callout" ink="ink2">
              Paid in full. Hand over the membership card.
            </T>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => store.saveTerm(giveCard(term))}
            style={[styles.given, { backgroundColor: c.accent }]}
          >
            <T v="footnote" style={{ color: c.accentInk }}>
              Card given
            </T>
          </Pressable>
        </View>
      ) : null}

      <ReceiptCard ref={card} {...input} voided={voided} />

      {!voided ? (
        <View style={styles.actions}>
          {canSendPicture ? (
            <Button
              label={sending ? 'Preparing…' : 'Send card picture'}
              icon="logo-whatsapp"
              variant="whatsapp"
              onPress={sendPicture}
              disabled={sending}
            />
          ) : null}
          <Button
            label="Send as text"
            icon="chatbubble-ellipses-outline"
            variant={canSendPicture ? 'secondary' : 'whatsapp'}
            onPress={() => Linking.openURL(waLink(member.phone, text))}
          />
        </View>
      ) : null}

      {note ? (
        <T v="callout" ink="muted" style={{ marginTop: 10, textAlign: 'center' }}>
          {note}
        </T>
      ) : null}

      {!voided && !fresh ? (
        voiding ? (
          <View style={[styles.void, { backgroundColor: c.surface }]}>
            <T v="footnote" ink="muted">
              Why is this payment being voided?
            </T>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. typed 1600, was 600"
              placeholderTextColor={c.muted}
              style={[styles.reason, { backgroundColor: c.surface2, color: c.ink }, noWebOutline]}
            />
            <View style={styles.voidButtons}>
              <View style={{ flex: 1 }}>
                <Button label="Keep it" variant="secondary" onPress={() => setVoiding(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Void" variant="danger" onPress={confirmVoid} disabled={reason.trim().length < 3} />
              </View>
            </View>
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setVoiding(true)} style={styles.voidLink}>
            <T v="callout" ink="red">
              Void this payment
            </T>
          </Pressable>
        )
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'flex-end', minHeight: 52, alignItems: 'center' },
  barButton: { minWidth: 64, minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
  head: { alignItems: 'center', gap: 4, marginBottom: 16 },
  tick: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  cardDue: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, borderWidth: 1.5, padding: 12, marginBottom: 14 },
  given: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center' },
  actions: { gap: 10, marginTop: 18 },
  void: { borderRadius: radii.lg, padding: 14, gap: 10, marginTop: 18 },
  reason: { minHeight: 48, borderRadius: 12, paddingHorizontal: 12, fontFamily: inter.regular, fontSize: 16 },
  voidButtons: { flexDirection: 'row', gap: 10 },
  voidLink: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', marginTop: 14 },
});
