import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { OnboardingDraft } from './schema';
import {
  firstStepId,
  isOptionalStep,
  needsAnswer,
  nextStepId,
  prevStepId,
  visibleStepIds,
  type OnboardingStepId,
} from './steps';

/**
 * Resumable onboarding state (issue #12).
 *
 * Persisted to AsyncStorage so an interrupted onboarding resumes where it left
 * off (draft + current step). This store is the ONLY place onboarding input
 * lives during Phase 3 — nothing is written to the backend here; profile
 * persistence to Supabase is Phase 4.
 */
export const ONBOARDING_STORAGE_KEY = 'bloom-onboarding-draft';

interface OnboardingState {
  draft: OnboardingDraft;
  currentStepId: OnboardingStepId;
  /**
   * Set while she edits one answer from the summary (ONB-10): Continue and
   * Back return here instead of walking the rest of the flow.
   */
  returnTo: OnboardingStepId | null;
  /** True once the persisted draft (if any) has been rehydrated. */
  hydrated: boolean;
  /** Merge validated step values into the draft. */
  patch: (fields: Partial<OnboardingDraft>) => void;
  /** Advance to the next reachable step (conditional on the current draft). */
  next: () => void;
  /** Return to the previous reachable step. */
  back: () => void;
  /** Skip an optional step without entering data. No-op on required steps. */
  skip: () => void;
  /** Jump to a specific step (e.g. editing from the preview). */
  goTo: (id: OnboardingStepId) => void;
  /** Edit one answer, then come back to the step that asked (the summary). */
  editStep: (id: OnboardingStepId) => void;
  /** Clear the draft and return to the first step. */
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set, get) => ({
      draft: {},
      currentStepId: firstStepId(),
      returnTo: null,
      hydrated: false,

      patch: (fields) =>
        set((state) => ({ draft: { ...state.draft, ...fields } })),

      next: () => {
        const { currentStepId, draft, returnTo } = get();
        const target = nextStepId(currentStepId, draft);
        if (returnTo) {
          const visible = visibleStepIds(draft);
          const home = visible.indexOf(returnTo);
          // The summary is no longer on her path (she is now pregnant): carry
          // on along the flow, which leads to the care boundary.
          if (home === -1) {
            set({ returnTo: null, currentStepId: target ?? currentStepId });
            return;
          }
          // Ask anything her new answer now needs before going back.
          const from = visible.indexOf(currentStepId);
          const gap = visible
            .slice(from + 1, home)
            .find((id) => needsAnswer(id, draft));
          set(
            gap
              ? { currentStepId: gap }
              : { currentStepId: returnTo, returnTo: null },
          );
          return;
        }
        if (target) set({ currentStepId: target });
      },

      back: () => {
        const { currentStepId, draft, returnTo } = get();
        if (returnTo && visibleStepIds(draft).includes(returnTo)) {
          set({ currentStepId: returnTo, returnTo: null });
          return;
        }
        const target = prevStepId(currentStepId, draft);
        if (target) set({ currentStepId: target, returnTo: null });
      },

      skip: () => {
        if (isOptionalStep(get().currentStepId)) get().next();
      },

      goTo: (id) => set({ currentStepId: id }),

      editStep: (id) =>
        set((state) => ({ returnTo: state.currentStepId, currentStepId: id })),

      reset: () =>
        set({ draft: {}, currentStepId: firstStepId(), returnTo: null }),
    }),
    {
      name: ONBOARDING_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      // Persist only the resumable data, not the methods or the hydrated flag.
      partialize: (state) => ({
        draft: state.draft,
        currentStepId: state.currentStepId,
        returnTo: state.returnTo,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);
