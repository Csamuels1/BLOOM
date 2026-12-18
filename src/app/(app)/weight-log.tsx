import { ScreenFrame } from '@/components/ScreenFrame';
import { WeightLogScreen } from '@/features/weight';

/**
 * Weight log route (issue #25). Reached from the Today screen's "Log a weight"
 * quick action. The screen itself owns loading/error/empty states and the
 * add/edit/delete flow; this route just frames it in the app chrome.
 */
export default function WeightLogRoute() {
  return (
    <ScreenFrame keyboardSafe>
      <WeightLogScreen />
    </ScreenFrame>
  );
}
