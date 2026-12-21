import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FieldError,
  LoadingRegion,
  PageTitle,
  SectionTitle,
  Skeleton,
} from '@/components';
import { communityCopy as copy } from '@/content/community';
import { subscriptionCopy } from '@/content/subscription';
import { spacing } from '@/design/tokens';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

import { type CommunityPost } from './communityService';
import { useCommunityStore } from './communityStore';
import { PostCard } from './PostCard';
import { PostComposer } from './PostComposer';
import { SpaceChooser } from './SpaceChooser';

export interface CommunityFeedScreenProps {
  /** Injectable for tests; defaults to the app's Supabase client at call time. */
  client?: AppSupabaseClient;
  /** Slot passed to every PostCard (e.g. community media). */
  renderMedia?: (post: CommunityPost) => ReactNode;
  /** Slot passed to every PostCard (e.g. report / block actions). */
  renderActions?: (post: CommunityPost) => ReactNode;
  /** Optional attachment UI rendered inside the composer (e.g. an image picker). */
  composerAttachment?: ReactNode;
  /** Called after a post is created (e.g. to upload its attached image). */
  onPostCreated?: (post: CommunityPost) => Promise<void> | void;
  /** A short note shown above the posts (e.g. "Blocked…"). */
  feedNotice?: ReactNode;
}

/** A gentle, pressure-free note that posting and support are part of Pro. */
function ProNote() {
  return (
    <Card>
      <View style={{ gap: spacing.sm }}>
        <SectionTitle>{copy.proNoteTitle}</SectionTitle>
        <Body>{copy.proNoteBody}</Body>
        <Button
          label={subscriptionCopy.proCta}
          variant="ghost"
          onPress={() => router.navigate('/paywall')}
        />
      </View>
    </Card>
  );
}

function FeedSkeleton() {
  return (
    <LoadingRegion label={copy.loadingLabel}>
      {[0, 1].map((key) => (
        <Card key={key}>
          <View style={{ gap: spacing.sm }}>
            <Skeleton width="40%" height={12} />
            <Skeleton height={14} />
            <Skeleton width="80%" height={14} />
          </View>
        </Card>
      ))}
    </LoadingRegion>
  );
}

/**
 * Community spaces (issues #38, #184). The viewer chooses a space (recovery or
 * gentle weight care); each space has its own feed, loaded a page at a time.
 * Reading is free; posting and quiet support are Pro (shown only when
 * `is_pro()` says so — the server enforces it regardless). There are no counts
 * anywhere on this screen.
 */
export function CommunityFeedScreen({
  client,
  renderMedia,
  renderActions,
  composerAttachment,
  onPostCreated,
  feedNotice,
}: CommunityFeedScreenProps) {
  const ready = useCommunityStore((state) => state.ready);
  const space = useCommunityStore((state) => state.space);
  const posts = useCommunityStore((state) => state.posts);
  const status = useCommunityStore((state) => state.status);
  const hasMore = useCommunityStore((state) => state.hasMore);
  const loadingMore = useCommunityStore((state) => state.loadingMore);
  const moreError = useCommunityStore((state) => state.moreError);
  const viewerId = useCommunityStore((state) => state.viewerId);
  const isPro = useCommunityStore((state) => state.isPro);
  const mySupport = useCommunityStore((state) => state.mySupport);
  const receivedSupport = useCommunityStore((state) => state.receivedSupport);
  const actionError = useCommunityStore((state) => state.actionError);
  const init = useCommunityStore((state) => state.init);
  const chooseSpace = useCommunityStore((state) => state.chooseSpace);
  const load = useCommunityStore((state) => state.load);
  const loadMore = useCommunityStore((state) => state.loadMore);
  const post = useCommunityStore((state) => state.post);
  const remove = useCommunityStore((state) => state.remove);
  const toggleSupport = useCommunityStore((state) => state.toggleSupport);
  const clearActionError = useCommunityStore((state) => state.clearActionError);
  const [composerOpen, setComposerOpen] = useState(false);

  const resolveClient = (): AppSupabaseClient => client ?? getSupabaseClient();

  useEffect(() => {
    void init(resolveClient());
    // Initialise once on mount; retries are explicit via the error state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLoading = status === 'loading' && posts.length === 0;
  const isLoadError = status === 'error' && posts.length === 0;

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <PageTitle>{copy.title}</PageTitle>
        <Body>{copy.intro}</Body>
      </View>

      <SpaceChooser
        selected={space}
        onSelect={(next) => {
          if (next !== space) void chooseSpace(resolveClient(), next);
        }}
      />

      {!ready ? <FeedSkeleton /> : null}

      {ready && !space ? <Body>{copy.chooserPrompt}</Body> : null}

      {ready && space ? (
        <>
          {isPro ? (
            <View style={{ gap: spacing.sm }}>
              {!composerOpen ? (
                <Button
                  label={copy.composerTitle}
                  variant="secondary"
                  accessibilityHint={copy.composerOpenHint}
                  onPress={() => setComposerOpen(true)}
                />
              ) : null}
              {/* Hidden, not removed, so closing never loses her words. */}
              <View style={composerOpen ? undefined : { display: 'none' }}>
                <PostComposer
                  attachment={composerAttachment}
                  onSubmit={async (body) => {
                    const created = await post(resolveClient(), body);
                    if (!created) return false;
                    await onPostCreated?.(created);
                    return true;
                  }}
                />
                <Button
                  label={copy.composerClose}
                  variant="ghost"
                  onPress={() => setComposerOpen(false)}
                />
              </View>
            </View>
          ) : null}

          {actionError ? (
            <ErrorState
              title={copy.actionErrorTitle}
              message={copy.actionErrorBody}
              retryLabel={copy.dismiss}
              onRetry={clearActionError}
            />
          ) : null}

          <View style={{ gap: spacing.md }}>
            <SectionTitle>{copy.feedTitle}</SectionTitle>

            {feedNotice}

            {isLoading ? <FeedSkeleton /> : null}

            {isLoadError ? (
              <ErrorState
                title={copy.loadErrorTitle}
                message={copy.loadErrorBody}
                retryLabel={copy.retry}
                onRetry={() => void load(resolveClient())}
              />
            ) : null}

            {status === 'loaded' && posts.length === 0 ? (
              <EmptyState
                title={copy.emptyTitle}
                body={copy.emptyBody}
                illustration="leaves"
              />
            ) : null}

            {posts.map((item) => (
              <PostCard
                key={item.id}
                post={item}
                viewerId={viewerId}
                canSupport={isPro}
                supported={mySupport[item.id] === true}
                receivedSupport={receivedSupport[item.id] === true}
                onToggleSupport={(target) =>
                  void toggleSupport(resolveClient(), target.id)
                }
                onDelete={(target) => remove(resolveClient(), target.id)}
                renderMedia={renderMedia}
                renderActions={renderActions}
              />
            ))}

            {/* A page at a time, never an endless scroll (COM-5). */}
            {hasMore && posts.length > 0 ? (
              <Button
                label={copy.showMore}
                variant="secondary"
                loading={loadingMore}
                onPress={() => void loadMore(resolveClient())}
              />
            ) : null}
            {moreError ? <FieldError message={copy.showMoreError} /> : null}
          </View>

          {/* After the posts, so reading always comes first (COM-6). */}
          {!isPro ? <ProNote /> : null}
        </>
      ) : null}
    </View>
  );
}

export default CommunityFeedScreen;
