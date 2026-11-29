import { describe, expect, it } from 'vitest';
import { bundleUrl, bundleVersion, RUNNING_VERSION, shouldReload, VERSION_TAG } from './update-check';

describe('bundleVersion', () => {
  it('reads the version marked in a built bundle', () => {
    expect(bundleVersion(`var a=1;const t="slate-version:0.1.0-alpha.6;";console.info(t)`)).toBe('0.1.0-alpha.6');
    expect(RUNNING_VERSION).toMatch(/^\d/);
    expect(bundleVersion(VERSION_TAG)).toBe(RUNNING_VERSION);
  });

  it('finds nothing in sources without a stamped version', () => {
    // The dev server serves the TypeScript source, where the version is still a placeholder.
    expect(bundleVersion('export const VERSION_TAG = `slate-version:${__SLATE_VERSION__};`;')).toBeUndefined();
    expect(bundleVersion('return /slate-version:(\\d[\\w.+-]*);/.exec(source)')).toBeUndefined();
    expect(bundleVersion('<html>404 Not Found</html>')).toBeUndefined();
  });
});

describe('bundleUrl', () => {
  it('drops the cache-busting stamp HA adds to the resource', () => {
    expect(bundleUrl('http://ha.local:8123/local/community/slate/slate.js?v=1431866309-v0.1.0-alpha.4')).toBe(
      'http://ha.local:8123/local/community/slate/slate.js',
    );
  });
});

describe('shouldReload', () => {
  it('reloads when a different version is installed', () => {
    expect(shouldReload('0.1.0-alpha.5', '0.1.0-alpha.6', null)).toBe(true);
    expect(shouldReload('0.1.0-alpha.5', '0.1.0-alpha.5', null)).toBe(false);
  });

  it('does not reload again for a version it already reloaded for', () => {
    expect(shouldReload('0.1.0-alpha.5', '0.1.0-alpha.6', '0.1.0-alpha.6')).toBe(false);
    expect(shouldReload('0.1.0-alpha.5', '0.1.0-alpha.7', '0.1.0-alpha.6')).toBe(true);
  });

  it('does nothing when either version is unknown', () => {
    expect(shouldReload('0.1.0-alpha.5', undefined, null)).toBe(false);
    expect(shouldReload(undefined, '0.1.0-alpha.6', null)).toBe(false);
  });
});
