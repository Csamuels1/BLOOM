import { useState } from 'react';
import { Linking, View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  Card,
  FieldError,
  LoadingRegion,
  PageTitle,
  Pill,
  SectionTitle,
  Skeleton,
  Switch,
} from '@/components';
import { notificationsCopy as copy } from '@/content/notifications';
import { spacing } from '@/design/tokens';

import {
  ALL_WEEKDAYS,
  TIME_PRESETS,
  formatTime,
  presetForTime,
  type TimePreset,
} from './notificationPrefs';
import { useNotificationStore } from './notificationStore';
import { WEEKDAY_LABELS, describeSchedule } from './scheduleSummary';

const TIME_PRESET_NAMES: Record<TimePreset, string> = {
  morning: copy.timeMorning,
  midday: copy.timeMidday,
  evening: copy.timeEvening,
};

/** "Morning, 9:00 AM": the name and the actual time (REM-3). */
function presetLabel(preset: TimePreset): string {
  return `${TIME_PRESET_NAMES[preset]}, ${formatTime(TIME_PRESETS[preset])}`;
}

const TIME_PRESET_ORDER: TimePreset[] = ['morning', 'midday', 'evening'];

/**
 * Privacy-preserving reminder settings (issues #36, #184).
 *
 * The person opts in explicitly; permission is requested only at that moment
 * (contextual) via the store's `enable()`. The delivered text is always generic
 * and lock-screen-safe — this screen never schedules anything containing health
 * data. The switch turns reminders off at once. Denial is handled gently, with
 * a way to the phone's settings.
 */
export interface NotificationSettingsProps {
  /** Testing seam; ignored at runtime (the store resolves its own helpers). */
  testID?: string;
}

export function NotificationSettings(_props: NotificationSettingsProps = {}) {
  const prefs = useNotificationStore((state) => state.prefs);
  const permission = useNotificationStore((state) => state.permission);
  const hydrated = useNotificationStore((state) => state.hydrated);
  const enable = useNotificationStore((state) => state.enable);
  const disable = useNotificationStore((state) => state.disable);
  const setTime = useNotificationStore((state) => state.setTime);
  const toggleWeekday = useNotificationStore((state) => state.toggleWeekday);
  const [settingsFailed, setSettingsFailed] = useState(false);

  const enabled = prefs.enabled;
  const selectedPreset = presetForTime(prefs.time);
  const noDays = enabled && prefs.weekdays.length === 0;
  // Denied is only worth surfacing after an opt-in attempt that was refused.
  const showDenied = permission === 'denied' && !enabled;

  async function handleToggle(next: boolean) {
    if (next) {
      await enable();
    } else {
      await disable();
    }
  }

  async function openPhoneSettings() {
    setSettingsFailed(false);
    try {
      await Linking.openSettings();
    } catch {
      setSettingsFailed(true);
    }
  }

  if (!hydrated) {
    return (
      <View style={{ gap: spacing.xl }}>
        <PageTitle>{copy.title}</PageTitle>
        <LoadingRegion label={copy.loadingLabel}>
          <Card>
            <Skeleton width="50%" height={18} />
            <Skeleton height={14} />
          </Card>
        </LoadingRegion>
      </View>
    );
  }

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <PageTitle>{copy.title}</PageTitle>
        <Body>{copy.intro}</Body>
      </View>

      {/* Primary opt-in. Turning on requests permission contextually. */}
      <Card>
        <Switch
          label={copy.toggleLabel}
          caption={enabled ? copy.toggleHintOn : copy.toggleHintOff}
          checked={enabled}
          onChange={(next) => void handleToggle(next)}
        />
        {enabled && !noDays ? (
          <Body accessibilityLiveRegion="polite">
            {describeSchedule(prefs)}
          </Body>
        ) : null}
      </Card>

      {/* Privacy reassurance — reminders never reveal anything personal. */}
      <Card>
        <View style={{ gap: spacing.xs }}>
          <SectionTitle>{copy.privacyTitle}</SectionTitle>
          <Body>{copy.privacyBody}</Body>
        </View>
      </Card>

      {/* Permission was refused: explain gently, never block the rest of the app. */}
      {showDenied ? (
        <Card tone="plain">
          <View style={{ gap: spacing.sm }}>
            <SectionTitle>{copy.deniedTitle}</SectionTitle>
            <Body>{copy.deniedBody}</Body>
            <Button
              label={copy.openSettings}
              accessibilityHint={copy.openSettingsHint}
              variant="secondary"
              onPress={() => void openPhoneSettings()}
            />
            {settingsFailed ? (
              <FieldError message={copy.openSettingsError} />
            ) : null}
          </View>
        </Card>
      ) : null}

      {/* Schedule configuration — only meaningful once reminders are on. */}
      {enabled ? (
        <View style={{ gap: spacing.lg }}>
          <SectionTitle>{copy.scheduleTitle}</SectionTitle>

          <View style={{ gap: spacing.sm }}>
            <Caption color="plum">{copy.daysLabel}</Caption>
            <Caption color="plum">{copy.daysHint}</Caption>
            <View
              accessibilityLabel={copy.daysLabel}
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.sm,
              }}
            >
              {ALL_WEEKDAYS.map((weekday) => (
                <Pill
                  key={weekday}
                  role="checkbox"
                  label={WEEKDAY_LABELS[weekday]}
                  selected={prefs.weekdays.includes(weekday)}
                  onPress={() => void toggleWeekday(weekday)}
                />
              ))}
            </View>
            {noDays ? (
              <Body accessibilityLiveRegion="polite">{copy.noDaysNote}</Body>
            ) : null}
          </View>

          <View style={{ gap: spacing.sm }}>
            <Caption color="plum">{copy.timeLabel}</Caption>
            <Caption color="plum">{copy.timeHint}</Caption>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={copy.timeLabel}
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.sm,
              }}
            >
              {TIME_PRESET_ORDER.map((preset) => (
                <Pill
                  key={preset}
                  role="radio"
                  label={presetLabel(preset)}
                  selected={selectedPreset === preset}
                  onPress={() => void setTime({ ...TIME_PRESETS[preset] })}
                />
              ))}
            </View>
          </View>
        </View>
      ) : (
        <Caption color="plum" accessibilityLiveRegion="polite">
          {copy.disabledConfirmation}
        </Caption>
      )}
    </View>
  );
}

export default NotificationSettings;
