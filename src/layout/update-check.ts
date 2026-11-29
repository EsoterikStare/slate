// Self-update for kiosks: the Marketplace (or HACS) replaces slate.js on
// disk when an update is installed, but a page that's already open keeps
// running the old copy until it's reloaded, and a kiosk can't be clicked.
// slate-layout fetches the file now and then and reloads when the version
// inside differs from the one running.

declare const __SLATE_VERSION__: string;

/**
 * The version, marked so a fetched copy of the bundle can be read without
 * running it. Build-time constant; vitest defines it too.
 */
export const VERSION_TAG = `slate-version:${__SLATE_VERSION__};`;

/**
 * The version a bundle's source declares, or undefined when it has none
 * (the dev server's TypeScript source, an error page). Versions start with a
 * digit, which also skips this function's own pattern inside the bundle.
 */
export function bundleVersion(source: string): string | undefined {
  return /slate-version:(\d[\w.+-]*);/.exec(source)?.[1];
}

export const RUNNING_VERSION = bundleVersion(VERSION_TAG);

/** Where the running bundle's file can be fetched fresh: its own URL, minus the `?v=` stamp. */
export function bundleUrl(moduleUrl: string): string {
  const url = new URL(moduleUrl);
  url.search = '';
  url.hash = '';
  return url.href;
}

/**
 * Reload when the installed file holds a different version than the one
 * running, unless the page already reloaded for that version and still runs
 * the old one (a stubborn cache): a wall display stuck reloading is worse
 * than an outdated one.
 */
export function shouldReload(
  running: string | undefined,
  installed: string | undefined,
  alreadyReloadedFor: string | null,
): boolean {
  return !!running && !!installed && installed !== running && installed !== alreadyReloadedFor;
}
