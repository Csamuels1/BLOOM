import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  useWindowDimensions,
  View,
  type DimensionValue,
} from 'react-native';

import {
  Body,
  Button,
  ButtonRow,
  Caption,
  ConfirmPanel,
  EmptyState,
  ErrorState,
  Illustration,
  LoadingRegion,
  PageTitle,
  SavedConfirmation,
  Skeleton,
} from '@/components';
import { photosCopy as copy } from '@/content/photos';
import { colors, radii, spacing } from '@/design/tokens';
import { useAuthStore } from '@/features/auth';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

import type { PhotoAsset } from './photoService';
import { usePhotoStore, type PhotoItem } from './photoStore';

export interface ProgressPhotosScreenProps {
  /** Overridable for tests; defaults to the shared public Supabase client. */
  client?: AppSupabaseClient;
  /** Overridable for tests; defaults to the signed-in user's id. */
  userId?: string;
}

/** What came back from the photo library. */
export type PickOutcome =
  | { kind: 'picked'; asset: PhotoAsset }
  | { kind: 'cancelled' }
  | { kind: 'denied' };

/** Above this text scale the tiles stack in one column. */
const ONE_COLUMN_FONT_SCALE = 1.3;

/** Launch the photo library and map the picked asset to our minimal shape. */
async function pickPhoto(): Promise<PickOutcome> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  // A refusal is not a cancel: she is told, and offered the settings (PHO-1).
  if (!permission.granted) return { kind: 'denied' };
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });
  if (result.canceled) return { kind: 'cancelled' };
  const asset = result.assets[0];
  if (!asset) return { kind: 'cancelled' };
  return {
    kind: 'picked',
    asset: {
      uri: asset.uri,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
    },
  };
}

/**
 * Private photos (issues #27, #183). A calm, personal space where the user may —
 * but never must — keep photos for themselves. Every object is read, written,
 * and removed under the caller's own `"{userId}/"` prefix, and displayed only
 * via short-lived signed URLs (Storage RLS). There is deliberately no
 * before/after, no dates and no side-by-side view: these are keepsakes.
 *
 * Photos start covered and open one at a time, so nothing private appears
 * just because the page opened (owner decision, PHO-3). With nothing saved,
 * there is one warm invitation. Every action gives the same neutral feedback,
 * and removal asks first.
 */
