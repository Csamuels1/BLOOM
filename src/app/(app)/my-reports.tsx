import { ScreenFrame } from '@/components/ScreenFrame';
import { MyReportsScreen } from '@/features/reporting';

/**
 * My reports route (issue #40). Shows the caller's own reports and their status
 * in plain language. No reporter identity is ever exposed to anyone else.
 */
export default function MyReportsRoute() {
  return (
    <ScreenFrame>
      <MyReportsScreen />
    </ScreenFrame>
  );
}
