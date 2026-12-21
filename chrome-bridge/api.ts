import type {
  ChromeBridgeDevice,
  ChromeBridgeInfo,
  ChromeBridgeLease,
  PairingCodeResponse,
} from './types';

/**
 * REST client for the Chrome Browser Bridge pairing routes.
 *
 * The server side is `ChromeBridgeMiddleware` (reactory-reactor):
 *
 *   POST   /reactor-chrome/bridge/pairing-code        (JWT) → { code, expiresAt }
 *   GET    /reactor-chrome/bridge/devices             (JWT) → { devices }
 *   DELETE /reactor-chrome/bridge/devices/:deviceId   (JWT) → { revoked: true }
 *   GET    /reactor-chrome/bridge/sessions            (JWT) → { sessions }
 *   GET    /reactor-chrome/bridge/info                (JWT) → { extensionUrl, serverUrl }
 *
 * Every call except `POST /pair` (which the extension makes) carries the user's
 * JWT, so the routes are scoped to the signed-in user.
 */

/** An error response from the bridge routes: `{ error, code }` with an HTTP status. */
export class ChromeBridgeApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ChromeBridgeApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Remove trailing '/' without a regular expression.
 *
 * `value.replace(/\/+$/, '')` is quadratic on a long run of slashes that is not
 * at the end (the engine retries from every starting position) — CodeQL
 * js/polynomial-redos. Walk back over the run instead.
 */
export const trimTrailingSlashes = (value: string): string => {
  let end = value.length;
  while (end > 0 && value.charCodeAt(end - 1) === 47 /* '/' */) end -= 1;
  return value.slice(0, end);
};

/** Absolute URL of a bridge route, tolerant of a trailing slash on API_ROOT. */
export const bridgeBase = (reactory: any): string =>
  `${trimTrailingSlashes(String(reactory?.API_ROOT || ''))}/reactor-chrome/bridge`;

const bridgeHeaders = (reactory: any): Record<string, string> => {
  const token = typeof reactory?.getAuthToken === 'function' ? reactory.getAuthToken() : null;
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'x-client-key': reactory?.CLIENT_KEY ?? '',
    'x-client-public-key': reactory?.CLIENT_PUBLIC_KEY ?? '',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function request<T>(reactory: any, method: string, path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${bridgeBase(reactory)}${path}`, {
      method,
      headers: bridgeHeaders(reactory),
    });
  } catch (error: any) {
    throw new ChromeBridgeApiError(0, `Cannot reach the server (${error?.message || 'network error'}).`);
  }

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const message =
      body?.error || response.statusText || `Request failed (${response.status}).`;
    throw new ChromeBridgeApiError(response.status, message, body?.code);
  }

  return body as T;
}

/** Mint a single-use 6-digit pairing code for the signed-in user. */
export const issuePairingCode = (reactory: any): Promise<PairingCodeResponse> =>
  request<PairingCodeResponse>(reactory, 'POST', '/pairing-code');

/** The user's paired Chrome devices, with connection state. */
export const listDevices = async (reactory: any): Promise<ChromeBridgeDevice[]> => {
  const result = await request<{ devices?: ChromeBridgeDevice[] }>(reactory, 'GET', '/devices');
  return Array.isArray(result?.devices) ? result.devices : [];
};

/** Revoke a paired device (its token is invalidated and a live connection closed). */
export const revokeDevice = (reactory: any, deviceId: string): Promise<{ revoked: boolean }> =>
  request<{ revoked: boolean }>(reactory, 'DELETE', `/devices/${encodeURIComponent(deviceId)}`);

/** The user's open browser bridge sessions (leases). */
export const listSessions = async (reactory: any): Promise<ChromeBridgeLease[]> => {
  const result = await request<{ sessions?: ChromeBridgeLease[] }>(reactory, 'GET', '/sessions');
  return Array.isArray(result?.sessions) ? result.sessions : [];
};

/** Server-supplied pairing info: the extension install link and the API root. */
export const getBridgeInfo = (reactory: any): Promise<ChromeBridgeInfo> =>
  request<ChromeBridgeInfo>(reactory, 'GET', '/info');

/** Map an error from the pairing-code call to the message the page shows. */
export const pairingErrorMessage = (error: unknown): string => {
  if (error instanceof ChromeBridgeApiError) {
    if (error.status === 401) return 'Your session has expired. Sign in again.';
    if (error.status === 429) return 'Too many attempts. Try again in a minute.';
    return error.message;
  }
  return (error as Error)?.message || 'Could not generate a pairing code.';
};
