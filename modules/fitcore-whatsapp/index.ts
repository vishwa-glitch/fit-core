/**
 * JS side of the one-go WhatsApp card send (decision 30). Android only; on web
 * and in node tests the native module is absent and everything reports false.
 */

import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type Native = {
  isWhatsAppInstalled(): boolean;
  canDrawOverlays(): boolean;
  openOverlaySettings(): void;
  sendCardToNumber(number: string, filePath: string, caption: string, delayMs: number): boolean;
};

const native = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('FitcoreWhatsapp') : null;

export const oneTap = {
  /** The phone can do it at all: Android, module present, WhatsApp installed. */
  supported: (): boolean => !!native && native.isWhatsAppInstalled(),
  /** "Display over other apps" is on for FitCore. */
  allowed: (): boolean => !!native && native.canDrawOverlays(),
  openSettings: (): void => native?.openOverlaySettings(),
  send: (number: string, filePath: string, caption: string, delayMs = 1500): boolean =>
    native ? native.sendCardToNumber(number, filePath, caption, delayMs) : false,
};
