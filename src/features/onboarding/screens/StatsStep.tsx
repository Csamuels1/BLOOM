import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Caption, FieldError, TextField } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { spacing } from '@/design/tokens';

import { cmFromFeetInches, feetInchesFromCm } from '../height';
import { useOnboardingStore } from '../onboardingStore';
import { MAX_HEIGHT_CM, MIN_HEIGHT_CM } from '../schema';
import { StepHeading } from './StepHeading';

const digitsOnly = (text: string) => text.replace(/[^0-9]/g, '');

const inRange = (cm: number) =>
  Number.isFinite(cm) && cm >= MIN_HEIGHT_CM && cm <= MAX_HEIGHT_CM;

/**
 * Height (issue #15, ONB-7). Asked after region and units, so it comes in her
 * own units: centimetres for metric, feet and inches for imperial. Always
 * stored canonically in whole centimetres, validated to a plausible adult
 * range, so the schema and profile payload are unchanged.
 */
export function StatsStep() {
  const draftHeight = useOnboardingStore((state) => state.draft.heightCm);
  const imperial = useOnboardingStore(
    (state) => state.draft.unitSystem === 'imperial',
  );
  const patch = useOnboardingStore((state) => state.patch);
  const next = useOnboardingStore((state) => state.next);

  const saved = draftHeight ? feetInchesFromCm(draftHeight) : null;
  const [cmText, setCmText] = useState(
    draftHeight ? String(Math.round(draftHeight)) : '',
  );
  const [feetText, setFeetText] = useState(saved ? String(saved.feet) : '');
  const [inchesText, setInchesText] = useState(
    saved ? String(saved.inches) : '',
  );
  const [error, setError] = useState<string | null>(null);

  const metricCm = Number.parseInt(cmText, 10);
  const metricValid = inRange(metricCm);
  const metricReadout = metricValid ? feetInchesFromCm(metricCm) : null;

  const heightCm = (): number | null => {
    if (!imperial) return metricValid ? metricCm : null;
    const feet = Number.parseInt(feetText, 10);
    // Inches may be left empty for a whole number of feet.
    const inches = inchesText === '' ? 0 : Number.parseInt(inchesText, 10);
    if (!Number.isFinite(feet) || !Number.isFinite(inches) || inches > 11) {
      return null;
    }
    const cm = cmFromFeetInches(feet, inches);
    return inRange(cm) ? cm : null;
  };

  const onContinue = () => {
    const cm = heightCm();
    if (cm === null) {
      setError(imperial ? copy.errHeightRangeImperial : copy.errHeightRange);
      return;
    }
    patch({ heightCm: cm });
    next();
  };

  const clearError = () => {
    if (error) setError(null);
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <StepHeading>{copy.statsHeading}</StepHeading>
      <Body>{copy.statsIntro}</Body>

      {imperial ? (
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}
        >
          <View style={{ flexGrow: 1, flexBasis: 120 }}>
            <TextField
              label={copy.heightFeetLabel}
              placeholder={copy.heightFeetPlaceholder}
              value={feetText}
              onChangeText={(text) => {
                setFeetText(digitsOnly(text));
                clearError();
              }}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={1}
            />
          </View>
          <View style={{ flexGrow: 1, flexBasis: 120 }}>
            <TextField
              label={copy.heightInchesLabel}
              placeholder={copy.heightInchesPlaceholder}
              value={inchesText}
              onChangeText={(text) => {
                setInchesText(digitsOnly(text));
                clearError();
              }}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={2}
            />
          </View>
          {/* One message for the pair, under both fields. */}
          {error ? (
            <View style={{ flexBasis: '100%' }}>
              <FieldError message={error} />
            </View>
          ) : null}
        </View>
      ) : (
        <>
          <TextField
            label={copy.heightLabel}
            placeholder={copy.heightPlaceholder}
            value={cmText}
            onChangeText={(text) => {
              setCmText(digitsOnly(text));
              clearError();
            }}
            keyboardType="number-pad"
            inputMode="numeric"
            error={error ?? undefined}
          />
          {metricReadout ? (
            <Caption>
              {copy.heightImperial(metricReadout.feet, metricReadout.inches)}
            </Caption>
          ) : null}
        </>
      )}

      <Button label={copy.continue} onPress={onContinue} />
    </View>
  );
}

export default StatsStep;
