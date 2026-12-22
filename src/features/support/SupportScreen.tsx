import { useEffect, useState } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  Card,
  ErrorState,
  FieldError,
  LoadingRegion,
  PageTitle,
  SafetyNotice,
  SectionTitle,
  Skeleton,
} from '@/components';
import { supportCopy as copy } from '@/content/support';
import { spacing } from '@/design/tokens';
import { useProfileStore } from '@/features/profile';
import { getSupabaseClient } from '@/lib/supabase';

import { httpsLink, openContactLink, telLink } from './contactLinks';
import { readCachedResources, writeCachedResources } from './resourcesCache';
import {
  fetchResources,
  resourceRegionForCountry,
  type SupportResource,
} from './resourcesService';

const CATEGORY_LABEL: Record<string, string> = {
  crisis: copy.categoryCrisis,
  mental_health: copy.categoryMentalHealth,
  dietitian: copy.categoryDietitian,
  postpartum: copy.categoryPostpartum,
  general: copy.categoryGeneral,
};

function formatDay(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

function ResourceCard({ resource }: { resource: SupportResource }) {
  const [openError, setOpenError] = useState<'call' | 'website' | null>(null);
  const reviewed = formatDay(resource.reviewedAt);
  const tel = telLink(resource.contactPhone);
  const web = httpsLink(resource.contactUrl);

  const open = async (link: string, kind: 'call' | 'website') => {
    setOpenError(null);
    const opened = await openContactLink(link);
    // Opening the phone app is all we can know; never say a call happened.
    if (!opened) setOpenError(kind);
  };

  return (
    <Card tone="plain" style={{ gap: spacing.sm }}>
      <View style={{ gap: spacing.xs }}>
        <SectionTitle>{resource.name}</SectionTitle>
        {resource.description ? <Body>{resource.description}</Body> : null}
        <Caption>
          {CATEGORY_LABEL[resource.category] ?? resource.category}
          {reviewed ? ` · ${copy.reviewedPrefix} ${reviewed}` : ''}
        </Caption>
      </View>

      {/* The details stay visible and selectable, so they work even if a
          button cannot open anything on this phone. */}
      {resource.contactPhone ? (
        <Body selectable>
          {copy.phoneLabel}: {resource.contactPhone}
        </Body>
      ) : null}
      {resource.contactUrl ? (
        <Body selectable>
          {copy.websiteLabel}: {resource.contactUrl}
        </Body>
      ) : null}

      {tel ? (
        <Button
          label={`${copy.callAction} ${resource.name}`}
          accessibilityHint={copy.callButtonHint}
          onPress={() => void open(tel, 'call')}
        />
      ) : null}
      {web ? (
        <Button
          label={copy.websiteButton}
          accessibilityLabel={`${copy.websiteButton}: ${resource.name}`}
          accessibilityHint={copy.websiteButtonHint}
          variant="secondary"
          onPress={() => void open(web, 'website')}
        />
      ) : null}
      {openError ? (
        <FieldError
          message={
            openError === 'call' ? copy.callOpenError : copy.websiteOpenError
          }
        />
      ) : null}
    </Card>
  );
}

function ResourceSkeleton() {
  return (
    <LoadingRegion label={copy.loadingLabel} testID="support-loading">
      {[0, 1].map((key) => (
        <Card key={key} tone="plain" style={{ gap: spacing.sm }}>
          <Skeleton width="55%" height={18} />
          <Skeleton height={14} />
          <Skeleton height={48} />
        </Card>
      ))}
    </LoadingRegion>
  );
}

function ResourceGroup({
  title,
  resources,
}: {
  title: string;
  resources: SupportResource[];
}) {
  if (resources.length === 0) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <SectionTitle accessibilityRole="header">{title}</SectionTitle>
      {resources.map((r) => (
        <ResourceCard key={r.id} resource={r} />
      ))}
    </View>
  );
}

export interface SupportScreenProps {
  /** Test seam: inject resources instead of fetching. */
  initialResources?: SupportResource[] | null;
}

type LoadState = 'loading' | 'loaded' | 'error';

export function SupportScreen({ initialResources }: SupportScreenProps = {}) {
  const countryCode = useProfileStore((s) => s.profile?.country_code);
  const [resources, setResources] = useState<SupportResource[] | null>(
    initialResources ?? null,
  );
  const [state, setState] = useState<LoadState>(
    initialResources !== undefined ? 'loaded' : 'loading',
  );
  // When the list on screen came from this phone, the day it was saved.
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (initialResources !== undefined) return;
    let active = true;
    let fresh = false;
    const region = resourceRegionForCountry(countryCode);

    // Show the saved list straight away, so numbers appear with no signal.
    void readCachedResources(region).then((cached) => {
      if (!active || fresh || !cached) return;
      setResources(cached.resources);
      setSavedAt(cached.savedAt);
    });

    void fetchResources(getSupabaseClient(), region).then((result) => {
      if (!active) return;
      if (result === null) {
        setState('error');
        return;
      }
      fresh = true;
      setResources(result);
      setSavedAt(null);
      setState('loaded');
      void writeCachedResources(region, result);
    });
    return () => {
      active = false;
    };
  }, [countryCode, initialResources, attempt]);

  const retry = () => {
    setState('loading');
    setAttempt((n) => n + 1);
  };

  const list = resources ?? [];
  const crisis = list.filter((r) => r.category === 'crisis');
  const other = list.filter((r) => r.category !== 'crisis');
  const showingSaved = savedAt !== null && list.length > 0;
  const savedDay = formatDay(savedAt);

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <PageTitle accessibilityRole="header">{copy.title}</PageTitle>
        <Body>{copy.intro}</Body>
      </View>

      <SafetyNotice title={copy.emergencyTitle} message={copy.emergencyBody} />

      {showingSaved && state === 'error' ? (
        <Card tone="plain" style={{ gap: spacing.sm }}>
          <SectionTitle>{copy.savedListTitle}</SectionTitle>
          <Body>{copy.savedListBody}</Body>
          {savedDay ? (
            <Caption>{`${copy.savedListPrefix} ${savedDay}`}</Caption>
          ) : null}
          <Button label={copy.retry} variant="secondary" onPress={retry} />
        </Card>
      ) : null}

      <ResourceGroup title={copy.crisisSectionTitle} resources={crisis} />

      {state === 'loading' && list.length === 0 ? <ResourceSkeleton /> : null}

      {state === 'error' && list.length === 0 ? (
        <ErrorState
          title={copy.loadErrorTitle}
          message={copy.loadErrorBody}
          retryLabel={copy.retry}
          onRetry={retry}
        />
      ) : null}

      <ResourceGroup title={copy.otherSectionTitle} resources={other} />

      {list.length > 0 ? <Caption>{copy.reverifyNote}</Caption> : null}

      {state === 'loaded' && list.length === 0 ? (
        <Card tone="plain" style={{ gap: spacing.xs }}>
          <SectionTitle>{copy.emptyTitle}</SectionTitle>
          <Body>{copy.emptyBody}</Body>
        </Card>
      ) : null}

      {/* Always-available fallback: support stays reachable with no
          resources, no signal, and nothing saved. */}
      <Card style={{ gap: spacing.xs }}>
        <SectionTitle>{copy.fallbackTitle}</SectionTitle>
        <Body>{copy.fallbackBody}</Body>
      </Card>
    </View>
  );
}

export default SupportScreen;
