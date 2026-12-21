import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, ChoiceCard } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { spacing } from '@/design/tokens';

import { ChoosePrompt } from './ChoosePrompt';
import { StepHeading } from './StepHeading';

export interface ChoiceOption<T extends string> {
  value: T;
  title: string;
  body?: string;
}

/**
 * Shared single-select onboarding step (issue #14): a heading, optional intro,
 * an accessible radio group of choices, and a Continue that stays enabled and
 * asks gently if nothing is chosen yet (ONB-11). Steps supply their options and
 * what to do with the choice.
 */
export function ChoiceStep<T extends string>({
  heading,
  intro,
  options,
  value,
  onContinue,
  continueLabel = copy.continue,
}: {
  heading: string;
  intro?: string;
  options: readonly ChoiceOption<T>[];
  value: T | undefined;
  onContinue: (value: T) => void;
  continueLabel?: string;
}) {
  const [selected, setSelected] = useState<T | undefined>(value);
  const [prompt, setPrompt] = useState(false);

  return (
    <View style={{ gap: spacing.lg }}>
      <StepHeading>{heading}</StepHeading>
      {intro ? <Body>{intro}</Body> : null}

      <View accessibilityRole="radiogroup" style={{ gap: spacing.md }}>
        {options.map((option) => (
          <ChoiceCard
            key={option.value}
            title={option.title}
            body={option.body}
            selected={selected === option.value}
            onSelect={() => {
              setSelected(option.value);
              setPrompt(false);
            }}
          />
        ))}
      </View>

      {prompt ? <ChoosePrompt message={copy.choosePrompt} /> : null}

      <Button
        label={continueLabel}
        onPress={() => {
          if (selected) onContinue(selected);
          else setPrompt(true);
        }}
      />
    </View>
  );
}

export default ChoiceStep;