export function ProgressPhotosScreen({
  client,
  userId,
}: ProgressPhotosScreenProps) {
  const sessionUserId = useAuthStore((state) => state.session?.user.id);
  const resolvedUserId = userId ?? sessionUserId;
  const { fontScale } = useWindowDimensions();

  const items = usePhotoStore((state) => state.items);
  const status = usePhotoStore((state) => state.status);
  const pending = usePhotoStore((state) => state.pending);
  const error = usePhotoStore((state) => state.error);
  const load = usePhotoStore((state) => state.load);
  const add = usePhotoStore((state) => state.add);
  const replace = usePhotoStore((state) => state.replace);
  const remove = usePhotoStore((state) => state.remove);
  const clearError = usePhotoStore((state) => state.clearError);

  const [openName, setOpenName] = useState<string | null>(null);
  const [confirmingName, setConfirmingName] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [done, setDone] = useState<{ label: string; count: number }>({
    label: copy.savedConfirmation,
    count: 0,
  });
  const [gridWidth, setGridWidth] = useState(0);

  const getClient = useCallback(
    (): AppSupabaseClient => client ?? getSupabaseClient(),
    [client],
  );

  useEffect(() => {
    if (resolvedUserId && status === 'idle') {
      void load(getClient(), resolvedUserId);
    }
  }, [resolvedUserId, status, load, getClient]);

  function confirmDone(label: string) {
    setDone((previous) => ({ label, count: previous.count + 1 }));
  }

  /** Pick a photo, or explain a refusal. Returns the asset, or null. */
  async function choose(): Promise<PhotoAsset | null> {
    const outcome = await pickPhoto();
    setDenied(outcome.kind === 'denied');
    return outcome.kind === 'picked' ? outcome.asset : null;
  }

  const onAdd = async () => {
    if (!resolvedUserId) return;
    const asset = await choose();
    if (!asset) return;
    if (await add(getClient(), resolvedUserId, asset)) {
      confirmDone(copy.savedConfirmation);
    }
  };

  const onReplace = async (oldName: string) => {
    if (!resolvedUserId) return;
    const asset = await choose();
    if (!asset) return;
    if (await replace(getClient(), resolvedUserId, oldName, asset)) {
      // The new photo takes the old one's place, covered again.
      setOpenName(null);
      confirmDone(copy.savedConfirmation);
    }
  };

  const onRemove = async (name: string) => {
    if (!resolvedUserId) return;
    if (await remove(getClient(), resolvedUserId, name)) {
      setConfirmingName(null);
      setOpenName(null);
      confirmDone(copy.removedConfirmation);
    } else {
      setConfirmingName(null);
    }
  };

  const isLoading = status === 'idle' || status === 'loading';
  const isError = status === 'error';
  const isEmpty = status === 'loaded' && items.length === 0;
  const hasItems = !isLoading && items.length > 0;

  const pendingLabel =
    pending === 'adding'
      ? copy.adding
      : pending === 'replacing'
        ? copy.replacing
        : pending === 'removing'
          ? copy.deleting
          : null;

  const columns = fontScale > ONE_COLUMN_FONT_SCALE ? 1 : 2;
  const tileSize =
    gridWidth > 0 ? (gridWidth - spacing.md * (columns - 1)) / columns : 0;

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <PageTitle>{copy.title}</PageTitle>
        <Body>{copy.intro}</Body>
        <Caption color="plum">{copy.privacyNote}</Caption>
      </View>

      {/* With photos saved, adding stays available, and optional. When empty,
          the invitation below carries the only add button (PHO-2). */}
      {hasItems ? (
        <Button
          label={copy.addLabel}
          onPress={onAdd}
          accessibilityHint={copy.addHint}
          loading={pending === 'adding'}
          disabled={pending !== null || !resolvedUserId}
        />
      ) : null}

      {pendingLabel ? (
        <Caption accessibilityLiveRegion="polite" role="status" color="plum">
          {pendingLabel}
        </Caption>
      ) : null}

      <SavedConfirmation
        trigger={done.count}
        label={done.label}
        testID="photos-done-confirmation"
      />

      {denied ? (
        <View
          accessibilityLiveRegion="polite"
          testID="photos-permission-denied"
          style={{
            backgroundColor: colors.ivory,
            borderRadius: radii.card,
            borderWidth: 1,
            borderColor: colors.blush,
            padding: spacing.lg,
            gap: spacing.sm,
          }}
        >
          <Body>{copy.permissionDeniedBody}</Body>
          <Button
            label={copy.openSettings}
            variant="secondary"
            onPress={() => void Linking.openSettings()}
          />
        </View>
      ) : null}

      {/* A gentle, dismissible error for a failed action — never alarming. */}
      {error ? (
        <ErrorState
          message={error}
          retryLabel={copy.dismiss}
          onRetry={clearError}
        />
      ) : null}

      {isError ? (
        <ErrorState
          message={copy.loadError}
          retryLabel={copy.retry}
          onRetry={() =>
            resolvedUserId ? void load(getClient(), resolvedUserId) : undefined
          }
        />
      ) : null}

      {isEmpty ? (
        <EmptyState
          title={copy.emptyTitle}
          body={copy.emptyBody}
          illustration="blossom"
          actionLabel={copy.addLabel}
          onAction={() => void onAdd()}
        />
      ) : null}

      {isLoading ? (
        <LoadingRegion label={copy.loadingLabel}>
          <Skeleton width="100%" height={240} radius={radii.card} />
        </LoadingRegion>
      ) : null}

      {hasItems ? (
        <View
          accessibilityLabel={copy.listLabel}
          onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}
        >
          {items.map((item) =>
            openName === item.name ? (
              <OpenPhoto
                key={item.name}
                item={item}
                confirming={confirmingName === item.name}
                busy={pending !== null}
                removing={pending === 'removing'}
                onCover={() => {
                  setOpenName(null);
                  setConfirmingName(null);
                }}
                onReplace={() => void onReplace(item.name)}
                onAskRemove={() => setConfirmingName(item.name)}
                onCancelRemove={() => setConfirmingName(null)}
                onRemove={() => void onRemove(item.name)}
              />
            ) : (
              <CoveredTile
                key={item.name}
                size={tileSize}
                columns={columns}
                onPress={() => {
                  // One at a time: opening this one covers any other.
                  setOpenName(item.name);
                  setConfirmingName(null);
                }}
              />
            ),
          )}
        </View>
      ) : null}
    </View>
  );
}

