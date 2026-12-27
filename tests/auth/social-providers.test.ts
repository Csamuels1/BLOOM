/**
 * Native social sign-in adapter (#203). Google Sign-In, Sign in with Apple,
 * expo-crypto and expo-constants are all mocked: no native module runs here.
 */
import { Platform } from 'react-native';

type Adapter = typeof import('@/features/auth/socialProviders');

const mockConfig = { googleWebClientId: '', googleIosClientId: '' };
jest.mock('@/features/auth/socialConfig', () => ({
  getSocialAuthConfig: () => ({ ...mockConfig }),
}));

const mockConstants = { executionEnvironment: 'bare' };
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: mockConstants,
  ExecutionEnvironment: {
    Bare: 'bare',
    Standalone: 'standalone',
    StoreClient: 'storeClient',
  },
}));

const mockGoogle = {
  configure: jest.fn(),
  hasPlayServices: jest.fn(async () => true),
  signIn: jest.fn(),
  signOut: jest.fn(async () => null),
};
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: mockGoogle,
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
  isErrorWithCode: (error: unknown) =>
    typeof error === 'object' && error !== null && 'code' in error,
}));

const mockApple = {
  isAvailableAsync: jest.fn(async () => true),
  signInAsync: jest.fn(),
};
jest.mock('expo-apple-authentication', () => ({
  ...mockApple,
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
  AppleAuthenticationButtonType: { SIGN_IN: 0 },
  AppleAuthenticationButtonStyle: { BLACK: 2 },
  AppleAuthenticationButton: () => null,
}));

