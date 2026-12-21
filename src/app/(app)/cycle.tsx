import { ErrorState } from '@/components';
import { ScreenFrame } from '@/components/ScreenFrame';
import { cycleCopy } from '@/content/cycle';
import { CycleScreen, useTrackingPreference } from '@/features/cycle';

/**
 * Optional cycle logging route (issue #34). Reached from the Today screen. The
 * CycleScreen owns the CRUD, the uncertainty-aware insight, and the disable flow
 * (keep vs delete history); this route wires its on/off state to the profile's
 * `track_cycle` preference. The save reflects server truth and fails visibly:
 * on failure the toggle reverts and a retryable error shows (#54).
 */
export default function CycleRoute() {
  const { tracking, saveError, change, retry } = useTrackingPreference();

  return (
    <ScreenFrame keyboardSafe>
      {saveError ? (
        <ErrorState
          title={cycleCopy.trackingSaveErrorTitle}
          message={cycleCopy.trackingSaveErrorBody}
          retryLabel={cycleCopy.retry}
          onRetry={() => void retry()}
        />
      ) : null}
      <CycleScreen
        tracking={tracking}
        onTrackingChange={(next) => void change(next)}
      />
    </ScreenFrame>
  );
}
