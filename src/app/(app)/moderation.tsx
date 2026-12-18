import { ScreenFrame } from '@/components/ScreenFrame';
import { ModerationQueueScreen } from '@/features/moderation';

/**
 * Staff moderation route (issue #41). The functional queue is web-only: on
 * native this renders a stub pointing to the web dashboard (Metro resolves the
 * platform file). Authorization is enforced server-side — the screen reads
 * nothing and every action is declined for a non-moderator regardless of route
 * access. A slightly wider column than the member screens suits the review work.
 */
export default function ModerationRoute() {
  return (
    <ScreenFrame maxWidth={720}>
      <ModerationQueueScreen />
    </ScreenFrame>
  );
}
