import sans400 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2?inline';
import sans500 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2?inline';
import mono500 from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2?inline';

/**
 * IBM Plex embedded as data URLs for the printable quote. Loaded on demand
 * (separate chunk) so the printed or saved PDF looks the same offline.
 */
function face(family: string, weight: number, url: string): string {
  return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};src:url(${url}) format('woff2');}`;
}

export const PRINT_FONT_FACE_CSS = [
  face('IBM Plex Sans', 400, sans400),
  face('IBM Plex Sans', 500, sans500),
  face('IBM Plex Mono', 500, mono500),
].join('\n');
