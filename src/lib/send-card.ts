/**
 * Decision 26b: send the receipt card as a picture to the member's own WhatsApp
 * chat, with the text receipt as its caption. Staff only press send.
 *
 * `whatsAppNumber` makes react-native-share set WhatsApp's "jid" extra
 * (node_modules/react-native-share/.../ShareIntent.java). That extra is not a
 * documented WhatsApp API, so if WhatsApp ignores it or is missing, we fall
 * back to the Android share sheet with the same picture and caption.
 */

import type { RefObject } from 'react';

import type { CardHandle } from '@/components/receipt-card';
import Share, { Social, type ShareSingleOptions } from 'react-native-share';
import { captureRef } from 'react-native-view-shot';

import { waNumber } from '@/data/messages';

export const canSendPicture = true;

export async function sendCardPicture(card: RefObject<CardHandle | null>, phone: string, caption: string): Promise<'whatsapp' | 'sheet'> {
  if (!card.current) throw new Error('The card is not on screen yet.');
  const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
  const url = uri.startsWith('file://') ? uri : `file://${uri}`;
  try {
    // whatsAppNumber is read by the native module but missing from the library's types.
    const options = {
      social: Social.Whatsapp,
      whatsAppNumber: waNumber(phone),
      url,
      type: 'image/png',
      message: caption,
      filename: 'fitcore-receipt',
    } as ShareSingleOptions;
    await Share.shareSingle(options);
    return 'whatsapp';
  } catch {
    await Share.open({ url, type: 'image/png', message: caption, failOnCancel: false });
    return 'sheet';
  }
}
