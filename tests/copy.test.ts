import { authCopy } from '@/content/auth';
import { foundationCopy } from '@/content/foundation';
import { homeCopy } from '@/content/home';
import { moderationCopy } from '@/content/moderation';
import { navigationCopy } from '@/content/navigation';
import { commonCopy } from '@/content/common';
import { communityCopy } from '@/content/community';
import { communityMediaCopy } from '@/content/communityMedia';
import { cycleCopy } from '@/content/cycle';
import { notificationsCopy } from '@/content/notifications';
import { onboardingCopy } from '@/content/onboarding';
import { photosCopy } from '@/content/photos';
import { planCopy } from '@/content/plan';
import { reportingCopy } from '@/content/reporting';
import { safetyCopy } from '@/content/safety';
import { settingsCopy } from '@/content/settings';
import { supportCopy } from '@/content/support';
import { postpartumCopy } from '@/content/postpartum';
import { progressCopy } from '@/content/progress';
import { recommendationsCopy } from '@/content/recommendations';
import { subscriptionCopy } from '@/content/subscription';
import { todayCopy } from '@/content/today';
import { weightCopy } from '@/content/weight';

const prohibited = [
  'you failed',
  'you went over',
  'stay strong',
  'crush your goals',
  'dream body',
  'before and after',
  'good food',
  'bad food',
  'clean',
  'cheat meal',
];

const copyModules = {
  foundationCopy,
  authCopy,
  homeCopy,
  onboardingCopy,
  todayCopy,
  subscriptionCopy,
  weightCopy,
  photosCopy,
  progressCopy,
  planCopy,
  recommendationsCopy,
  cycleCopy,
  postpartumCopy,
  notificationsCopy,
  communityCopy,
  communityMediaCopy,
  reportingCopy,
  moderationCopy,
  safetyCopy,
  supportCopy,
  settingsCopy,
  navigationCopy,
  commonCopy,
};

describe('voice-sensitive copy', () => {
  for (const [name, copyModule] of Object.entries(copyModules)) {
    it(`keeps ${name} free of prohibited language`, () => {
      // Only string entries are user-facing copy (some modules export helpers).
      const strings = Object.values(copyModule).filter(
        (value): value is string => typeof value === 'string',
      );
      for (const copy of strings) {
        for (const phrase of prohibited) {
          expect(copy.toLowerCase()).not.toMatch(new RegExp(`\\b${phrase}\\b`));
        }
      }
    });
  }
});
