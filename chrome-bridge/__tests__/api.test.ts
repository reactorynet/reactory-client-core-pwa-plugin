/**
 * @jest-environment jsdom
 */
import {
  ChromeBridgeApiError,
  bridgeBase,
  getBridgeInfo,
  issuePairingCode,
  listDevices,
  listSessions,
  pairingErrorMessage,
  revokeDevice,
} from '../api';

const SDK = {
  API_ROOT: 'http://localhost:4000',
  CLIENT_KEY: 'reactory',
  CLIENT_PUBLIC_KEY: 'reactory-local-public-key',
  getAuthToken: () => 'jwt-token-123',
};

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    json: async () => body,
  }) as unknown as Response;

const mockFetch = (response: Response) => {
  const fn = jest.fn(async () => response);
  (global as any).fetch = fn;
  return fn;
};

describe('chrome bridge api', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  it('bridgeBase tolerates a trailing slash on API_ROOT', () => {
    expect(bridgeBase(SDK)).toBe('http://localhost:4000/reactor-chrome/bridge');
    expect(bridgeBase({ ...SDK, API_ROOT: 'https://apex.reactory.net///' })).toBe(
      'https://apex.reactory.net/reactor-chrome/bridge',
    );
  });

  it('sends the JWT and the tenant headers on every call', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { devices: [] }));
    await listDevices(SDK);

    const [url, init] = fetchMock.mock.calls[0] as any[];
    expect(url).toBe('http://localhost:4000/reactor-chrome/bridge/devices');
    expect(init.method).toBe('GET');
    expect(init.headers.Authorization).toBe('Bearer jwt-token-123');
    expect(init.headers['x-client-key']).toBe('reactory');
    expect(init.headers['x-client-public-key']).toBe('reactory-local-public-key');
  });

  it('issuePairingCode POSTs /pairing-code and returns the code', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { code: '048219', expiresAt: '2026-12-21T05:00:00.000Z' }));
    const result = await issuePairingCode(SDK);

    expect(result.code).toBe('048219');
    expect((fetchMock.mock.calls[0] as any[])[1].method).toBe('POST');
    expect((fetchMock.mock.calls[0] as any[])[0]).toBe(
      'http://localhost:4000/reactor-chrome/bridge/pairing-code',
    );
  });

  it('listDevices/listSessions unwrap the collection', async () => {
    mockFetch(jsonResponse(200, { devices: [{ deviceId: 'd1', label: 'Dev', connected: true }] }));
    await expect(listDevices(SDK)).resolves.toHaveLength(1);

    mockFetch(jsonResponse(200, { sessions: [{ sessionId: 's1', deviceId: 'd1' }] }));
    await expect(listSessions(SDK)).resolves.toHaveLength(1);
  });

  it('treats a missing collection as empty', async () => {
    mockFetch(jsonResponse(200, {}));
    await expect(listDevices(SDK)).resolves.toEqual([]);
    await expect(listSessions(SDK)).resolves.toEqual([]);
  });

  it('revokeDevice DELETEs the encoded device id', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { revoked: true }));
    await revokeDevice(SDK, 'dev/one');

    const [url, init] = fetchMock.mock.calls[0] as any[];
    expect(url).toBe('http://localhost:4000/reactor-chrome/bridge/devices/dev%2Fone');
    expect(init.method).toBe('DELETE');
  });

  it('getBridgeInfo GETs /info', async () => {
    const fetchMock = mockFetch(
      jsonResponse(200, { extensionUrl: 'https://chrome.example/bridge', serverUrl: 'https://apex.reactory.net' }),
    );
    const info = await getBridgeInfo(SDK);

    expect(info.extensionUrl).toBe('https://chrome.example/bridge');
    expect(info.serverUrl).toBe('https://apex.reactory.net');
    expect((fetchMock.mock.calls[0] as any[])[0]).toBe('http://localhost:4000/reactor-chrome/bridge/info');
  });

  it('turns { error, code } into a ChromeBridgeApiError carrying the status', async () => {
    mockFetch(jsonResponse(409, { error: 'a Chrome session is already open', code: 'POLICY_BLOCKED' }));

    await expect(issuePairingCode(SDK)).rejects.toMatchObject({
      name: 'ChromeBridgeApiError',
      status: 409,
      code: 'POLICY_BLOCKED',
      message: 'a Chrome session is already open',
    });
    await expect(issuePairingCode(SDK)).rejects.toBeInstanceOf(ChromeBridgeApiError);
  });

  it('a network failure becomes a ChromeBridgeApiError with status 0', async () => {
    (global as any).fetch = jest.fn(async () => {
      throw new Error('Failed to fetch');
    });

    await expect(listDevices(SDK)).rejects.toMatchObject({ status: 0 });
  });

  it('maps the pairing-code errors to the messages the page shows', async () => {
    expect(pairingErrorMessage(new ChromeBridgeApiError(401, 'authentication required'))).toBe(
      'Your session has expired. Sign in again.',
    );
    expect(pairingErrorMessage(new ChromeBridgeApiError(429, 'too many pairing attempts'))).toBe(
      'Too many attempts. Try again in a minute.',
    );
    expect(pairingErrorMessage(new ChromeBridgeApiError(500, 'boom'))).toBe('boom');
  });
});
