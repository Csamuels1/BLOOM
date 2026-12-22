import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Pill } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { spacing } from '@/design/tokens';

import { useOnboardingStore } from '../onboardingStore';
import {
  POSTPARTUM_TIME_LABELS,
  POSTPARTUM_TIME_MONTHS,
  POSTPARTUM_TIMES,
  postpartumTimeForMonths,
  type PostpartumTime,
} from '../postpartumTime';
import { ChoosePrompt } from './ChoosePrompt';
import { StepHeading } from './StepHeading';

/**
 * How long ago (issue #14, ONB-9; shown only after a postpartum answer). Broad
 * choices as wrapping pills, so weeks count in early recovery and no answer is
 * many taps away. Nothing is chosen for her. Each choice stores a month value
 * the recovery context handles correctly (see postpartumTime.ts).
 */
export function PostpartumMonthsStep() {
  const draftMonths = useOnboardingStore(
    (state) => state.draft.postpartumMonths,
  );
  const patch = useOnboardingStore((state) => state.patch);
  const next = useOnboardingStore((state) => state.next);
  const [selected, setSelected] = useState<PostpartumTime | undefined>(
    postpartumTimeForMonths(draftMonths),
  );
  const [prompt, setPrompt] = useState(false);

  return (
    <View style={{ gap: spacing.lg }}>
      <StepHeading>{copy.monthsHeading}</StepHeading>
      <Body>{copy.monthsIntro}</Body>

      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
      >
        {POSTPARTUM_TIMES.map((time) => (
          <Pill
            key={time}
            role="radio"
            label={POSTPARTUM_TIME_LABELS[time]}
            selected={selected === time}
            onPress={() => {
              setSelected(time);
              setPrompt(false);
            }}
          />
        ))}
      </View>

      {prompt ? <ChoosePrompt message={copy.choosePrompt} /> : null}

      <Button
        label={copy.continue}
        onPress={() => {
          if (!selected) {
            setPrompt(true);
            return;
          }
          patch({ postpartumMonths: POSTPARTUM_TIME_MONTHS[selected] });
          next();
        }}
      />
    </View>
  );
}

export default PostpartumMonthsStep;
