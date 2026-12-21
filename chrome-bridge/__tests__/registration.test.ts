/**
 * @jest-environment jsdom
 *
 * Registry contract for the two Chrome Browser Bridge pages.
 */
import { components, sessionPath, CHROME_BRIDGE_PATH } from '../index';

describe('chrome-bridge component registry', () => {
  it('registers the two pages with the FQNs the routes point at', () => {
    const byFqn = Object.fromEntries(
      components.map((entry: any) => [`${entry.nameSpace}.${entry.name}@${entry.version}`, entry]),
    );

    expect(byFqn['core.ChromeBridgePage@1.0.0']).toBeDefined();
    expect(byFqn['core.ChromeBridgeSessionPage@1.0.0']).toBeDefined();
    expect(byFqn['core.ChromeBridgePage@1.0.0'].component).toBeDefined();
    expect(byFqn['core.ChromeBridgeSessionPage@1.0.0'].component).toBeDefined();
  });

  it('is visible to ADMIN, DEVELOPER and CHROME_USER', () => {
    for (const entry of components as any[]) {
      expect(entry.roles).toEqual(expect.arrayContaining(['ADMIN', 'DEVELOPER', 'CHROME_USER']));
    }
  });

  it('sessionPath encodes the session id and optional tab', () => {
    expect(CHROME_BRIDGE_PATH).toBe('/reactor/chrome');
    expect(sessionPath('abc')).toBe('/reactor/chrome/abc');
    expect(sessionPath('a/b', 'tabs')).toBe('/reactor/chrome/a%2Fb?tab=tabs');
  });
});
