import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Body, Button, Caption, PageTitle, SectionTitle } from '@/components';
import { ScreenFrame } from '@/components/ScreenFrame';
import { settingsCopy as copy } from '@/content/settings';
import { colors, spacing } from '@/design/tokens';
import {
  MEAL_PHOTO_CREDITS,
  type MealPhotoCredit,
} from '@/features/today/mealPhotos.generated';

/**
 * Photo credits route (issue #167). The CC BY / CC BY-SA licences on the meal
 * photos require attribution; it lives ONLY here, never on the meal cards
 * (owner instruction). Deliberately understated: a plain text list, no images.
 * Links open only https URLs.
 */
export default function PhotoCreditsRoute() {
  const [linkError, setLinkError] = useState(false);

  const open = (url: string) => {
    if (!url.startsWith('https://')) return;
    setLinkError(false);
    Linking.openURL(url).catch(() => setLinkError(true));
  };

  return (
    <ScreenFrame>
      <View style={{ gap: spacing.sm }}>
        <PageTitle accessibilityRole="header">
          {copy.photoCreditsTitle}
        </PageTitle>
        <Body>{copy.photoCreditsIntro}</Body>
        {linkError ? (
          <Caption accessibilityRole="alert">
            {copy.photoCreditsLinkError}
          </Caption>
        ) : null}
      </View>

      <View style={{ gap: spacing.lg }}>
        {MEAL_PHOTO_CREDITS.map((credit) => (
          <CreditRow key={credit.id} credit={credit} onOpen={open} />
        ))}
      </View>
    </ScreenFrame>
  );
}

function CreditRow({
  credit,
  onOpen,
}: {
  credit: MealPhotoCredit;
  onOpen: (url: string) => void;
}) {
  return (
    <View
      testID={`photo-credit-${credit.id}`}
      style={{
        gap: spacing.xs,
        paddingBottom: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.mutedSage,
      }}
    >
      <SectionTitle>{credit.mealName}</SectionTitle>
      <Body>
        {copy.photoCreditsAuthorPrefix} {credit.author}
      </Body>
      <Caption>{credit.license}</Caption>
      <Caption>{credit.changes}</Caption>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Button
          label={copy.photoCreditsLicenceLink}
          variant="secondary"
          accessibilityRole="link"
          accessibilityLabel={`${copy.photoCreditsLicenceLink}, ${credit.mealName}`}
          accessibilityHint={copy.photoCreditsLinkHint}
          onPress={() => onOpen(credit.licenseUrl)}
        />
        <Button
          label={copy.photoCreditsSourceLink}
          variant="secondary"
          accessibilityRole="link"
          accessibilityLabel={`${copy.photoCreditsSourceLink}, ${credit.mealName}`}
          accessibilityHint={copy.photoCreditsLinkHint}
          onPress={() => onOpen(credit.sourceUrl)}
        />
      </View>
    </View>
  );
}
