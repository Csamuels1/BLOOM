import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  Card,
  ErrorState,
  FieldError,
  ListRow,
  LoadingRegion,
  PageTitle,
  SafetyNotice,
  SectionTitle,
  Skeleton,
  Switch,
} from '@/components';
import { settingsCopy as copy } from '@/content/settings';
import { spacing } from '@/design/tokens';
import { useAuthStore } from '@/features/auth';
import {
  describeSchedule,
  useNotificationStore,
} from '@/features/notifications';
import { hasCompletedOnboarding, useProfileStore } from '@/features/profile';
import { useSubscriptionStore, useTier } from '@/features/subscription';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

import { exportFileName, formatExportForReading } from './exportFormat';
import {
  fetchSettingsProfile,
  requestDeletion,
  requestExport,
  requestSignOut,
  saveTrackCycle,
} from './settingsService';
import { describeSetupChoices } from './setupChoices';
import { shareExport } from './shareExport';

export interface SettingsScreenProps {
  /** Injectable for tests; defaults to the app's Supabase client at call time. */
  client?: AppSupabaseClient;
}

type ClientResolver = () => AppSupabaseClient;
type LoadState = 'loading' | 'loaded' | 'error';

const go = (href: Href) => () => router.navigate(href);

/**
 * Settings hub (issues #52, #184): grouped rows for her space, reminders,
 * privacy, her data, and help, with Sign out last.
 *
 * Resilience rules applied throughout:
 * - every section that reads data has explicit loading / empty / error states;
 * - every action shows working, success, and a visible, retryable failure —
 *   nothing fails silently and no async call can throw unhandled;
 * - preferences display the value the SERVER returned after a save, not the
 *   value the client asked for.
 */
/** Contact the BLOOM team by email (#195). Shows the address either way. */
function ContactTeamRow() {
  const [failed, setFailed] = useState(false);
  const open = () => {
    setFailed(false);
    Linking.openURL(`mailto:${copy.contactEmail}?subject=BLOOM`).catch(() =>
      setFailed(true),
    );
  };
  return (
    <>
      <ListRow
        label={copy.contactLink}
        caption={copy.contactEmail}
        role="button"
        accessibilityHint={copy.contactHint}
        onPress={open}
        divider
      />
      {failed ? <FieldError message={copy.contactError} /> : null}
    </>
  );
}

export function SettingsScreen({ client }: SettingsScreenProps) {
  const resolveClient: ClientResolver = () => client ?? getSupabaseClient();
  const profileLoad = useServerProfile(resolveClient);

  return (
    <View style={{ gap: spacing.xxl }}>
      <View style={{ gap: spacing.xs }}>
        <PageTitle accessibilityRole="header">{copy.title}</PageTitle>
        <Body>{copy.intro}</Body>
      </View>

      <AccountSection resolveClient={resolveClient} />

      <Section title={copy.spaceTitle}>
        <SetupChoices {...profileLoad} />
        <CyclePreference resolveClient={resolveClient} {...profileLoad} />
      </Section>

      <RemindersSection />

      <Section title={copy.privacyTitle}>
        <Body>{copy.privacyBody}</Body>
        <RowGroup>
          <ListRow label={copy.blockedLink} onPress={go('/blocked')} divider />
          <ListRow label={copy.reportsLink} onPress={go('/my-reports')} />
        </RowGroup>
      </Section>

      <Section title={copy.dataTitle}>
        <Body>{copy.dataBody}</Body>
        <ExportControl resolveClient={resolveClient} />
        <DeleteControl resolveClient={resolveClient} />
      </Section>

      <Section title={copy.helpTitle}>
        <Body>{copy.helpBody}</Body>
        <RowGroup>
          <ListRow label={copy.supportLink} onPress={go('/support')} divider />
          <ContactTeamRow />
          <ListRow
            label={copy.privacyPolicyLink}
            onPress={go('/privacy-policy')}
            divider
          />
          <ListRow label={copy.termsLink} onPress={go('/terms')} divider />
          <ListRow
            label={copy.photoCreditsLink}
            onPress={go('/photo-credits')}
          />
        </RowGroup>
      </Section>

      <SignOut resolveClient={resolveClient} />
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <SectionTitle accessibilityRole="header">{title}</SectionTitle>
      {children}
    </View>
  );
}