/** A covered photo. Before the grid is measured it takes a share by percent. */
function CoveredTile({
  size,
  columns,
  onPress,
}: {
  size: number;
  columns: number;
  onPress: () => void;
}) {
  const width: DimensionValue =
    size > 0 ? size : columns === 1 ? '100%' : '47%';
  const iconSize = size > 0 ? Math.min(64, size / 2) : 56;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copy.coveredA11yLabel}
      onPress={onPress}
      style={{ width, aspectRatio: 1 }}
      testID="photos-covered-tile"
    >
      {({ pressed }) => (
        <View
          style={{
            flex: 1,
            borderRadius: radii.card,
            backgroundColor: colors.mutedSage,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            padding: spacing.sm,
            opacity: pressed ? 0.85 : 1,
          }}
        >
          <Illustration name="leaves" size={iconSize} />
          <Caption color="plum" style={{ textAlign: 'center' }}>
            {copy.coveredLabel}
          </Caption>
        </View>
      )}
    </Pressable>
  );
}

interface OpenPhotoProps {
  item: PhotoItem;
  confirming: boolean;
  busy: boolean;
  removing: boolean;
  onCover: () => void;
  onReplace: () => void;
  onAskRemove: () => void;
  onCancelRemove: () => void;
  onRemove: () => void;
}

/** One opened photo, full width, shown whole (`contain`), never cropped. */
function OpenPhoto({
  item,
  confirming,
  busy,
  removing,
  onCover,
  onReplace,
  onAskRemove,
  onCancelRemove,
  onRemove,
}: OpenPhotoProps) {
  return (
    <View
      style={{
        width: '100%',
        backgroundColor: colors.ivory,
        borderRadius: radii.card,
        borderWidth: 1,
        borderColor: colors.mutedSage,
        padding: spacing.md,
        gap: spacing.sm,
      }}
    >
      {item.url ? (
        <Image
          accessibilityRole="image"
          accessibilityLabel={copy.photoAlt}
          source={{ uri: item.url }}
          resizeMode="contain"
          style={{
            width: '100%',
            aspectRatio: 1,
            borderRadius: radii.button,
            backgroundColor: colors.ivory,
          }}
        />
      ) : (
        <View
          accessibilityLabel={copy.loadError}
          style={{
            width: '100%',
            aspectRatio: 1,
            borderRadius: radii.button,
            backgroundColor: colors.mutedSage,
          }}
        />
      )}

      {confirming ? (
        <ConfirmPanel
          title={copy.deleteConfirmTitle}
          body={copy.deleteConfirmBody}
          confirmLabel={copy.deleteConfirm}
          cancelLabel={copy.deleteCancel}
          onConfirm={onRemove}
          onCancel={onCancelRemove}
          busy={removing}
        />
      ) : (
        <ButtonRow minButtonWidth={110}>
          <Button label={copy.coverAgain} variant="ghost" onPress={onCover} />
          <Button
            label={copy.replaceLabel}
            variant="secondary"
            accessibilityHint={copy.replaceHint}
            disabled={busy}
            onPress={onReplace}
          />
          <Button
            label={copy.deleteLabel}
            variant="ghost"
            accessibilityHint={copy.deleteHint}
            disabled={busy}
            onPress={onAskRemove}
          />
        </ButtonRow>
      )}
    </View>
  );
}

export default ProgressPhotosScreen;
