import { ScreenFrame } from '@/components/ScreenFrame';
import { NotificationSettings } from '@/features/notifications';

/**
 * Reminder settings route (issue #36). Reached from the home account area. The
 * NotificationSettings screen owns the contextual permission request, schedule
 * configuration, and the clear disable flow; reminder text is non-sensitive by
 * design (no health details on the lock screen).
 */
export default function NotificationsRoute() {
  return (
    <ScreenFrame>
      <NotificationSettings />
    </ScreenFrame>
  );
}