/** Rows grouped in one outlined card, divided by thin lines. */
function RowGroup({ children }: { children: ReactNode }) {
  return (
    <Card tone="plain" style={{ paddingVertical: spacing.xs, gap: 0 }}>
      {children}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// The server's copy of her profile, read fresh on open
// ---------------------------------------------------------------------------

interface ProfileLoad {
  loadState: LoadState;
  retryLoad: () => void;
}

function useServerProfile(resolveClient: ClientResolver): ProfileLoad {
  const setProfile = useProfileStore((state) => state.setProfile);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [attempt, setAttempt] = useState(0);

  // Always re-read from the server on open so the screen reflects server truth.
  useEffect(() => {
    let active = true;
    void fetchSettingsProfile(resolveClient()).then((result) => {
      if (!active) return;
      if (result.ok) {
        setProfile(result.value);
        setLoadState('loaded');
      } else {
        setLoadState('error');
      }
    });
    return () => {
      active = false;
    };
    // Reload only on mount and explicit retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return {
    loadState,
    retryLoad: () => {
      setLoadState('loading');
      setAttempt((n) => n + 1);
    },
  };
}

// ---------------------------------------------------------------------------
// Account
// ---------------------------------------------------------------------------

function AccountSection({ resolveClient }: { resolveClient: ClientResolver }) {
  const email = useAuthStore((state) => state.session?.user.email);
  const userId = useAuthStore((state) => state.session?.user.id);
  const tier = useTier();
  const planStatus = useSubscriptionStore((state) => state.status);
  const loadPlan = useSubscriptionStore((state) => state.load);

  const retryPlan = () => {
    if (!userId) return;
    void loadPlan(resolveClient(), userId).catch(() => undefined);
  };

  // The tier falls back to Free when unverified; say so instead of guessing.
  const planChecking = planStatus === 'loading' && tier === 'free';
  const planFailed = planStatus === 'error' && tier === 'free';

  return (
    <Section title={copy.accountTitle}>
      <Card tone="plain" style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <Caption>{copy.emailLabel}</Caption>
          <Body selectable>{email ?? copy.emailUnavailable}</Body>
        </View>
        <View style={{ gap: spacing.xs }}>
          <Caption>{copy.planLabel}</Caption>
          {planChecking ? (
            <Body accessibilityRole="progressbar">{copy.planChecking}</Body>
          ) : (
            <Body>{tier === 'pro' ? copy.planPro : copy.planFree}</Body>
          )}
          {planFailed ? (
            <View style={{ gap: spacing.xs }}>
              <FieldError message={copy.planError} />
              <Button
                label={copy.retry}
                variant="ghost"
                onPress={retryPlan}
                disabled={!userId}
              />
            </View>
          ) : null}
        </View>
        <ListRow label={copy.planLink} onPress={go('/paywall')} />
      </Card>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Your space
// ---------------------------------------------------------------------------

function SetupChoices({ loadState }: ProfileLoad) {
  const profile = useProfileStore((state) => state.profile);

  // The cycle card below shows the load state and retry; this one waits.
  if (loadState === 'loading') return null;

  if (loadState === 'error' || !profile || !hasCompletedOnboarding(profile)) {
    return (
      <RowGroup>
        <ListRow
          label={copy.setupLink}
          caption={copy.setupLinkCaption}
          onPress={go('/onboarding')}
        />
      </RowGroup>
    );
  }

  return (
    <Card tone="plain" style={{ gap: spacing.md }}>
      <SectionTitle>{copy.setupChoicesTitle}</SectionTitle>
      {describeSetupChoices(profile).map((choice) => (
        <View
          key={choice.label}
          accessible
          accessibilityLabel={`${choice.label}: ${choice.value}`}
          style={{ gap: spacing.xs }}
        >
          <Caption>{choice.label}</Caption>
          <Body>{choice.value}</Body>
        </View>
      ))}
      <ListRow
        label={copy.setupChangeLink}
        caption={copy.setupChangeCaption}
        onPress={go('/onboarding')}
      />
    </Card>
  );
}

function CyclePreference({
  resolveClient,
  loadState,
  retryLoad,
}: { resolveClient: ClientResolver } & ProfileLoad) {
  const userId = useAuthStore((state) => state.session?.user.id);
  const profile = useProfileStore((state) => state.profile);
  const setProfile = useProfileStore((state) => state.setProfile);

  // The value being saved (shown while in flight), then cleared so the switch
  // reads the server's stored value from the profile store.
  const [pending, setPending] = useState<boolean | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saved' | 'error'>(
    'idle',
  );
  const [lastAttempt, setLastAttempt] = useState<boolean | null>(null);

  const save = async (next: boolean) => {
    if (!userId || pending !== null) return;
    setPending(next);
    setLastAttempt(next);
    setSaveState('idle');
    const result = await saveTrackCycle(resolveClient(), userId, next);
    if (result.ok) {
      setProfile(result.value);
      setSaveState('saved');
    } else {
      // Revert: the switch falls back to the last server-confirmed value.
      setSaveState('error');
    }
    setPending(null);
  };

  let body: ReactNode;
  if (loadState === 'loading') {
    body = (
      <LoadingRegion label={copy.loadingLabel}>
        <Skeleton height={20} width="60%" />
        <Skeleton height={14} />
      </LoadingRegion>
    );
  } else if (loadState === 'error') {
    body = (
      <ErrorState
        message={copy.preferencesLoadError}
        retryLabel={copy.retry}
        onRetry={retryLoad}
      />
    );
  } else if (!profile) {
    body = <Body>{copy.preferencesEmptyBody}</Body>;
  } else {
    body = (
      <View style={{ gap: spacing.xs }}>
        <Switch
          label={copy.cycleLabel}
          caption={copy.cycleBody}
          checked={pending ?? profile.track_cycle}
          onChange={(next) => void save(next)}
        />
        {pending !== null ? (
          <Caption accessibilityLiveRegion="polite">{copy.cycleSaving}</Caption>
        ) : null}
        {pending === null && saveState === 'saved' ? (
          <Caption accessibilityLiveRegion="polite">{copy.cycleSaved}</Caption>
        ) : null}
        {pending === null && saveState === 'error' ? (
          <View style={{ gap: spacing.xs }}>
            <FieldError message={copy.cycleError} />
            {lastAttempt !== null ? (
              <Button
                label={copy.retry}
                variant="ghost"
                onPress={() => void save(lastAttempt)}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <Card tone="plain" style={{ gap: spacing.sm }}>
      <SectionTitle>{copy.cycleTitle}</SectionTitle>
      {body}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Reminders
// ---------------------------------------------------------------------------

function RemindersSection() {
  const prefs = useNotificationStore((state) => state.prefs);
  const hydrated = useNotificationStore((state) => state.hydrated);

  return (
    <Section title={copy.notificationsTitle}>
      <Body>{copy.notificationsBody}</Body>
      <RowGroup>
        <ListRow
          label={copy.notificationsLink}
          caption={hydrated ? describeSchedule(prefs) : undefined}
          onPress={go('/notifications')}
        />
      </RowGroup>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Your data
// ---------------------------------------------------------------------------

function ExportControl({ resolveClient }: { resolveClient: ClientResolver }) {
  const [state, setState] = useState<'idle' | 'working' | 'ready' | 'error'>(
    'idle',
  );
  const [readable, setReadable] = useState<string | null>(null);
  const [shareFailed, setShareFailed] = useState(false);

  const onExport = async () => {
    setState('working');
    setShareFailed(false);
    const result = await requestExport(resolveClient());
    if (result.ok) {
      setReadable(formatExportForReading(result.value));
      setState('ready');
    } else {
      setState('error');
    }
  };

  const onShare = async () => {
    if (readable === null) return;
    setShareFailed(false);
    // The person chooses where the copy goes (files, notes, mail, etc.).
    const opened = await shareExport(readable, exportFileName());
    if (!opened) setShareFailed(true);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Button
        label={copy.exportData}
        variant="secondary"
        onPress={() => void onExport()}
        loading={state === 'working'}
        disabled={state === 'working'}
      />
      {state === 'ready' ? (
        <Card tone="plain" style={{ gap: spacing.sm }}>
          <Body accessibilityLiveRegion="polite">{copy.exportReady}</Body>
          {/* The privacy note comes before the share button, never after. */}
          <Body>{copy.exportPrivacyNote}</Body>
          <Button
            label={copy.exportShare}
            variant="secondary"
            onPress={() => void onShare()}
          />
          {shareFailed ? <FieldError message={copy.exportShareError} /> : null}
        </Card>
      ) : null}
      {state === 'error' ? (
        <View style={{ gap: spacing.xs }}>
          <FieldError message={copy.exportError} />
          <Button
            label={copy.retry}
            variant="ghost"
            onPress={() => void onExport()}
          />
        </View>
      ) : null}
    </View>
  );
}

function DeleteControl({ resolveClient }: { resolveClient: ClientResolver }) {
  const userId = useAuthStore((state) => state.session?.user.id);
  const clearProfile = useProfileStore((state) => state.clear);

  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [state, setState] = useState<'idle' | 'done' | 'error'>('idle');

  const onConfirm = async () => {
    if (!userId) {
      setState('error');
      return;
    }
    setDeleting(true);
    setState('idle');
    const result = await requestDeletion(resolveClient(), userId);
    setDeleting(false);
    if (result.ok) {
      // Signed out inside deletion; the auth guard returns to sign-in.
      clearProfile();
      setState('done');
    } else {
      setState('error');
    }
  };

  if (state === 'done') {
    return (
      <Caption accessibilityLiveRegion="polite">{copy.deleteDone}</Caption>
    );
  }

  if (!confirming) {
    return (
      <Button
        label={copy.deleteAccount}
        variant="ghost"
        onPress={() => setConfirming(true)}
      />
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <SafetyNotice
        title={copy.deleteConfirmTitle}
        message={copy.deleteConfirmBody}
      />
      {state === 'error' ? <FieldError message={copy.deleteError} /> : null}
      <Button
        label={copy.deleteConfirm}
        onPress={() => void onConfirm()}
        loading={deleting}
        disabled={deleting}
      />
      <Button
        label={copy.deleteCancel}
        variant="ghost"
        onPress={() => {
          setConfirming(false);
          setState('idle');
        }}
        disabled={deleting}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Sign out (always last)
// ---------------------------------------------------------------------------

function SignOut({ resolveClient }: { resolveClient: ClientResolver }) {
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  const onSignOut = async () => {
    setSigningOut(true);
    setSignOutFailed(false);
    const result = await requestSignOut(resolveClient());
    // On success the auth guard leaves this screen; only failure needs UI.
    setSigningOut(false);
    if (!result.ok) setSignOutFailed(true);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Button
        label={copy.signOut}
        accessibilityLabel={signingOut ? copy.signingOut : copy.signOut}
        variant="secondary"
        onPress={() => void onSignOut()}
        loading={signingOut}
        disabled={signingOut}
      />
      {signOutFailed ? <FieldError message={copy.signOutError} /> : null}
    </View>
  );
}

export default SettingsScreen;
