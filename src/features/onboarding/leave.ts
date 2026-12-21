import { router } from 'expo-router';

/**
 * Leave setup for now and return to where she came from, or to Today when
 * there is nothing behind (ONB-2, ONB-3). Her answers stay saved on the device,
 * so she can carry on later from the same step.
 */
export function leaveOnboarding(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}
