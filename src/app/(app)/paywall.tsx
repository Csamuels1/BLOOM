import { ScreenFrame } from '@/components/ScreenFrame';
import { PaywallScreen } from '@/features/subscription';

/**
 * Pro paywall route (issue #43). Shows store-priced plans with purchase and
 * restore. Entitlement is enforced server-side (#45); this screen only offers
 * the purchase. On web, where native purchasing is unavailable, it explains that
 * Pro is managed from the mobile app.
 */
export default function PaywallRoute() {
  return (
    <ScreenFrame>
      <PaywallScreen />
    </ScreenFrame>
  );
}
