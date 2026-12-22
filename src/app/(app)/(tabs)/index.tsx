import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { moderationCopy } from '@/content/moderation';
import { settingsCopy } from '@/content/settings';
import { colors, spacing } from '@/design/tokens';
import { useAuthStore } from '@/features/auth';
import { useProfileStore } from '@/features/profile';
import { GentleCheckIn } from '@/features/support';
import { TodayScreen, type TodayMoreRow } from '@/features/today';
import { useWeightStore } from '@/features/weight';
import { getSupabaseClient } from '@/lib/supabase';

/**
 * Authenticated home (issues #9, #20, #22, #52, #181). The Today screen is the
 * branded daily overview and is the whole page. "Talk to someone" sits in its
 * header (#49: support stays one tap from Home; do not move it into Settings).
 * Community and Progress are tabs, so they are not repeated here; Settings and
 * the staff link close the "More for you" group, staff last.
 */
export default function HomeScreen() {
  const userId = useAuthStore((state) => state.session?.user.id);
  // Cosmetic gate only: show the staff link to moderators. The moderation route
  // and every action behind it are enforced server-side regardless of this.
  const role = useAuthStore((state) => state.session?.user.app_metadata?.role);
  const isModerator = role === 'moderator' || role === 'admin';

  const loadProfile = useProfileStore((state) => state.load);
  const profileStatus = useProfileStore((state) => state.status);
  const loadWeights = useWeightStore((state) => state.load);
  const weightStatus = useWeightStore((state) => state.status);

  // Load the profile once so the Today overview can tailor meals to the region.
  useEffect(() => {
    if (userId && profileStatus === 'idle') {
      void loadProfile(getSupabaseClient());
    }
  }, [userId, profileStatus, loadProfile]);

  // Load her weight entries once for "The bigger picture" (#181, TOD-4).
  useEffect(() => {
    if (userId && weightStatus === 'idle') {
      // A failure is shown as the neutral trend text, never as an error.
      loadWeights(getSupabaseClient()).catch(() => undefined);
    }
  }, [userId, weightStatus, loadWeights]);

  // Each time the Today tab gains focus, Today re-reads the clock (TOD-6).
  const [focusKey, setFocusKey] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setFocusKey((key) => key + 1);
    }, []),
  );

  const moreRows = useMemo<TodayMoreRow[]>(
    () => [
      {
        label: settingsCopy.homeLink,
        onPress: () => router.navigate('/settings'),
      },
      ...(isModerator
        ? [
            {
              label: moderationCopy.title,
              onPress: () => router.navigate('/moderation'),
            },
          ]
        : []),
    ],
    [isModerator],
  );

  return (
    <SafeAreaView
      // The tab bar owns the bottom inset (#149).
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.ivory }}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View
          style={{
            flex: 1,
            padding: spacing.xl,
            maxWidth: 560,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <TodayScreen
            onRetryProfile={() => void loadProfile(getSupabaseClient())}
            // A gentle, non-diagnostic check-in, shown only when the
            // server-side engine (#48) flags a concerning pattern.
            checkIn={<GentleCheckIn />}
            focusKey={focusKey}
            moreRows={moreRows}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
