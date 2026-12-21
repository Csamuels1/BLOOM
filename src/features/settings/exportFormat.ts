import { settingsCopy as copy } from '@/content/settings';
import type { Profile } from '@/features/profile';
import type { Json } from '@/types/database';
import { commonCopy } from '@/content/common';

import { describeSetupChoices } from './setupChoices';

/**
 * Turn the account export (issue #52) into a copy a person can read (issue
 * #184, SET-3): plain headed sections first, then the full machine-readable
 * copy at the end so nothing is lost when moving to another service. Pure: no
 * I/O, never throws on unexpected shapes.
 */

type Row = Record<string, unknown>;

function asRow(value: unknown): Row | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Row)
    : null;
}

function rows(value: unknown): Row[] {
  if (!Array.isArray(value)) return [];
  return value.map(asRow).filter((row): row is Row => row !== null);
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/** A calm, unambiguous date such as "12 December 2026". */
export function readableDate(value: unknown): string {
  const raw = text(value);
  if (!raw) return '';
  // Plain dates (YYYY-MM-DD) are calendar days, not instants: keep the day.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T12:00:00`)
    : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  // The same "12 December 2026" on every phone, whatever its language
  // settings: a saved file should read the same wherever it is opened.
  return `${date.getDate()} ${commonCopy.months[date.getMonth()]} ${date.getFullYear()}`;
}

function section(title: string, lines: string[]): string {
  const body = lines.length > 0 ? lines : [copy.exportNothingYet];
  return [title.toUpperCase(), ...body].join('\n');
}

function isProfile(row: Row | null): row is Row & Profile {
  return row !== null && typeof row.id === 'string';
}

export function formatExportForReading(data: Json, now = new Date()): string {
  const root = asRow(data) ?? {};
  const parts: string[] = [];

  parts.push(
    [
      copy.exportFileTitle,
      `${copy.exportedOn} ${readableDate(text(root.exported_at) ?? now.toISOString())}`,
      '',
      copy.exportFileNote,
    ].join('\n'),
  );

  const profile = asRow(root.profile);
  parts.push(
    section(
      copy.exportSectionSetup,
      isProfile(profile)
        ? describeSetupChoices(profile).map((c) => `${c.label}: ${c.value}`)
        : [],
    ),
  );

  parts.push(
    section(
      copy.exportSectionWeights,
      rows(root.weight_measurements).map((w) => {
        const kg = typeof w.weight_kg === 'number' ? `${w.weight_kg} kg` : '';
        const note = text(w.note);
        return `${readableDate(w.measured_at)}: ${kg}${note ? ` (${note})` : ''}`;
      }),
    ),
  );

  parts.push(
    section(
      copy.exportSectionCycle,
      rows(root.cycle_logs).map((c) => readableDate(c.started_on)),
    ),
  );

  parts.push(
    section(
      copy.exportSectionPosts,
      rows(root.community_posts).map((p) => {
        const status =
          p.status === 'pending'
            ? ` (${copy.exportPostAwaiting})`
            : p.status === 'removed'
              ? ` (${copy.exportPostRemoved})`
              : '';
        return `${readableDate(p.created_at)}${status}: ${text(p.body) ?? ''}`;
      }),
    ),
  );

  parts.push(
    section(
      copy.exportSectionReports,
      rows(root.post_reports).map((r) =>
        [
          readableDate(r.created_at),
          `${copy.exportReportReason}: ${text(r.reason) ?? ''}`,
          `${copy.exportReportStatus}: ${text(r.status) ?? ''}`,
        ].join(' · '),
      ),
    ),
  );

  parts.push(
    section(
      copy.exportSectionBlocks,
      rows(root.user_blocks).map(
        (b) => `${copy.exportBlockedOn} ${readableDate(b.created_at)}`,
      ),
    ),
  );

  const plan = asRow(root.subscription);
  parts.push(
    section(copy.exportSectionPlan, [
      plan?.tier === 'pro' ? copy.planPro : copy.planFree,
    ]),
  );

  parts.push(
    [
      copy.exportFullCopyTitle.toUpperCase(),
      copy.exportFullCopyNote,
      '',
      JSON.stringify(data, null, 2),
    ].join('\n'),
  );

  return `${parts.join('\n\n')}\n`;
}

/** "bloom-data-2026-12-21.txt", from the local calendar day. */
export function exportFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `${copy.exportFileName}-${day}.txt`;
}
