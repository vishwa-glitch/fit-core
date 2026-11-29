/**
 * WhatsApp text and links. No React Native imports: plain node can test it.
 *
 * The wording is a draft for the gym to confirm (fitcore/HANDOFF.md section 6).
 * A wa.me link only opens WhatsApp with the text filled in; staff press send.
 * No account, approval or template is needed for that (HANDOFF section 14).
 */

import type { Member, Payment, Term } from './model';
import { PLAN_LABEL, balance, daysLeft, fullDate, isLive, rs, shortDate } from './model';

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

// ---------- receipt (decision 26a: a text message laid out like the card) ----------

export type ReceiptInput = {
  gym: string;
  branch: string;
  member: Member;
  payment: Payment;
  term: Term;
  staffName: string;
};

/** What the receipt says about the money, shared by the text and the picture. */
export function receiptFacts(r: ReceiptInput) {
  // The balance as it stood right after this payment: earlier live payments on
  // the same plan plus this one. Later payments do not change an old receipt.
  const before = r.member.payments
    .filter((p) => p.termId === r.term.id && isLive(p) && p.id !== r.payment.id)
    .filter((p) => p.createdAt < r.payment.createdAt || (p.createdAt === r.payment.createdAt && p.date < r.payment.date))
    .reduce((s, p) => s + p.amount, 0);
  const left = Math.max(0, r.term.fee - before - r.payment.amount);
  return {
    left,
    paidInFull: left === 0,
    valid: `${shortDate(r.term.start)} – ${fullDate(r.term.end)}`,
    method: r.payment.method === 'upi' ? 'UPI' : 'Cash',
  };
}

const pad = (label: string) => label.padEnd(9, ' ');

/**
 * WhatsApp formatting: *bold*, _italic_, ```monospace```. The monospace block
 * lines the fields up like the printed card.
 */
export function receiptText(r: ReceiptInput): string {
  const f = receiptFacts(r);
  const lines = [
    `${pad('ID No.')}${r.member.number}`,
    `${pad('Name')}${r.member.name}`,
    `${pad('Plan')}${PLAN_LABEL[r.term.plan]}`,
    `${pad('Valid')}${f.valid}`,
    `${pad('Paid')}${rs(r.payment.amount)} · ${f.method} · ${shortDate(r.payment.date)}`,
    `${pad('Balance')}${rs(f.left)}`,
  ];
  const status = f.paidInFull
    ? '✅ *Paid in full* — show this message at the desk.'
    : `⏳ *${rs(f.left)} still due*${r.term.promisedBy ? ` by ${shortDate(r.term.promisedBy)}` : ''}. Your card is handed over once it is paid.`;
  return [
    `*${r.gym.toUpperCase()} · ${r.branch}*`,
    '_Membership receipt_',
    '',
    '```' + lines.join('\n') + '```',
    '',
    status,
    `Receipt ${r.payment.receiptNo ?? '—'} · by ${r.staffName}`,
  ].join('\n');
}
