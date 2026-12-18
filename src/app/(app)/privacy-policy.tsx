import { ScreenFrame } from '@/components/ScreenFrame';
import { LegalPlaceholderScreen } from '@/features/settings';

/**
 * Privacy policy route (issue #52). A clearly marked placeholder: the final
 * policy is provided by the owner before launch.
 */
export default function PrivacyPolicyRoute() {
  return (
    <ScreenFrame>
      <LegalPlaceholderScreen kind="privacy" />
    </ScreenFrame>
  );
}
