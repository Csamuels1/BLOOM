import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Caption, PageTitle, SectionTitle } from '@/components';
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ivory }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View
          style={{
            flex: 1,
            padding: spacing.xl,
            gap: spacing.xl,
            maxWidth: 560,
            width: '100%',
            alignSelf: 'center',
          }}
        >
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

          <Button
            label={copy.backToSettings}
            variant="ghost"
            onPress={() => router.navigate('/settings')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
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
