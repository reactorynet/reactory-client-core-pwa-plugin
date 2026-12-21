/**
 * Client-side paths for the Chrome Browser Bridge pages.
 *
 * The routes are registered in the app config next to `/reactor/chat`:
 *   /reactor/chrome                       → core.ChromeBridgePage@1.0.0
 *   /reactor/chrome/:sessionId            → core.ChromeBridgeSessionPage@1.0.0
 */
export const CHROME_BRIDGE_PATH = '/reactor/chrome';

/** Overview / connections list page. */
export const chromeBridgePath = (): string => CHROME_BRIDGE_PATH;

/** Session page for one open lease, optionally on a tab. */
export const sessionPath = (sessionId: string, tab?: string): string => {
  const base = `${CHROME_BRIDGE_PATH}/${encodeURIComponent(sessionId)}`;
  return tab ? `${base}?tab=${encodeURIComponent(tab)}` : base;
};
