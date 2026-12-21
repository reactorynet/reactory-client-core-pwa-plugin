/**
 * Types for the Chrome Browser Bridge pairing UI.
 *
 * These mirror the server contract in
 * `reactory-express-server/src/modules/reactory-reactor/services/chrome/protocol.ts`
 * and the routes in `middleware/chrome/ChromeBridgeMiddleware.ts`.
 */

export interface ChromeBridgeDevice {
  deviceId: string;
  label: string;
  browser?: string;
  profile?: string;
  connected: boolean;
  createdAt: string;
  lastSeenAt?: string;
}

export interface ChromeBridgeLease {
  sessionId: string;
  userId?: string;
  deviceId: string;
  chatSessionId?: string;
  createdAt: string;
  lastUsedAt: string;
  closedAt?: string;
  /** Tab ids the session has a debugger attached to (when the server includes them). */
  attachedTabs?: number[];
}

export interface ChromeBridgeInfo {
  /** Install link for the Reactory Browser Bridge extension. Empty when not configured. */
  extensionUrl: string;
  /** The API root the extension should be pointed at (it derives the ws URL from it). */
  serverUrl: string;
}

export interface PairingCodeResponse {
  code: string;
  expiresAt: string;
}

export type PairingState = 'idle' | 'issuing' | 'code' | 'expired' | 'error';

export type SessionTab = 'overview' | 'tabs' | 'console' | 'network';
