import { ScreenFrame } from '@/components/ScreenFrame';
import { LegalPlaceholderScreen } from '@/features/settings';

/**
 * Terms of use route (issue #52). A clearly marked placeholder: the final terms
 * are provided by the owner before launch.
 */
export default function TermsRoute() {
  return (
    <ScreenFrame>
      <LegalPlaceholderScreen kind="terms" />
    </ScreenFrame>
  );
}
