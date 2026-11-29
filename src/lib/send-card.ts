/**
 * Decision 26b, revised 2026-11-30 after Vishva's phone test: send the receipt
 * card as a picture through WhatsApp's own "Send to…" screen.
 *
 * Why not straight to the member's number: react-native-share's whatsAppNumber
 * path (WhatsAppShare.java) launches WhatsApp twice — an empty Conversation
 * first, then the share 10 ms later. On Vishva's phone only the first landed:
 * the chat opened with no picture and no caption. That path relies on an
 * undocumented WhatsApp extra ("jid"), so we no longer use it.
 *
 * The receipt screen therefore sends the text first (wa.me opens the member's
 * own chat), then the picture here: that chat is at the top of WhatsApp's
 * recent list, one tap away. Falls back to the Android share sheet.
 */

import type { RefObject } from 'react';
import Share, { Social } from 'react-native-share';
import { captureRef } from 'react-native-view-shot';

import type { CardHandle } from '@/components/receipt-card';

export const canSendPicture = true;

export async function sendCardPicture(card: RefObject<CardHandle | null>, caption: string): Promise<'whatsapp' | 'sheet'> {
  if (!card.current) throw new Error('The card is not on screen yet.');
  const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
  const url = uri.startsWith('file://') ? uri : `file://${uri}`;
  try {
    await Share.shareSingle({ social: Social.Whatsapp, url, type: 'image/png', message: caption, filename: 'fitcore-card' });
    return 'whatsapp';
  } catch {
    await Share.open({ url, type: 'image/png', message: caption, failOnCancel: false });
    return 'sheet';
  }
}
