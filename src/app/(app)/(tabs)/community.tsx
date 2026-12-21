import { useEffect, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Body,
  Button,
  ButtonRow,
  Card,
  FieldError,
  KeyboardSafeScrollView,
} from '@/components';
import { communityCopy } from '@/content/community';
import { communityMediaCopy } from '@/content/communityMedia';
import { reportingCopy } from '@/content/reporting';
import { colors, spacing } from '@/design/tokens';
import { useAuthStore } from '@/features/auth';
import {
  CommunityFeedScreen,
  useCommunityStore,
  type CommunityPost,
} from '@/features/community';
import {
  invalidReasonMessage,
  listPostMedia,
  PostMediaPicker,
  PostMediaView,
  uploadPostMedia,
  type MediaAsset,
  type PostMedia,
} from '@/features/communityMedia';
import { PostSafetyActions } from '@/features/reporting';
import { getSupabaseClient } from '@/lib/supabase';

/**
 * Community route (issues #38, #39). Two separate spaces — postpartum recovery
 * and gentle weight care. Reading is free; posting and support are Pro
 * (enforced on the server). Posts and their images appear to others only after
 * a moderator approves them. This route composes the feed with community media
 * so the two features stay independent.
 */
export default function CommunityRoute() {
  const userId = useAuthStore((state) => state.session?.user.id);
  const posts = useCommunityStore((state) => state.posts);

  const [media, setMedia] = useState<MediaAsset | null>(null);
  const [uploading, setUploading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaByPost, setMediaByPost] = useState<Record<string, PostMedia[]>>(
    {},
  );
  // The post that saved without its image, so the image can be retried for
  // that same post instead of writing it again (#184, COM-4).
  const [unattachedPostId, setUnattachedPostId] = useState<string | null>(null);
  const [blockedNotice, setBlockedNotice] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await useCommunityStore.getState().load(getSupabaseClient());
    setRefreshing(false);
  };

  // Load media for the posts currently in the feed (RLS decides what's visible).
  const postKey = posts.map((post) => post.id).join(',');
  useEffect(() => {
    const ids = postKey ? postKey.split(',') : [];
    let active = true;
    const pending: Promise<{ ok: true; media: PostMedia[] } | { ok: false }> =
      ids.length === 0
        ? Promise.resolve({ ok: true, media: [] })
        : listPostMedia(getSupabaseClient(), ids);
    void pending.then((result) => {
      if (!active || !result.ok) return;
      const grouped: Record<string, PostMedia[]> = {};
      for (const item of result.media) {
        (grouped[item.post_id] ??= []).push(item);
      }
      setMediaByPost(grouped);
    });
    return () => {
      active = false;
    };
  }, [postKey]);

  // Attach the chosen image to a saved post. The post stays posted even if
  // the image fails; she can then retry for that post or leave it.
  const attachImage = async (postId: string) => {
    if (!media || !userId) return;
    setUploading(true);
    setMediaError(null);
    const result = await uploadPostMedia(
      getSupabaseClient(),
      userId,
      postId,
      media,
    );
    setUploading(false);
    if (result.ok) {
      setMedia(null);
      setUnattachedPostId(null);
      setMediaByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] ?? []), result.media],
      }));
    } else if (result.kind === 'invalid') {
      // Trying the same file again cannot help; she can leave it or pick again.
      setUnattachedPostId(postId);
      setMediaError(invalidReasonMessage(result.reason));
    } else {
      setUnattachedPostId(postId);
      setMediaError(communityMediaCopy.uploadErrorPosted);
    }
  };

  const onPostCreated = async (post: CommunityPost) => {
    await attachImage(post.id);
  };

  const leaveWithoutImage = () => {
    setUnattachedPostId(null);
    setMediaError(null);
    setMedia(null);
  };

  const attachment = unattachedPostId ? (
    <View style={{ gap: spacing.sm }}>
      <FieldError
        message={mediaError ?? communityMediaCopy.uploadErrorPosted}
      />
      <ButtonRow>
        <Button
          label={communityMediaCopy.retryImage}
          variant="secondary"
          loading={uploading}
          disabled={!media}
          onPress={() => void attachImage(unattachedPostId)}
        />
        <Button
          label={communityMediaCopy.leaveWithoutImage}
          variant="ghost"
          disabled={uploading}
          onPress={leaveWithoutImage}
        />
      </ButtonRow>
    </View>
  ) : (
    <PostMediaPicker
      value={media}
      onChange={(asset) => {
        setMedia(asset);
        setMediaError(null);
      }}
      disabled={uploading}
      uploading={uploading}
      errorMessage={mediaError}
    />
  );

  return (
    <SafeAreaView
      // The tab bar owns the bottom inset (#149).
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.ivory }}
    >
      <KeyboardSafeScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            accessibilityLabel={communityCopy.refreshing}
          />
        }
      >
        <View
          style={{
            flex: 1,
            gap: spacing.xl,
            padding: spacing.xl,
            maxWidth: 560,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <CommunityFeedScreen
            composerAttachment={attachment}
            feedNotice={
              blockedNotice ? (
                <Card
                  tone="plain"
                  accessibilityLiveRegion="polite"
                  style={{ gap: spacing.sm }}
                >
                  <Body>{reportingCopy.blockedDone}</Body>
                  <Button
                    label={communityCopy.dismiss}
                    variant="ghost"
                    onPress={() => setBlockedNotice(false)}
                  />
                </Card>
              ) : null
            }
            onPostCreated={onPostCreated}
            renderMedia={(post) => (
              <PostMediaView
                media={mediaByPost[post.id] ?? []}
                viewerId={userId}
              />
            )}
            renderActions={(post) => (
              <PostSafetyActions
                postId={post.id}
                authorId={post.author_id}
                currentUserId={userId}
                onBlocked={() => {
                  // The post disappears with its author, so the note shows
                  // above the feed where it can be read.
                  setBlockedNotice(true);
                  // Refresh the feed so the blocked member's posts drop out now.
                  void useCommunityStore.getState().load(getSupabaseClient());
                }}
              />
            )}
          />
        </View>
      </KeyboardSafeScrollView>
    </SafeAreaView>
  );
}
