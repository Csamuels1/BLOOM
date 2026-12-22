import { ScreenFrame } from '@/components/ScreenFrame';
import { LegalPlaceholderScreen } from '@/features/settings';

/**
 * Privacy policy and terms before an account exists (AUTH-3), opened from
 * register. It reuses the clearly marked legal placeholders; the owner provides
 * the final text before launch. A distinct route name, so it never clashes
 * with the signed-in /privacy-policy and /terms pages.
 */
export default function SignedOutLegalRoute() {
  return (
    <ScreenFrame fallbackHref="/sign-in">
      <LegalPlaceholderScreen kind="privacy" />
      <LegalPlaceholderScreen kind="terms" />
    </ScreenFrame>
  );
}
