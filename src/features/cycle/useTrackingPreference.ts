import { useEffect, useState } from 'react';

import { useAuthStore } from '@/features/auth';
import { useProfileStore } from '@/features/profile';
import { saveTrackCycle } from '@/features/settings';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

/**
 * The cycle-tracking preference, kept honest (Phase 12 gate, #54; #183 CYC-3).
 *
 * - Until the profile is known, `tracking` is `null` so the screen can show a
 *   loading state instead of guessing. If the profile has not been asked for
 *   yet (Cycle opened without Today, e.g. from a link), it is loaded here.
 * - Once known, it follows the profile, including when the profile arrives
 *   later. With no profile, or no saved choice, it is off.
 * - A change shows the new value straight away. On success it adopts the value
 *   the SERVER stored and updates the profile store; on failure (including a
 *   thrown request or no session) it reverts and raises `saveError`, so nothing
 *   ever fails silently. `retry` re-attempts the last change.
 */
export function useTrackingPreference(client?: AppSupabaseClient) {
  const profile = useProfileStore((state) => state.profile);
  const profileStatus = useProfileStore((state) => state.status);
  const loadProfile = useProfileStore((state) => state.load);
  const setProfile = useProfileStore((state) => state.setProfile);
  const userId = useAuthStore((state) => state.session?.user.id);

  /** The value shown while a change is being saved, or null. */
  const [pending, setPending] = useState<boolean | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<boolean | null>(null);

  useEffect(() => {
    if (profileStatus === 'idle' && userId) {
      void loadProfile(client ?? getSupabaseClient());
    }
    // Only when the profile has not been asked for yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileStatus, userId]);

  const known =
    profile !== null ||
    profileStatus === 'loaded' ||
    profileStatus === 'error' ||
    (profileStatus === 'idle' && !userId);
  const stored: boolean | null = known ? (profile?.track_cycle ?? false) : null;
  const tracking = pending ?? stored;

  const change = async (next: boolean): Promise<boolean> => {
    setPending(next);
    setSaveError(false);
    setLastAttempt(next);

    if (!userId) {
      setPending(null);
      setSaveError(true);
      return false;
    }
    const result = await saveTrackCycle(
      client ?? getSupabaseClient(),
      userId,
      next,
    );
    if (!result.ok) {
      setPending(null);
      setSaveError(true);
      return false;
    }
    setProfile(result.value);
    setPending(null);
    return true;
  };

  const retry = async (): Promise<boolean> =>
    lastAttempt === null ? false : change(lastAttempt);

  return { tracking, saveError, change, retry };
}
