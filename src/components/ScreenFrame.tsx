import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { navigationCopy as copy } from '@/content/navigation';
import { colors, minTouchTarget, spacing } from '@/design/tokens';

import { KeyboardSafeScrollView } from './KeyboardSafeScrollView';
import { Body } from './Typography';

export interface ScreenFrameProps {
  children: ReactNode;
  /** Required on any screen with text input: keeps actions above the keyboard. */
  keyboardSafe?: boolean;
  /** Widest the centred column may grow, in dp. */
  maxWidth?: number;
  /**
   * Where Back goes when there is no previous screen (for example after a
   * link). Today by default; signed-out pages pass '/sign-in'.
   */
  fallbackHref?: '/' | '/sign-in';
}

/** Return to the previous screen, or to the fallback when there is none. */
function goBack(fallbackHref: '/' | '/sign-in') {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackHref);
  }
}

/**
 * Frame for every screen pushed over the tabs (#174): a Back control that stays
 * in place, then the screen's own title and content in a centred, scrolling
 * column. Native swipe-back and Android back are untouched.
 */
export function ScreenFrame({
  children,
  keyboardSafe = false,
  maxWidth = 560,
  fallbackHref = '/',
}: ScreenFrameProps) {
  const column = { maxWidth, width: '100%', alignSelf: 'center' } as const;
  const content = (
    <View
      style={{
        ...column,
        flex: 1,
        gap: spacing.xl,
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.md,
        paddingBottom: spacing.xl,
      }}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ivory }}>
      {/* lg, not xl: the chevron's own inset lines its tip up with the text. */}
      <View style={{ ...column, paddingHorizontal: spacing.lg }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.back}
          onPress={() => goBack(fallbackHref)}
          style={{ alignSelf: 'flex-start', minHeight: minTouchTarget }}
        >
          {/* Visual on a plain View, not the style function (#146). */}
          {({ pressed }) => (
            <View
              style={{
                minHeight: minTouchTarget,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                paddingRight: spacing.lg,
                opacity: pressed ? 0.85 : 1,
              }}
            >
              <Svg
                width={24}
                height={24}
                viewBox="0 0 24 24"
                accessible={false}
                testID="back-chevron"
              >
                <Path
                  d="M15 5l-7 7 7 7"
                  stroke={colors.plum}
                  strokeWidth={2}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Body>{copy.back}</Body>
            </View>
          )}
        </Pressable>
      </View>
      {/* The scroll view must stay a direct child of the full-screen
          SafeAreaView: KeyboardAvoidingView measures its position from its
          parent, so a wrapper below the Back row would under-pad. */}
      {keyboardSafe ? (
        <KeyboardSafeScrollView contentContainerStyle={{ flexGrow: 1 }}>
          {content}
        </KeyboardSafeScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          {content}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

export default ScreenFrame;
