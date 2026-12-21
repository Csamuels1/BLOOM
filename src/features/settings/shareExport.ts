import { Platform, Share } from 'react-native';

import { settingsCopy as copy } from '@/content/settings';

/**
 * Hand the readable export to the person (issue #184, SET-3), using only what
 * BLOOM already ships:
 * - on the web, a real `.txt` file is downloaded;
 * - on a phone, the system share sheet opens with the readable text, so she
 *   picks the place (Files, Notes, her own email). A file attachment on phones
 *   would need new native packages, which this change does not add.
 *
 * Resolves false only when nothing could be opened; the person dismissing the
 * sheet is not a failure.
 */
export async function shareExport(
  contents: string,
  fileName: string,
): Promise<boolean> {
  if (Platform.OS === 'web') return downloadOnWeb(contents, fileName);
  try {
    await Share.share({ title: copy.exportFileTitle, message: contents });
    return true;
  } catch {
    return false;
  }
}

interface WebAnchor {
  href: string;
  download: string;
  click: () => void;
  remove: () => void;
}

interface WebGlobals {
  document?: {
    createElement: (tag: 'a') => WebAnchor;
    body: { appendChild: (node: WebAnchor) => void };
  };
  URL?: {
    createObjectURL: (blob: Blob) => string;
    revokeObjectURL: (url: string) => void;
  };
}

function downloadOnWeb(contents: string, fileName: string): boolean {
  const web = globalThis as unknown as WebGlobals;
  if (!web.document || !web.URL || typeof Blob === 'undefined') return false;
  try {
    const url = web.URL.createObjectURL(
      new Blob([contents], { type: 'text/plain;charset=utf-8' }),
    );
    const link = web.document.createElement('a');
    link.href = url;
    link.download = fileName;
    web.document.body.appendChild(link);
    link.click();
    link.remove();
    web.URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
