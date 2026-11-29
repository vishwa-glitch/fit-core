/**
 * Web preview: no picture capture or WhatsApp app. The receipt screen hides the
 * picture step and offers the text receipt (wa.me) only.
 */

import type { RefObject } from 'react';

import type { CardHandle } from '@/components/receipt-card';

export const canSendPicture = false;

export async function sendCardPicture(_card: RefObject<CardHandle | null>, _phone: string, _caption: string): Promise<'whatsapp' | 'sheet'> {
  throw new Error('Sending the card picture works on the phone app only.');
}

export function oneTapStatus(): { supported: boolean; allowed: boolean } {
  return { supported: false, allowed: false };
}

export const openOneTapSettings = (): void => {};

export async function sendCardOneTap(_card: RefObject<CardHandle | null>, _phone: string, _caption: string): Promise<void> {
  throw new Error('Sending the card picture works on the phone app only.');
}
