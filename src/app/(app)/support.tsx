import { ScreenFrame } from '@/components/ScreenFrame';
import { SupportScreen } from '@/features/support';

/**
 * Support route (issue #49). Always reachable ("talk to someone"): it shows
 * reviewed regional resources when available and an always-present way to reach
 * out otherwise. Messages are non-diagnostic.
 */
export default function SupportRoute() {
  return (
    <ScreenFrame>
      <SupportScreen />
    </ScreenFrame>
  );
}
