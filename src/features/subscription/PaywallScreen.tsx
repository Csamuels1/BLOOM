import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  Card,
  EmptyState,
  ErrorState,
  FieldError,
  LoadingRegion,
  PageTitle,
  SectionTitle,
  Skeleton,
} from '@/components';
import { subscriptionCopy as copy } from '@/content/subscription';
import { spacing } from '@/design/tokens';
import { useAuthStore } from '@/features/auth';

import type { BillingPeriod, PaywallPackage } from './paywall';
import { usePurchasesStore } from './purchasesStore';

function periodLabel(period: BillingPeriod): string | null {
  if (period === 'monthly') return copy.paywallPerMonth;
  if (period === 'annual') return copy.paywallPerYear;
  return null;
}

/** Only what Pro does today; nothing that is still being reviewed (PAY-1). */
function ProIncludes() {
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionTitle accessibilityRole="header">
        {copy.paywallIncludesTitle}
      </SectionTitle>
      <View accessibilityRole="list" style={{ gap: spacing.xs }}>
        {[copy.paywallIncludesPosting, copy.paywallIncludesSupport].map(
          (item) => (
            <Body key={item}>{`\u2022 ${item}`}</Body>
          ),
        )}
      </View>
      <Body>{copy.paywallFreeNote}</Body>
    </View>
  );
}

function Header() {
  return (
    <>
      <View style={{ gap: spacing.xs }}>
        <PageTitle>{copy.paywallTitle}</PageTitle>
        <Body>{copy.paywallIntro}</Body>
      </View>
      <ProIncludes />
    </>
  );
}

function PlansSkeleton() {
  return (
    <LoadingRegion label={copy.paywallLoadingLabel}>
      {[0, 1].map((key) => (
        <Card key={key} tone="plain" style={{ gap: spacing.sm }}>
          <Skeleton width="45%" height={18} />
          <Skeleton width="30%" height={14} />
          <Skeleton height={48} />
        </Card>
      ))}
    </LoadingRegion>
  );
}

function PackageRow({
  pkg,
  chosen,
  busy,
  onChoose,
}: {
  pkg: PaywallPackage;
  /** True for the plan she tapped; only it shows progress. */
  chosen: boolean;
  /** True while any purchase or restore runs. */
  busy: boolean;
  onChoose: () => void;
}) {
  const label = periodLabel(pkg.period);
  const purchasing = busy && chosen;

  return (
    <Card tone="plain" style={{ gap: spacing.sm }}>
      <SectionTitle>{pkg.title}</SectionTitle>
      <Body>
        {pkg.priceString}
        {label ? ` ${label}` : ''}
      </Body>
      <Button
        label={purchasing ? copy.paywallPurchasing : copy.paywallChoose}
        accessibilityLabel={
          purchasing
            ? copy.paywallPurchasing
            : `${copy.paywallChoose}: ${pkg.title}`
        }
        loading={purchasing}
        disabled={busy}
        onPress={onChoose}
      />
    </Card>
  );
}

export function PaywallScreen() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const init = usePurchasesStore((s) => s.init);
  const loadOfferings = usePurchasesStore((s) => s.loadOfferings);
  const purchase = usePurchasesStore((s) => s.purchase);
  const restore = usePurchasesStore((s) => s.restore);
  const available = usePurchasesStore((s) => s.available);
  const status = usePurchasesStore((s) => s.status);
  const actionStatus = usePurchasesStore((s) => s.actionStatus);
  const message = usePurchasesStore((s) => s.message);
  const viewModel = usePurchasesStore((s) => s.viewModel);
  const [chosenId, setChosenId] = useState<string | null>(null);

  useEffect(() => {
    if (userId) void init(userId);
  }, [userId, init]);

  if (status === 'loading' || status === 'idle') {
    return (
      <View style={{ gap: spacing.lg }}>
        <Header />
        <PlansSkeleton />
      </View>
    );
  }

  if (!available) {
    return (
      <View style={{ gap: spacing.md }}>
        <PageTitle>{copy.paywallUnavailableTitle}</PageTitle>
        <Body>{copy.paywallUnavailableBody}</Body>
      </View>
    );
  }

  if (actionStatus === 'purchased') {
    return (
      <View style={{ gap: spacing.md }}>
        <PageTitle>{copy.paywallPurchasedTitle}</PageTitle>
        <Body accessibilityLiveRegion="polite">
          {copy.paywallPurchasedBody}
        </Body>
        <Button
          label={copy.paywallBackToToday}
          onPress={() => router.navigate('/')}
        />
      </View>
    );
  }

  const busy = actionStatus === 'purchasing' || actionStatus === 'restoring';

  return (
    <View style={{ gap: spacing.lg }}>
      <Header />

      {status === 'error' ? (
        <ErrorState
          message={copy.paywallLoadError}
          retryLabel={copy.paywallRetry}
          onRetry={() => void loadOfferings()}
        />
      ) : null}

      {actionStatus === 'cancelled' ? (
        <Caption accessibilityLiveRegion="polite">
          {copy.paywallCancelled}
        </Caption>
      ) : null}
      {actionStatus === 'error' && message ? (
        <FieldError message={message} />
      ) : null}

      {status === 'ready' && viewModel.packages.length === 0 ? (
        <EmptyState
          title={copy.paywallEmptyTitle}
          body={copy.paywallEmptyBody}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {viewModel.packages.map((pkg) => (
            <PackageRow
              key={pkg.id}
              pkg={pkg}
              chosen={chosenId === pkg.id}
              busy={busy}
              onChoose={() => {
                setChosenId(pkg.id);
                void purchase(pkg.id);
              }}
            />
          ))}
        </View>
      )}

      {/* Always offered, even when plans fail to load: a past purchase must
          stay restorable. */}
      <Button
        label={
          actionStatus === 'restoring'
            ? copy.paywallRestoring
            : copy.paywallRestore
        }
        variant="ghost"
        loading={actionStatus === 'restoring'}
        disabled={busy}
        onPress={() => {
          setChosenId(null);
          void restore();
        }}
      />

      <View style={{ gap: spacing.xs }}>
        <Caption>{copy.paywallManage}</Caption>
        <Caption>{copy.paywallManageHint}</Caption>
      </View>
    </View>
  );
}

export default PaywallScreen;
