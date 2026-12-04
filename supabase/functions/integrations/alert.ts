import { extractMerchant } from './merchant.ts';

// The currency must start a word and be followed by a digit, so "offers," is not "Rs ,".
const amountPattern = /(?:\bINR|\bRs\.?|₹)\s*(\d[\d,]*(?:\.\d{1,2})?)/gi;
const transactionPattern =
  /debited|credited|spent|paid|refund|reversal|transaction|order.*(?:confirmed|placed)/i;
const maxPaise = 100_000_000_000;

const isRealDate = (value: string) => {
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(value);
};
const indiaDate = (timestamp: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
    new Date(Number(timestamp)),
  );

const alertKind = (subject: string, combined: string) => {
  if (/refund|reversal/i.test(subject)) return 'refund' as const;
  if (/credit card.*payment|payment.*credit card|payment received.*card/i.test(combined))
    return 'transfer' as const;
  if (/credited/i.test(combined) && !/debited/i.test(combined)) return 'income' as const;
  return 'expense' as const;
};

/** Returns null when the email cannot be read as a transaction. Never throws on its content. */
export const parseAlert = (subject: string, text: string, timestamp: string) => {
  const combined = `${subject}\n${text}`;
  if (!transactionPattern.test(combined)) return null;
  const amountPaise = Array.from(combined.matchAll(amountPattern), (match) =>
    Math.round(Number(match[1].replaceAll(',', '')) * 100),
  ).find((value) => value > 0 && value <= maxPaise);
  if (!amountPaise) return null;
  const parsed = combined.match(/\b(\d{2})[-/](\d{2})[-/](\d{4})\b/);
  const written = parsed ? `${parsed[3]}-${parsed[2]}-${parsed[1]}` : '';
  return {
    merchant: extractMerchant(combined, subject),
    amountPaise,
    date: written && isRealDate(written) ? written : indiaDate(timestamp),
    kind: alertKind(subject, combined),
  };
};
