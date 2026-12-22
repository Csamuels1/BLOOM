import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, ChoiceCard, SectionTitle } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { spacing } from '@/design/tokens';

import { localeDefaults } from '../locale';
import { useOnboardingStore } from '../onboardingStore';
import type { UnitSystem } from '../schema';
import { ChoosePrompt } from './ChoosePrompt';
import { StepHeading } from './StepHeading';

// Each region's usual units, preselected when she picks it (ONB-7).
const COUNTRIES: { value: string; title: string; units: UnitSystem }[] = [
  { value: 'NG', title: copy.countryNigeria, units: 'metric' },
  { value: 'US', title: copy.countryUnitedStates, units: 'imperial' },
];

const UNITS: { value: UnitSystem; title: string }[] = [
  { value: 'metric', title: copy.unitMetric },
  { value: 'imperial', title: copy.unitImperial },
];

/**
 * Region and units (issue #15). Defaults come from the OS locale (never GPS or
 * precise location) and are fully overridable. Only a two-letter country code
 * is stored. Asked before height, so height can be entered in her own units;
 * choosing a region preselects its usual units until she picks units herself
 * (ONB-7).
 */
export function RegionUnitsStep() {
  const draft = useOnboardingStore((state) => state.draft);
  const patch = useOnboardingStore((state) => state.patch);
  const next = useOnboardingStore((state) => state.next);

  const defaults = localeDefaults();
  const defaultCountry = COUNTRIES.some((c) => c.value === defaults.countryCode)
    ? defaults.countryCode
    : undefined;

  const [country, setCountry] = useState<string | undefined>(
    draft.countryCode ?? defaultCountry,
  );
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(
    draft.unitSystem ?? defaults.unitSystem,
  );
  // A saved or hand-picked unit is hers; a region change no longer moves it.
  const [unitsChosen, setUnitsChosen] = useState(
    draft.unitSystem !== undefined,
  );
  const [prompt, setPrompt] = useState(false);

  return (
    <View style={{ gap: spacing.lg }}>
      <StepHeading>{copy.regionHeading}</StepHeading>
      <Body>{copy.regionIntro}</Body>

      <View accessibilityRole="radiogroup" style={{ gap: spacing.md }}>
        {COUNTRIES.map((option) => (
          <ChoiceCard
            key={option.value}
            title={option.title}
            selected={country === option.value}
            onSelect={() => {
              setCountry(option.value);
              setPrompt(false);
              if (!unitsChosen) setUnitSystem(option.units);
            }}
          />
        ))}
      </View>

      {prompt ? <ChoosePrompt message={copy.choosePrompt} /> : null}

      <SectionTitle>{copy.unitsLabel}</SectionTitle>
      <View accessibilityRole="radiogroup" style={{ gap: spacing.md }}>
        {UNITS.map((option) => (
          <ChoiceCard
            key={option.value}
            title={option.title}
            selected={unitSystem === option.value}
            onSelect={() => {
              setUnitSystem(option.value);
              setUnitsChosen(true);
            }}
          />
        ))}
      </View>

      <Button
        label={copy.continue}
        onPress={() => {
          if (!country) {
            setPrompt(true);
            return;
          }
          patch({ countryCode: country, unitSystem });
          next();
        }}
      />
    </View>
  );
}

export default RegionUnitsStep;
