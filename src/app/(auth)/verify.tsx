import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, FieldError } from '@/components';
import { authCopy as copy } from '@/content/auth';
import { spacing } from '@/design/tokens';
import {
  authRedirectTo,
  AuthScaffold,
  messageForReason,
  resendVerification,
  SuccessMessage,
} from '@/features/auth';
import { getSupabaseClient } from '@/lib/supabase';

type Notice = { tone: 'success' | 'error'; message: string };

/**
 * Check your email (issue #10). Reached after registering, or from sign-in when
 * the account is not verified yet (AUTH-1): sign-in passes the email, so the
 * person who most needs a new link can resend it. Good news is shown in plum
 * with a sage tick, never in an error style (AUTH-2).
 */
export default function VerifyScreen() {
  const { email, unverified } = useLocalSearchParams<{
    email?: string;
    unverified?: string;
  }>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  const onResend = async () => {
    if (!email) return;
    setBusy(true);
    setNotice(null);
    const result = await resendVerification(
      getSupabaseClient(),
      email,
      authRedirectTo('sign-in'),
    );
    setBusy(false);
    // Neutral either way: a transient failure asks to retry; otherwise confirm.
    setNotice(
      result.ok
        ? { tone: 'success', message: copy.verifyResent }
        : { tone: 'error', message: messageForReason(result.reason) },
    );
  };

  return (
    <AuthScaffold
      heading={copy.verifyHeading}
      footer={
        <Button
          label={copy.verifyToSignIn}
          variant="ghost"
          onPress={() => router.replace('/sign-in')}
        />
      }
    >
      <View style={{ gap: spacing.lg }}>
        {unverified ? <Body>{copy.verifyUnverifiedNotice}</Body> : null}
        <Body>{copy.verifyBody}</Body>
        <Body>{copy.verifyDelayHint}</Body>

        {notice?.tone === 'success' ? (
          <SuccessMessage message={notice.message} />
        ) : null}
        {notice?.tone === 'error' ? (
          <FieldError message={notice.message} />
        ) : null}

        {email ? (
          <Button
            label={copy.verifyResend}
            variant="secondary"
            onPress={onResend}
            loading={busy}
            disabled={busy}
          />
        ) : null}
      </View>
    </AuthScaffold>
  );
}
