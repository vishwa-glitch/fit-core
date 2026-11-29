/**
 * Decision 26b (revised twice, 2026-11-30): send the receipt card as a picture
 * to the member's WhatsApp chat.
 *
 * History: react-native-share's whatsAppNumber path launches WhatsApp twice
 * (an empty Conversation, then the share 10 ms later). On Vishva's phone only
 * the first landed — the chat opened empty. patches/react-native-share+12.3.1
 * adds `directToChat`, which skips that first launch, so only the share (with
 * the number, the picture and the caption) is sent.
 *
 * The number travels in WhatsApp's undocumented "jid" extra. Per the
 * whatsapp_direct_send plugin docs, WhatsApp honours it only when a chat with
 * that number already exists — which step 1 (the wa.me text receipt) creates.
 * If WhatsApp ignores it, it shows its own Send-to list with the picture
 * attached (the chat is at the top after step 1). If WhatsApp is missing or the
 * launch fails, the Android share sheet opens instead.
 */

import type { RefObject } from 'react';
import Share, { Social, type ShareSingleOptions } from 'react-native-share';
import { captureRef } from 'react-native-view-shot';

import { oneTap } from '../../modules/fitcore-whatsapp';

import type { CardHandle } from '@/components/receipt-card';
import { waNumber } from '@/data/messages';

export const canSendPicture = true;

export async function sendCardPicture(card: RefObject<CardHandle | null>, phone: string, caption: string): Promise<'whatsapp' | 'sheet'> {
  if (!card.current) throw new Error('The card is not on screen yet.');
  const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
  const url = uri.startsWith('file://') ? uri : `file://${uri}`;
  try {
    // whatsAppNumber and directToChat are read by the (patched) native module; not in the library's types.
    const options = {
      social: Social.Whatsapp,
      whatsAppNumber: waNumber(phone),
      directToChat: true,
      url,
      type: 'image/png',
      message: caption,
      filename: 'fitcore-card',
    } as ShareSingleOptions;
    await Share.shareSingle(options);
    return 'whatsapp';
  } catch {
    await Share.open({ url, type: 'image/png', message: caption, failOnCancel: false });
    return 'sheet';
  }
}

/** Decision 30: the phone can send the card in one go (WhatsApp present, "Display over other apps" on). */
export function oneTapStatus(): { supported: boolean; allowed: boolean } {
  const supported = oneTap.supported();
  return { supported, allowed: supported && oneTap.allowed() };
}

export const openOneTapSettings = (): void => oneTap.openSettings();

/** One go: open the member's chat, then the picture with its caption follows by itself. */
export async function sendCardOneTap(card: RefObject<CardHandle | null>, phone: string, caption: string): Promise<void> {
  if (!card.current) throw new Error('The card is not on screen yet.');
  const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
  if (!oneTap.send(waNumber(phone), uri, caption)) throw new Error('Could not open WhatsApp.');
}
