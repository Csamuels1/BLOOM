import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ONBOARDING_STORAGE_KEY,
  useOnboardingStore,
} from '@/features/onboarding/onboardingStore';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(async () => {
  await AsyncStorage.clear();
  useOnboardingStore.setState({
    draft: {},
    currentStepId: 'welcome',
    returnTo: null,
    hydrated: false,
  });
});

describe('onboarding store', () => {
  it('merges patched fields into the draft', () => {
    useOnboardingStore.getState().patch({ goal: 'loss' });
    useOnboardingStore.getState().patch({ isPregnant: false });
    expect(useOnboardingStore.getState().draft).toEqual({
      goal: 'loss',
      isPregnant: false,
    });
  });

  it('advances and goes back along the conditional path', () => {
    const store = useOnboardingStore.getState();
    store.goTo('pregnancy');
    store.patch({ isPregnant: false });
    store.next();
    expect(useOnboardingStore.getState().currentStepId).toBe('region-units');
    useOnboardingStore.getState().back();
    expect(useOnboardingStore.getState().currentStepId).toBe('pregnancy');
  });

  it('only skips optional steps', () => {
    const store = useOnboardingStore.getState();
    store.patch({ isPregnant: false, postpartumStatus: 'postpartum' });

    store.goTo('feeding');
    useOnboardingStore.getState().skip();
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'dietary-allergens',
    );

    // A required step cannot be skipped.
    useOnboardingStore.getState().skip();
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'dietary-allergens',
    );
  });

  it('resets the draft and returns to the first step', () => {
    const store = useOnboardingStore.getState();
    store.patch({ goal: 'gain' });
    store.goTo('stats');
    useOnboardingStore.getState().reset();
    expect(useOnboardingStore.getState().draft).toEqual({});
    expect(useOnboardingStore.getState().currentStepId).toBe('welcome');
  });

  it('persists the draft and current step locally (resumable, no backend)', async () => {
    useOnboardingStore.getState().patch({ goal: 'maintenance' });
    useOnboardingStore.getState().goTo('pregnancy');
    await flush();

    const raw = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const stored = JSON.parse(raw as string);
    expect(stored.state.draft).toEqual({ goal: 'maintenance' });
    expect(stored.state.currentStepId).toBe('pregnancy');
  });

  it('resumes a persisted draft on rehydration', async () => {
    await AsyncStorage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({
        state: { draft: { goal: 'gain' }, currentStepId: 'goal' },
        version: 0,
      }),
    );

    await useOnboardingStore.persist.rehydrate();

    expect(useOnboardingStore.getState().draft.goal).toBe('gain');
    expect(useOnboardingStore.getState().currentStepId).toBe('goal');
    expect(useOnboardingStore.getState().hydrated).toBe(true);
  });
});

describe('editing one answer from the summary (ONB-10)', () => {
  const complete = {
    goal: 'loss',
    isPregnant: false,
    countryCode: 'NG',
    unitSystem: 'metric',
    heightCm: 165,
    postpartumStatus: 'not_postpartum',
    allergens: [],
    dietaryPreferences: [],
  } as const;

  beforeEach(() => {
    useOnboardingStore.setState({
      draft: { ...complete, allergens: [], dietaryPreferences: [] },
      currentStepId: 'preview',
      returnTo: null,
    });
  });

  it('returns to the summary after Continue', () => {
    useOnboardingStore.getState().editStep('goal');
    expect(useOnboardingStore.getState().currentStepId).toBe('goal');
    useOnboardingStore.getState().patch({ goal: 'gain' });
    useOnboardingStore.getState().next();
    expect(useOnboardingStore.getState().currentStepId).toBe('preview');
    expect(useOnboardingStore.getState().returnTo).toBeNull();
  });

  it('returns to the summary on Back too', () => {
    useOnboardingStore.getState().editStep('stats');
    useOnboardingStore.getState().back();
    expect(useOnboardingStore.getState().currentStepId).toBe('preview');
  });

  it('asks how long ago when the edit makes her postpartum', () => {
    useOnboardingStore.getState().editStep('postpartum');
    useOnboardingStore.getState().patch({ postpartumStatus: 'postpartum' });
    useOnboardingStore.getState().next();
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'postpartum-months',
    );
    useOnboardingStore.getState().patch({ postpartumMonths: 2 });
    useOnboardingStore.getState().next();
    // Feeding is optional, so it is not forced; straight back to the summary.
    expect(useOnboardingStore.getState().currentStepId).toBe('preview');
  });

  it('follows the care boundary when the edit says she is pregnant', () => {
    useOnboardingStore.getState().editStep('pregnancy');
    useOnboardingStore.getState().patch({ isPregnant: true });
    useOnboardingStore.getState().next();
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'pregnancy-boundary',
    );
    expect(useOnboardingStore.getState().returnTo).toBeNull();
  });
});
