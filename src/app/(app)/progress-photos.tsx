import { ScreenFrame } from '@/components/ScreenFrame';
import { ProgressPhotosScreen } from '@/features/photos';

/**
 * Private progress photos route (issue #27). Reached from the Today screen. The
 * screen itself owns the optional picker, signed-URL display, and replace/delete
 * flows, all scoped to the signed-in user; this route just frames it.
 */
export default function ProgressPhotosRoute() {
  return (
    <ScreenFrame>
      <ProgressPhotosScreen />
    </ScreenFrame>
  );
}
