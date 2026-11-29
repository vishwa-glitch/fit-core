/**
 * Receipt for one payment (decision 26): the card, "Give the card now" when the
 * plan is paid in full, and two ways to send it — the card as a picture to the
 * member's own WhatsApp chat, or the same details as a text message. Opened
 * right after saving a payment, or later from the member's payment list, where
 * a mistaken payment can be voided with a reason.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ReceiptCard, type CardHandle } from '@/components/receipt-card';
import { Button, Empty, Screen, T, noWebOutline } from '@/components/ui';
import { receiptFacts, receiptText, waLink, type ReceiptInput } from '@/data/messages';
import { RuleError, fullDate, giveCard, rs, shortDate, voidPayment } from '@/data/model';
import { useBranchName, useStore } from '@/data/store';
import { canSendPicture, oneTapStatus, sendCardOneTap, sendCardPicture } from '@/lib/send-card';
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
  const [textSent, setTextSent] = useState(false);
  const [pictureSent, setPictureSent] = useState(false);
  // WhatsApp honours the member's number only for a chat this phone has opened
  // before (Vishva's test, 2026-11-30). The text step opens it; when staff come
  // back to the app, the picture goes into that same chat by itself.
  const awaitingReturn = useRef(false);
  const [oneGo, setOneGo] = useState(oneTapStatus);
  const sendPictureRef = useRef<() => void>(() => {});
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setOneGo(oneTapStatus());
      if (state === 'active' && awaitingReturn.current) {
        awaitingReturn.current = false;
        setTimeout(() => sendPictureRef.current(), 700);
      }
    });
    return () => sub.remove();
  }, []);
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
  const firstName = member.name.split(' ')[0];

  const sendPicture = async () => {
    setSending(true);
    setNote(null);
    try {
      const caption = `Membership card · ${member.name} · ID No. ${member.number} · valid till ${fullDate(term.end)}`;
      const how = await sendCardPicture(card, member.phone, caption);
      setPictureSent(true);
      if (how === 'sheet') setNote('WhatsApp was not found, so the share menu opened instead.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not send the picture.');
    } finally {
      setSending(false);
    }
  };

  // Decision 30: one go — the chat opens and the card follows by itself.
  const sendOneGo = async () => {
    setSending(true);
    setNote(null);
    try {
      const caption = `Membership card · ${member.name} · ID No. ${member.number} · valid till ${fullDate(term.end)}`;
      await sendCardOneTap(card, member.phone, caption);
      setPictureSent(true);
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not send the card.');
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
          {oneGo.allowed ? (
            <>
              <Button
                label={sending ? 'Preparing\u2026' : pictureSent ? 'Send the card again' : 'Send card on WhatsApp'}
                icon="logo-whatsapp"
                variant={pictureSent ? 'secondary' : 'whatsapp'}
                onPress={sendOneGo}
                disabled={sending}
              />
              <View style={[styles.steps, { backgroundColor: c.surface }]}>
                <Step
                  n={1}
                  done={pictureSent}
                  text={`Opens ${firstName}\u2019s chat; the card and its caption follow by themselves. Press send.`}
                />
              </View>
              <Pressable accessibilityRole="button" onPress={() => Linking.openURL(waLink(member.phone, text))} style={styles.again}>
                <T v="callout" ink="accent">
                  Also send the text receipt
                </T>
              </Pressable>
            </>
          ) : (
            <>
            <Button
              label={textSent ? 'Send on WhatsApp again' : 'Send on WhatsApp'}
              icon="logo-whatsapp"
              variant={textSent ? 'secondary' : 'whatsapp'}
              onPress={() => {
                setTextSent(true);
                if (canSendPicture) {
                  sendPictureRef.current = sendPicture;
                  awaitingReturn.current = true;
                }
                Linking.openURL(waLink(member.phone, text));
              }}
            />
            <View style={[styles.steps, { backgroundColor: c.surface }]}>
              <Step n={1} done={textSent} text={`Receipt text into ${firstName}\u2019s chat \u2014 press send`} />
              {canSendPicture ? (
                <Step
                  n={2}
                  done={pictureSent}
                  text={sending ? 'Preparing the card picture\u2026' : 'Card picture \u2014 opens by itself when you come back'}
                />
              ) : null}
            </View>
            {canSendPicture && textSent ? (
              <Pressable accessibilityRole="button" onPress={sendPicture} disabled={sending} style={styles.again}>
                <T v="callout" ink="accent">
                  Send the card picture again
                </T>
              </Pressable>
            ) : null}
              {oneGo.supported ? (
                <T v="callout" ink="muted" style={{ textAlign: 'center' }}>
                  Tip: turn on one-tap sending in Settings to skip the text step.
                </T>
              ) : null}
            </>
          )}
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

/** One line of the send progress: numbered until done, then a tick. */
function Step({ n, done, text }: { n: number; done: boolean; text: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.stepRow}>
      <View style={[styles.stepNum, { backgroundColor: done ? c.greenWash : c.surface2 }]}>
        {done ? (
          <Ionicons name="checkmark" size={14} color={c.green} />
        ) : (
          <T v="caption" ink="ink2">
            {n}
          </T>
        )}
      </View>
      <T v="callout" ink={done ? 'ink' : 'muted'} style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { borderRadius: radii.lg, padding: 14, gap: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  again: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
  stepNum: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', justifyContent: 'flex-end', minHeight: 52, alignItems: 'center' },
  barButton: { minWidth: 64, minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
  head: { alignItems: 'center', gap: 4, marginBottom: 16 },
  tick: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  cardDue: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, borderWidth: 1.5, padding: 12, marginBottom: 14 },
  given: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center' },
  actions: { gap: 12, marginTop: 18 },
  void: { borderRadius: radii.lg, padding: 14, gap: 10, marginTop: 18 },
  reason: { minHeight: 48, borderRadius: 12, paddingHorizontal: 12, fontFamily: inter.regular, fontSize: 16 },
  voidButtons: { flexDirection: 'row', gap: 10 },
  voidLink: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', marginTop: 14 },
});