jest.mock('expo-crypto', () => ({
  getRandomBytes: (count: number) =>
    Uint8Array.from({ length: count }, (_, i) => i),
  digestStringAsync: jest.fn(
    async (_algorithm: string, data: string) => `sha256(${data})`,
  ),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));

const RAW_NONCE = Array.from({ length: 32 }, (_, i) =>
  i.toString(16).padStart(2, '0'),
).join('');

// The adapter keeps no per-call state, so one instance serves every test.
const adapter = jest.requireActual<Adapter>('@/features/auth/socialProviders');
const load = (): Adapter => adapter;

function setPlatform(os: 'ios' | 'android') {
  jest.replaceProperty(Platform, 'OS', os);
}

beforeEach(() => {
  mockConfig.googleWebClientId = 'web-123.apps.googleusercontent.com';
  mockConfig.googleIosClientId = 'ios-456.apps.googleusercontent.com';
  mockConstants.executionEnvironment = 'bare';
  mockGoogle.signIn.mockReset();
  mockGoogle.configure.mockClear();
  mockApple.signInAsync.mockReset();
  mockApple.isAvailableAsync.mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Google availability', () => {
  it('is available on Android with a web client ID', () => {
    setPlatform('android');
    mockConfig.googleIosClientId = '';
    expect(load().isGoogleSignInAvailable()).toBe(true);
  });

  it('is hidden when the web client ID is not configured', () => {
    setPlatform('android');
    mockConfig.googleWebClientId = '';
    expect(load().isGoogleSignInAvailable()).toBe(false);
  });

  it('on iOS also needs the iOS client ID', () => {
    setPlatform('ios');
    mockConfig.googleIosClientId = '';
    expect(load().isGoogleSignInAvailable()).toBe(false);
    mockConfig.googleIosClientId = 'ios-456.apps.googleusercontent.com';
    expect(load().isGoogleSignInAvailable()).toBe(true);
  });

  it('is hidden in Expo Go, where the native module is missing', () => {
    setPlatform('android');
    mockConstants.executionEnvironment = 'storeClient';
    expect(load().isGoogleSignInAvailable()).toBe(false);
  });
});

describe('requestGoogleIdToken', () => {
  it('configures only the client IDs (no extra scopes) and returns the ID token', async () => {
    setPlatform('android');
    mockGoogle.signIn.mockResolvedValue({
      type: 'success',
      data: { idToken: 'google-id-token', user: { name: 'Never used' } },
    });

    await expect(load().requestGoogleIdToken()).resolves.toEqual({
      type: 'success',
      token: 'google-id-token',
    });
    expect(mockGoogle.configure).toHaveBeenCalledWith({
      webClientId: 'web-123.apps.googleusercontent.com',
      offlineAccess: false,
    });
    expect(mockGoogle.configure.mock.calls[0]?.[0]).not.toHaveProperty(
      'scopes',
    );
    expect(mockGoogle.hasPlayServices).toHaveBeenCalled();
  });

  it('passes the iOS client ID on iOS', async () => {
    setPlatform('ios');
    mockGoogle.signIn.mockResolvedValue({
      type: 'success',
      data: { idToken: 't' },
    });
    await load().requestGoogleIdToken();
    expect(mockGoogle.configure).toHaveBeenCalledWith(
      expect.objectContaining({
        iosClientId: 'ios-456.apps.googleusercontent.com',
      }),
    );
  });

  it('reports a cancelled picker as cancelled', async () => {
    setPlatform('android');
    mockGoogle.signIn.mockResolvedValue({ type: 'cancelled', data: null });
    await expect(load().requestGoogleIdToken()).resolves.toEqual({
      type: 'cancelled',
    });
  });

  it('treats the SIGN_IN_CANCELLED and IN_PROGRESS codes as cancelled', async () => {
    setPlatform('android');
    mockGoogle.signIn.mockRejectedValueOnce({ code: 'SIGN_IN_CANCELLED' });
    await expect(load().requestGoogleIdToken()).resolves.toEqual({
      type: 'cancelled',
    });
    mockGoogle.signIn.mockRejectedValueOnce({ code: 'IN_PROGRESS' });
    await expect(load().requestGoogleIdToken()).resolves.toEqual({
      type: 'cancelled',
    });
  });

  it('reports other failures, and a missing token, as errors', async () => {
    setPlatform('android');
    mockGoogle.signIn.mockRejectedValueOnce({
      code: 'PLAY_SERVICES_NOT_AVAILABLE',
    });
    await expect(load().requestGoogleIdToken()).resolves.toEqual({
      type: 'error',
    });
    mockGoogle.signIn.mockResolvedValueOnce({
      type: 'success',
      data: { idToken: null },
    });
    await expect(load().requestGoogleIdToken()).resolves.toEqual({
      type: 'error',
    });
  });

  it('never opens the picker when not configured', async () => {
    setPlatform('android');
    mockConfig.googleWebClientId = '';
    await expect(load().requestGoogleIdToken()).resolves.toEqual({
      type: 'error',
    });
    expect(mockGoogle.signIn).not.toHaveBeenCalled();
  });
});

describe('Sign in with Apple', () => {
  it('is available only on iOS builds, not Android or Expo Go', async () => {
    setPlatform('ios');
    await expect(load().isAppleSignInAvailable()).resolves.toBe(true);

    mockApple.isAvailableAsync.mockResolvedValue(false);
    await expect(load().isAppleSignInAvailable()).resolves.toBe(false);
    mockApple.isAvailableAsync.mockResolvedValue(true);

    mockConstants.executionEnvironment = 'storeClient';
    await expect(load().isAppleSignInAvailable()).resolves.toBe(false);
    mockConstants.executionEnvironment = 'bare';

    setPlatform('android');
    await expect(load().isAppleSignInAvailable()).resolves.toBe(false);
  });

  it('sends Apple the SHA-256 of a random nonce and returns the raw nonce', async () => {
    setPlatform('ios');
    mockApple.signInAsync.mockResolvedValue({ identityToken: 'apple-token' });

    await expect(load().requestAppleIdToken()).resolves.toEqual({
      type: 'success',
      token: 'apple-token',
      nonce: RAW_NONCE,
    });
    // Email only: the full name is not requested.
    expect(mockApple.signInAsync).toHaveBeenCalledWith({
      requestedScopes: [1],
      nonce: `sha256(${RAW_NONCE})`,
    });
  });

  it('reports a cancelled sheet as cancelled and other failures as errors', async () => {
    setPlatform('ios');
    mockApple.signInAsync.mockRejectedValueOnce({
      code: 'ERR_REQUEST_CANCELED',
    });
    await expect(load().requestAppleIdToken()).resolves.toEqual({
      type: 'cancelled',
    });
    mockApple.signInAsync.mockRejectedValueOnce(new Error('boom'));
    await expect(load().requestAppleIdToken()).resolves.toEqual({
      type: 'error',
    });
    mockApple.signInAsync.mockResolvedValueOnce({ identityToken: null });
    await expect(load().requestAppleIdToken()).resolves.toEqual({
      type: 'error',
    });
  });
});
