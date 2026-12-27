import { useState } from 'react';
import { View } from 'react-native';

import { Button, Checkbox, FieldError } from '@/components';
import { authCopy as copy } from '@/content/auth';
import { spacing } from '@/design/tokens';
import { AuthScaffold, signOutOfGoogle, useAuthStore } from '@/features/auth';
import { getSupabaseClient } from '@/lib/supabase';

/**
 * "Before you continue" (#203). Shown to a new Google or Apple account that
 * has not confirmed 18+. Saving the confirmation updates the user, Supabase
 * emits the updated session, and the root guard swaps this group for the app.
 * There is no navigation here: the app group does not exist until then.
 */
export default function AgeConfirmationScreen() {
  const signOut = useAuthStore((state) => state.signOut);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);

  async function onContinue() {
    if (!confirmed) {
      setError(copy.errAgeRequired);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const { error: saveError } = await getSupabaseClient().auth.updateUser({
        data: { age_confirmed: true },
      });
      if (saveError) setError(copy.errAgeGateSave);
    } catch {
      setError(copy.errAgeGateSave);
    }
    setSaving(false);
  }

  async function onSignOut() {
    setLeaving(true);
    await signOutOfGoogle();
    try {
      await signOut(getSupabaseClient());
    } finally {
      setLeaving(false);
    }
  }

  return (
    <AuthScaffold heading={copy.ageGateHeading} intro={copy.ageGateBody}>
      <View style={{ gap: spacing.lg }}>
        <Checkbox
          label={copy.ageConfirmLabel}
          checked={confirmed}
          onChange={(checked) => {
            setConfirmed(checked);
            if (checked) setError(null);
          }}
        />
        {error ? <FieldError message={error} /> : null}
        <Button
          label={copy.ageGateContinue}
          onPress={() => void onContinue()}
          loading={saving}
          disabled={saving || leaving}
        />
        <Button
          label={copy.ageGateSignOut}
          variant="ghost"
          onPress={() => void onSignOut()}
          disabled={saving || leaving}
        />
      </View>
    </AuthScaffold>
  );
}
