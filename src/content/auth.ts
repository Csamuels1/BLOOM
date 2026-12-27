// Voice-sensitive strings for the auth flows (issue #10). Covered by
// tests/copy.test.ts. Warm, plain, non-judgmental (docs/BRAND_AND_COPY.md).
//
// Error copy is deliberately neutral: it never states whether an email already
// has an account (docs/SECURITY_BASELINE.md — do not reveal account existence).
export const authCopy = {
  name: 'BLOOM',
  tagline: 'Your body, your pace.',

  // Sign in
  signInHeading: 'Sign in',
  signInIntro: 'Welcome back. Take your time.',
  emailLabel: 'Email',
  emailPlaceholder: 'you@example.com',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Your password',
  signInAction: 'Sign in',
  toRegister: 'Create an account',
  toForgotPassword: 'Forgot your password?',

  // Register
  registerHeading: 'Create your account',
  registerIntro: 'A private space that moves at your pace.',
  confirmPasswordLabel: 'Confirm password',
  confirmPasswordPlaceholder: 'Re-enter your password',
  ageConfirmLabel: 'I confirm I am 18 or older.',
  ageConfirmHint:
    'BLOOM is made for adults. This is required to create an account.',
  registerAction: 'Create account',
  toSignIn: 'Already have an account? Sign in',
  // Signed-out legal pages (AUTH-3): placeholders until the owner's final text.
  legalLink: 'Read our privacy policy and terms',

  // Verify email
  verifyHeading: 'Check your email',
  verifyBody:
    'If everything looks right, a verification link is on its way. Open it to confirm your email, then come back and sign in.',
  verifyResend: 'Resend the verification email',
  verifyResent: 'If a link is needed, another one is on its way.',
  verifyToSignIn: 'Back to sign in',
  verifyUnverifiedNotice:
    'This account still needs email verification. Check your inbox for the link.',
  verifyDelayHint:
    'It can take a few minutes. Your spam folder is worth a look too.',

  // Forgot / reset password
  forgotHeading: 'Reset your password',
  forgotBody:
    'Enter your email and we will send reset instructions if an account is set up for it.',
  forgotAction: 'Send reset instructions',
  forgotSent:
    'If an account exists for that email, reset instructions are on the way. Check your inbox.',
  forgotToSignIn: 'Back to sign in',

  // Update password (after following a recovery link)
  updateHeading: 'Choose a new password',
  updateBody: 'Enter a new password for your account.',
  newPasswordLabel: 'New password',
  updateAction: 'Save new password',
  updateDone: 'Your password is updated.',
  // She is already signed in after a reset, so the button opens the app (AUTH-5).
  updateContinue: 'Continue to BLOOM',

  // Social sign-in (#203). Shown above the email form on sign-in and register.
  // The Google label follows Google's branding guidelines; the Apple button
  // draws its own system label ("Sign in with Apple").
  continueWithGoogle: 'Continue with Google',
  signInWithApple: 'Sign in with Apple',
  socialDivider: 'or use your email',
  errGoogleSignIn:
    'We could not sign you in with Google just now. Please try again or use your email.',
  errAppleSignIn:
    'We could not sign you in with Apple just now. Please try again or use your email.',

  // 18+ confirmation for new Google or Apple accounts (#203). Email sign-ups
  // confirm on the register form instead.
  ageGateHeading: 'Before you continue',
  ageGateBody: 'BLOOM is made for adults. Please confirm you are 18 or older.',
  ageGateContinue: 'Continue',
  ageGateSignOut: 'Not now, sign out',
  errAgeGateSave: 'We could not save that just now. Please try again.',

  // Validation (client-side, shown inline)
  errEmailRequired: 'Enter your email.',
  errEmailInvalid: 'Enter a valid email address.',
  errPasswordRequired: 'Enter your password.',
  errPasswordShort: 'Use at least 8 characters.',
  errPasswordsMismatch: 'These passwords do not match.',
  errAgeRequired: 'Please confirm you are 18 or older to continue.',

  // Service errors (neutral — never reveal whether an account exists)
  errSignInGeneric: 'The email or password you entered is incorrect.',
  errRateLimited: 'Please wait a moment, then try again.',
  errNetwork:
    'We could not reach the server. Check your connection and try again.',
  errGeneric: 'Something went wrong. Please try again.',
} as const;
