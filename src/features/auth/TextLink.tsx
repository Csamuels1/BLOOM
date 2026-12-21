import { Pressable, View } from 'react-native';

import { Body } from '@/components';
import { minTouchTarget } from '@/design/tokens';

/**
 * An underlined plum text link that opens another page (AUTH-3). It reads as a
 * link, not a button, and keeps a 48dp target.
 */
export function TextLink({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={{ alignSelf: 'flex-start', minHeight: minTouchTarget }}
    >
      {/* Visual on a plain View, not the style function (#146). */}
      {({ pressed }) => (
        <View
          style={{
            minHeight: minTouchTarget,
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          }}
        >
          <Body style={{ textDecorationLine: 'underline' }}>{label}</Body>
        </View>
      )}
    </Pressable>
  );
}

export default TextLink;
