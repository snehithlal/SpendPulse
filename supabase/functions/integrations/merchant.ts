// Bank alerts often open with "to inform you that…", which is not a merchant.
const filler =
  /^(?:inform|let|know|you|your|the|this|that|be|a|an|our|us|view|check|avail|get|report|block)\b|\b(?:rs|inr)\b/i;

export const extractMerchant = (text: string, fallback: string) => {
  const matches = text.matchAll(
    /\b(?:at|towards|to)\s+(?=([A-Za-z][A-Za-z0-9 &'._-]{2,70}?)(?:\s+on\s|\n|\.(?:\s|$)|$))/gi,
  );
  for (const match of matches) {
    const merchant = match[1].trim();
    if (!filler.test(merchant)) return merchant;
  }
  return fallback.slice(0, 120);
};
