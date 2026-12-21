import { ScreenFrame } from '@/components/ScreenFrame';
import { BlockedMembersScreen } from '@/features/reporting';

/**
 * Blocked members route (issue #40). Lists the members you've blocked and lets
 * you unblock them. Blocking hides posts in both directions (enforced server-side).
 */
export default function BlockedRoute() {
  return (
    <ScreenFrame>
      <BlockedMembersScreen />
    </ScreenFrame>
  );
}
