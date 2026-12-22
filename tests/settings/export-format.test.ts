import { Platform, Share } from 'react-native';

import { settingsCopy as copy } from '@/content/settings';
import {
  exportFileName,
  formatExportForReading,
  readableDate,
  shareExport,
} from '@/features/settings';

const sample = {
  exported_at: '2026-12-21T09:00:00Z',
  profile: {
    id: 'u1',
    goal: 'gain',
    unit_system: 'metric',
    country_code: 'US',
    dietary_preferences: [],
    allergens: ['fish'],
  },
  weight_measurements: [
    { measured_at: '2026-12-12', weight_kg: 68.4, note: 'after a walk' },
  ],
  cycle_logs: [{ started_on: '2026-11-30' }],
  community_posts: [
    { created_at: '2026-12-01T10:00:00Z', status: 'pending', body: 'Hello' },
  ],
  post_reports: [],
  user_blocks: [
    { blocked_id: 'secret-id', created_at: '2026-12-02T10:00:00Z' },
  ],
  subscription: { tier: 'pro' },
};

describe('formatExportForReading', () => {
  const text = formatExportForReading(sample);

  it('opens with a title, the date, and the privacy note', () => {
    expect(text.split('\n').slice(0, 4)).toEqual([
      copy.exportFileTitle,
      `${copy.exportedOn} 21 December 2026`,
      '',
      copy.exportFileNote,
    ]);
  });

  it('lists each part in plain words', () => {
    expect(text).toContain(`${copy.setupAllergensLabel}: Fish`);
    expect(text).toContain(
      `${copy.setupDietaryLabel}: ${copy.setupNoneChosen}`,
    );
    expect(text).toContain('12 December 2026: 68.4 kg (after a walk)');
    expect(text).toContain('30 November 2026');
    expect(text).toContain(
      `1 December 2026 (${copy.exportPostAwaiting}): Hello`,
    );
    expect(text).toContain(`${copy.exportBlockedOn} 2 December 2026`);
    expect(text).toContain(copy.planPro);
    // Empty parts say so instead of vanishing.
    expect(text).toMatch(
      new RegExp(
        `${copy.exportSectionReports.toUpperCase()}\\n${copy.exportNothingYet}`,
      ),
    );
  });

  it('ends with the full copy so nothing is lost', () => {
    const full = text.slice(
      text.indexOf(copy.exportFullCopyTitle.toUpperCase()),
    );
    expect(full).toContain(JSON.stringify(sample, null, 2));
  });

  it('copes with an unexpected shape', () => {
    expect(() => formatExportForReading(null)).not.toThrow();
    expect(() => formatExportForReading([1, 2])).not.toThrow();
  });
});

describe('readableDate and exportFileName', () => {
  it('keeps calendar days on their day', () => {
    expect(readableDate('2026-01-01')).toBe('1 January 2026');
  });

  it('names the file by the local day', () => {
    expect(exportFileName(new Date(2026, 11, 5))).toBe(
      'bloom-data-2026-12-05.txt',
    );
  });
});

describe('shareExport', () => {
  afterEach(() => jest.restoreAllMocks());

  it('opens the share sheet with the readable text on a phone', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction' });
    expect(Platform.OS).not.toBe('web');
    expect(await shareExport('hello', 'bloom-data.txt')).toBe(true);
    expect(share).toHaveBeenCalledWith({
      title: copy.exportFileTitle,
      message: 'hello',
    });
  });

  it('reports a failure instead of hiding it', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('unsupported'));
    expect(await shareExport('hello', 'bloom-data.txt')).toBe(false);
  });
});
