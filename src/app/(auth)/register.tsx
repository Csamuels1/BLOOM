import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { Body, Button, Checkbox, FieldError } from '@/components';
import { authCopy as copy } from '@/content/auth';
import { spacing } from '@/design/tokens';
import {
  authRedirectTo,
  AuthScaffold,
  ControlledTextField,
  messageForReason,
  registerSchema,
  SocialSignIn,
  TextLink,
  registerWithEmail,
  type RegisterValues,
} from '@/features/auth';
import { getSupabaseClient } from '@/lib/supabase';

export default function RegisterScreen() {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      ageConfirmed: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    // The schema requires ageConfirmed === true, so creation cannot proceed
    // without the 18+ attestation (docs/SECURITY_BASELINE.md).
    const result = await registerWithEmail(
      getSupabaseClient(),
      { email: values.email, password: values.password },
      authRedirectTo('sign-in'),
    );
    if (result.ok) {
      router.replace({ pathname: '/verify', params: { email: values.email } });
      return;
    }
    setFormError(messageForReason(result.reason));
  });

  return (
    <AuthScaffold
      heading={copy.registerHeading}
      intro={copy.registerIntro}
      illustration
      footer={
        <Button
          label={copy.toSignIn}
          variant="ghost"
          onPress={() => router.replace('/sign-in')}
        />
      }
    >
      <View style={{ gap: spacing.lg }}>
        {/* Google and Apple sit above the email form (#203). */}
        <SocialSignIn />
        <ControlledTextField
          control={control}
          name="email"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => setFocus('password')}
          label={copy.emailLabel}
          placeholder={copy.emailPlaceholder}
          error={errors.email?.message}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          inputMode="email"
        />
        <ControlledTextField
          control={control}
          name="password"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => setFocus('confirmPassword')}
          label={copy.passwordLabel}
          placeholder={copy.passwordPlaceholder}
          error={errors.password?.message}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <ControlledTextField
          control={control}
          name="confirmPassword"
          returnKeyType="done"
          label={copy.confirmPasswordLabel}
          placeholder={copy.confirmPasswordPlaceholder}
          error={errors.confirmPassword?.message}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />

        <Controller
          control={control}
          name="ageConfirmed"
          render={({ field }) => (
            <Checkbox
              label={copy.ageConfirmLabel}
              checked={field.value === true}
              onChange={field.onChange}
              error={errors.ageConfirmed?.message}
            />
          )}
        />
        <Body>{copy.ageConfirmHint}</Body>

        {formError ? <FieldError message={formError} /> : null}

        {/* Placeholder pages until the owner's final text (AUTH-3). */}
        <TextLink
          label={copy.legalLink}
          onPress={() => router.push('/privacy-and-terms')}
        />

        <Button
          label={copy.registerAction}
          onPress={onSubmit}
          loading={isSubmitting}
          disabled={isSubmitting}
        />
      </View>
    </AuthScaffold>
  );
}
