import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ResourceRegion, SupportResource } from './resourcesService';

/**
 * The last good support list, kept on the phone (issue #184, SUP-2), so the
 * numbers are still there with no signal. It holds only what the server
 * returned (active, reviewed resources); nothing here is ever invented. The
 * list is public directory data, not anything about the person.
 */
export const SUPPORT_CACHE_KEY = 'bloom-support-resources';

export function supportCacheKey(region: ResourceRegion): string {
  return `${SUPPORT_CACHE_KEY}:${region}`;
}

export interface CachedResources {
  resources: SupportResource[];
  /** ISO time the list was saved. */
  savedAt: string;
}

const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrNull = (value: unknown) => value === null || isText(value);

function isResource(value: unknown): value is SupportResource {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    isText(r.id) &&
    isText(r.region) &&
    isText(r.category) &&
    isText(r.name) &&
    isTextOrNull(r.description) &&
    isTextOrNull(r.contactPhone) &&
    isTextOrNull(r.contactUrl) &&
    isTextOrNull(r.reviewedAt)
  );
}

/** Read the saved list for a region, or null if there is none or it is unreadable. */
export async function readCachedResources(
  region: ResourceRegion,
): Promise<CachedResources | null> {
  try {
    const raw = await AsyncStorage.getItem(supportCacheKey(region));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const { resources, savedAt } = parsed as Record<string, unknown>;
    if (!isText(savedAt) || !Array.isArray(resources)) return null;
    if (!resources.every(isResource)) return null;
    return { resources, savedAt };
  } catch {
    return null;
  }
}

/** Save a freshly loaded list. Failing to save is never shown as an error. */
export async function writeCachedResources(
  region: ResourceRegion,
  resources: SupportResource[],
  now: Date = new Date(),
): Promise<void> {
  try {
    const value: CachedResources = { resources, savedAt: now.toISOString() };
    await AsyncStorage.setItem(supportCacheKey(region), JSON.stringify(value));
  } catch {
    // The list on screen still works; it just will not be there offline.
  }
}
