import { View } from 'react-native';

import { Body, Caption, ChoiceCard, Pill, SectionTitle } from '@/components';
import { communityCopy as copy } from '@/content/community';
import { spacing } from '@/design/tokens';

import { type CommunitySpace } from './communityService';

export interface SpaceChooserProps {
  selected: CommunitySpace | null;
  onSelect: (space: CommunitySpace) => void;
}

const OPTIONS: readonly {
  space: CommunitySpace;
  title: string;
  body: string;
}[] = [
  {
    space: 'recovery',
    title: copy.spaceRecoveryTitle,
    body: copy.spaceRecoveryBody,
  },
  {
    space: 'gentle_loss',
    title: copy.spaceGentleLossTitle,
    body: copy.spaceGentleLossBody,
  },
];

/**
 * Choose between the two distinct community spaces (issues #38, #184). The
 * first choice uses full cards, each explained in a sentence so it never feels
 * like a test. Once a space is chosen it shrinks to two pills with the chosen
 * space's description underneath, so posts come next. Both are a single-select
 * radio group.
 */
export function SpaceChooser({ selected, onSelect }: SpaceChooserProps) {
  if (selected) {
    const current = OPTIONS.find((option) => option.space === selected);
    return (
      <View style={{ gap: spacing.sm }}>
        <Caption>{copy.chooserGroupLabel}</Caption>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={copy.chooserGroupLabel}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
        >
          {OPTIONS.map((option) => (
            <Pill
              key={option.space}
              role="radio"
              label={option.title}
              selected={selected === option.space}
              accessibilityHint={option.body}
              onPress={() => onSelect(option.space)}
            />
          ))}
        </View>
        {current ? <Body>{current.body}</Body> : null}
      </View>
    );
  }

  return (
    <View style={{ gap: spacing.md }}>
      <SectionTitle>{copy.chooserTitle}</SectionTitle>
      <Body>{copy.chooserIntro}</Body>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={copy.chooserGroupLabel}
        style={{ gap: spacing.sm }}
      >
        {OPTIONS.map((option) => (
          <ChoiceCard
            key={option.space}
            role="radio"
            title={option.title}
            body={option.body}
            selected={false}
            onSelect={() => onSelect(option.space)}
          />
        ))}
      </View>
    </View>
  );
}

export default SpaceChooser;
