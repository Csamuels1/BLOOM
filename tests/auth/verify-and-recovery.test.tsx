import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import SignedOutLegalRoute from '@/app/(auth)/privacy-and-terms';
import VerifyScreen from '@/app/(auth)/verify';
import UpdatePasswordScreen from '@/app/(recovery)/update-password';
import { authCopy as copy } from '@/content/auth';
import { settingsCopy } from '@/content/settings';
import {
  resendVerification,
  updatePassword,
} from '@/features/auth/authService';
import { useAuthStore } from '@/features/auth/authStore';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: () => ({}) }));

let mockParams: Record<string, string | undefined> = {};
jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
}));

jest.mock('@/features/auth/authService', () => ({
  resendVerification: jest.fn(),
  updatePassword: jest.fn(),
}));

const mockedResend = resendVerification as jest.MockedFunction<
  typeof resendVerification
>;
const mockedUpdate = updatePassword as jest.MockedFunction<
  typeof updatePassword
>;

beforeEach(() => {
  mockParams = {};
  mockedResend.mockReset();
  mockedUpdate.mockReset();
});

describe('verify screen (AUTH-1, AUTH-2)', () => {
  it('offers a resend to an unverified member arriving from sign-in', () => {
    mockParams = { email: 'a@b.co', unverified: '1' };
    render(<VerifyScreen />);
    expect(screen.getByText(copy.verifyUnverifiedNotice)).toBeOnTheScreen();
    expect(screen.getByText(copy.verifyDelayHint)).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: copy.verifyResend }),
    ).toBeOnTheScreen();
  });

  it('does not show the unverified notice after registering', () => {
    mockParams = { email: 'a@b.co' };
    render(<VerifyScreen />);
    expect(screen.queryByText(copy.verifyUnverifiedNotice)).toBeNull();
  });

  it('shows a resent link as good news with a tick, not an error', async () => {
    mockParams = { email: 'a@b.co', unverified: '1' };
    mockedResend.mockResolvedValue({ ok: true });
    render(<VerifyScreen />);
    fireEvent.press(screen.getByRole('button', { name: copy.verifyResend }));

    expect(await screen.findByText(copy.verifyResent)).toBeOnTheScreen();
    expect(
      screen.getByTestId('success-tick', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a failed resend in the error style', async () => {
    mockParams = { email: 'a@b.co' };
    mockedResend.mockResolvedValue({ ok: false, reason: 'network' });
    render(<VerifyScreen />);
    fireEvent.press(screen.getByRole('button', { name: copy.verifyResend }));

    expect(await screen.findByText(copy.errNetwork)).toBeOnTheScreen();
    expect(
      screen.getByTestId('field-error-icon', { includeHiddenElements: true }),
    ).toBeTruthy();
  });
});

describe('update password (AUTH-5)', () => {
  it('says the password is updated and continues into BLOOM', async () => {
    const endRecovery = jest.fn();
    useAuthStore.setState({ endRecovery });
    mockedUpdate.mockResolvedValue({ ok: true });
    render(<UpdatePasswordScreen />);
    fireEvent.changeText(
      screen.getByLabelText(copy.newPasswordLabel),
      'secret123',
    );
    fireEvent.changeText(
      screen.getByLabelText(copy.confirmPasswordLabel),
      'secret123',
    );
    fireEvent.press(screen.getByRole('button', { name: copy.updateAction }));

    expect(await screen.findByText(copy.updateDone)).toBeOnTheScreen();
    expect(
      screen.queryByRole('button', { name: copy.signInAction }),
    ).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: copy.updateContinue }));
    await waitFor(() => expect(endRecovery).toHaveBeenCalledTimes(1));
  });
});

describe('signed-out privacy and terms (AUTH-3)', () => {
  it('shows both clearly marked placeholders', () => {
    render(<SignedOutLegalRoute />);
    expect(
      screen.getByRole('header', { name: settingsCopy.privacyPolicyTitle }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('header', { name: settingsCopy.termsTitle }),
    ).toBeOnTheScreen();
    expect(
      screen.getAllByText(settingsCopy.legalPlaceholderLabel).length,
    ).toBeGreaterThan(0);
  });
});
