import { useEffect, useRef, type ComponentType, type Ref } from 'react';
import { AccessibilityInfo, type Text } from 'react-native';

import { Display, PageTitle, type TypographyProps } from '@/components';

/** Wait for the new step to lay out before moving the reader's focus. */
const FOCUS_DELAY_MS = 250;

type HeadingProps = Omit<TypographyProps, 'variant'> & { ref?: Ref<Text> };

// The typography helpers pass every prop (React 19 included `ref`) on to Text.
const HEADINGS: Record<'display' | 'pageTitle', ComponentType<HeadingProps>> = {
  display: Display as ComponentType<HeadingProps>,
  pageTitle: PageTitle as ComponentType<HeadingProps>,
};

/**
 * The heading of an onboarding step (ONB-1). When the step appears, screen
 * reader focus moves to it, so a step change is never silent.
 */
export function StepHeading({
  children,
  variant = 'pageTitle',
}: {
  children: string;
  variant?: 'display' | 'pageTitle';
}) {
  const ref = useRef<Text>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const node = ref.current;
      if (!node) return;
      try {
        AccessibilityInfo.sendAccessibilityEvent(node, 'focus');
      } catch {
        // Focus is a courtesy; never let it break the step.
      }
    }, FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const Heading = HEADINGS[variant];
  return <Heading ref={ref}>{children}</Heading>;
}

export default StepHeading;
