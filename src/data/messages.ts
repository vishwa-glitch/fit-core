/**
 * WhatsApp text and links. No React Native imports: plain node can test it.
 *
 * The wording is a draft for the gym to confirm (fitcore/HANDOFF.md section 6).
 * A wa.me link only opens WhatsApp with the text filled in; staff press send.
 * No account, approval or template is needed for that (HANDOFF section 14).
 */

import type { Member } from './model';
import { PLAN_LABEL, balance, daysLeft, rs, shortDate } from './model';

/** Indian mobile numbers are stored as 10 digits; WhatsApp wants the country code. */
export function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

export function waLink(phone: string, text: string): string {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** The nudge sent from the Today list: renew, or clear what is still due. */
export function reminderText(member: Member, gym: string, today: string): string {
  const hi = `Hi ${firstName(member.name)},`;
  const days = daysLeft(member, today);
  const due = balance(member);
  const plan = PLAN_LABEL[member.plan];

  if (days < 0) {
    const money = due > 0 ? ` ${rs(due)} is also still due.` : '';
    return `${hi} your ${plan} plan at ${gym} ended on ${shortDate(member.expiryDate)}.${money} Reply here or visit the desk to renew.`;
  }
  if (due > 0) {
    return `${hi} ${rs(due)} is still due on your ${plan} plan at ${gym} (valid till ${shortDate(member.expiryDate)}). You can pay at the desk or by UPI.`;
  }
  const when = days === 0 ? 'today' : `on ${shortDate(member.expiryDate)}`;
  return `${hi} your ${plan} plan at ${gym} ends ${when}. Reply here or visit the desk to renew.`;
}
