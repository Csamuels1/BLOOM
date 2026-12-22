import { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Modal,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { Button, ConfirmPanel, FieldError, SectionTitle } from '@/components';
import { reportingCopy as copy } from '@/content/reporting';
import { colors, minTouchTarget, radii, spacing } from '@/design/tokens';
import { useReducedMotion } from '@/design/useReducedMotion';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

import { ReportSheet } from './ReportSheet';
import { useReportingStore } from './reportingStore';

export interface PostSafetyActionsProps {
  postId: string;
  /** The post author's user id. */
  authorId: string;
  /** The signed-in user's id; null/undefined while unknown (renders nothing). */
  currentUserId: string | null | undefined;
  /**
   * Called once a block succeeds so the host can drop the author's posts now
   * and show the "Blocked…" note above the feed (this post goes with them).
   */
  onBlocked?: (authorId: string) => void;
  /** Injectable for tests; defaults to the app's Supabase client at call time. */
  client?: AppSupabaseClient;
}

type Mode = 'menu' | 'reporting' | 'confirmBlock';

/** Three quiet dots; decorative, the button carries the label. */
function MoreIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
      {[5, 12, 19].map((cx) => (
        <Circle key={cx} cx={cx} cy={12} r={2} fill={colors.plum} />
      ))}
    </Svg>
  );
}

/**
 * Report / Block for a community post written by someone else (issues #40,
 * #184). One labelled "More options" button per post opens a sheet, so the
 * actions never outweigh the post. Hidden entirely on your own posts (and while
 * the viewer is unknown). Reports stay private; blocking is immediate and calm,
 * and the server then hides both members' posts, reactions and media from each
 * other in both directions.
 */
export function PostSafetyActions({
  postId,
  authorId,
  currentUserId,
  onBlocked,
  client,
}: PostSafetyActionsProps) {
  const block = useReportingStore((state) => state.block);
  const reduceMotion = useReducedMotion();
  const trigger = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('menu');
  const [busy, setBusy] = useState(false);
  const [blockError, setBlockError] = useState(false);

  if (!currentUserId || currentUserId === authorId) {
    return null;
  }

  function close() {
    setOpen(false);
    setMode('menu');
    setBlockError(false);
    // Put screen-reader focus back on the button that opened the sheet.
    setTimeout(() => {
      if (trigger.current) {
        AccessibilityInfo.sendAccessibilityEvent(trigger.current, 'focus');
      }
    }, 0);
  }

  async function handleBlock() {
    setBusy(true);
    setBlockError(false);
    const ok = await block(client ?? getSupabaseClient(), authorId);
    setBusy(false);
    if (ok) {
      setOpen(false);
      setMode('menu');
      onBlocked?.(authorId);
    } else {
      setBlockError(true);
    }
  }

  let content;
  if (mode === 'reporting') {
    content = <ReportSheet postId={postId} client={client} onClose={close} />;
  } else if (mode === 'confirmBlock') {
    content = (
      <View style={{ gap: spacing.sm }}>
        <ConfirmPanel
          title={copy.blockConfirmTitle}
          body={copy.blockConfirmBody}
          confirmLabel={copy.blockConfirm}
          cancelLabel={copy.blockCancel}
          busy={busy}
          onConfirm={() => void handleBlock()}
          onCancel={() => {
            setBlockError(false);
            setMode('menu');
          }}
        />
        {blockError ? <FieldError message={copy.blockErrorBody} /> : null}
      </View>
    );
  } else {
    content = (
      <View style={{ gap: spacing.sm }}>
        <SectionTitle accessibilityRole="header">
          {copy.optionsTitle}
        </SectionTitle>
        <Button
          label={copy.reportActionLabel}
          variant="secondary"
          onPress={() => setMode('reporting')}
        />
        <Button
          label={copy.blockActionLabel}
          variant="secondary"
          onPress={() => setMode('confirmBlock')}
        />
      </View>
    );
  }

  return (
    <View style={{ alignItems: 'flex-end' }}>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={copy.moreOptionsLabel}
        hitSlop={8}
        onPress={() => setOpen(true)}
        style={{
          minWidth: minTouchTarget,
          minHeight: minTouchTarget,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MoreIcon />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType={reduceMotion ? 'none' : 'slide'}
        onRequestClose={close}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          {/* A soft plum veil over the feed; tapping it closes the sheet. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={close}
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: colors.plum,
              opacity: 0.4,
            }}
          />
          <SafeAreaView
            edges={['bottom']}
            accessibilityViewIsModal
            style={{
              backgroundColor: colors.ivory,
              borderTopLeftRadius: radii.card,
              borderTopRightRadius: radii.card,
              maxHeight: '90%',
            }}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                gap: spacing.lg,
                padding: spacing.xl,
                maxWidth: 560,
                width: '100%',
                alignSelf: 'center',
              }}
            >
              {content}
              <Button
                label={copy.closeOptions}
                variant="ghost"
                onPress={close}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

export default PostSafetyActions;
