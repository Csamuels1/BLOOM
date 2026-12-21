import { Linking } from 'react-native';

/**
 * Safe links for support contacts (issue #184, SUP-1).
 *
 * Only two kinds of link ever leave the app from Support: `tel:` for a phone
 * number and `https:` for a website. Anything else (http, javascript:, intent:,
 * sms:, a malformed address) gets no button; the contact details stay visible
 * as text, so the person can still use them by hand.
 */

/** A dialable `tel:` link for a listed number, or null if it is not one. */
export function telLink(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  // Spaces, dashes, dots and brackets are formatting; keep digits and a
  // leading plus. Letters or other symbols mean this is not a plain number.
  if (!/^\+?[\d\s\-().]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits.length < 2 || digits.length > 15) return null;
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`;
}

/** The address as an `https:` link, or null if it is anything else. */
export function httpsLink(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:' || !parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** True only for the two schemes Support may open. */
export function isAllowedContactLink(link: string): boolean {
  return link.startsWith('tel:') || httpsLink(link) === link;
}

/**
 * Ask the phone to open a contact link. Resolves true when the phone accepted
 * the request. That only means the phone or browser app was asked to open; it
 * never means a call was made, so callers must not say that it was.
 */
export async function openContactLink(link: string): Promise<boolean> {
  if (!isAllowedContactLink(link)) return false;
  try {
    await Linking.openURL(link);
    return true;
  } catch {
    return false;
  }
}
