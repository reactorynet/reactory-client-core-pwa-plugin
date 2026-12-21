/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { useChromeBridgeDevices } from '../hooks/useChromeBridgeDevices';

const DEV_CONNECTED = {
  deviceId: 'dev-1',
  label: 'Dev Chrome',
  connected: true,
  createdAt: '2026-12-20T10:00:00.000Z',
};
const QA_OFFLINE = { deviceId: 'dev-2', label: 'QA Chrome', connected: false, createdAt: '2026-12-18T10:00:00.000Z' };

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    json: async () => body,
  }) as unknown as Response;

const SDK = {
  API_ROOT: 'http://localhost:4000',
  CLIENT_KEY: 'reactory',
  CLIENT_PUBLIC_KEY: 'pub',
  getAuthToken: () => 'jwt',
};

describe('useChromeBridgeDevices', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  it('loads the devices on mount and counts connected ones', async () => {
    (global as any).fetch = jest.fn(async () =>
      jsonResponse(200, { devices: [DEV_CONNECTED, QA_OFFLINE] }),
    );

    const { result } = renderHook(() => useChromeBridgeDevices(SDK));

    await waitFor(() => expect(result.current.devices).toHaveLength(2));
    expect(result.current.connectedCount).toBe(1);
    expect(result.current.loading).toBe(false);
  });

  it('revokes a device and refreshes the list', async () => {
    let devices = [DEV_CONNECTED, QA_OFFLINE];
    const fetchMock = jest.fn(async (url: string, init: any = {}) => {
      if (String(init?.method).toUpperCase() === 'DELETE') {
        devices = devices.filter((d) => d.deviceId !== 'dev-1');
        return jsonResponse(200, { revoked: true });
      }
      return jsonResponse(200, { devices });
    });
    (global as any).fetch = fetchMock;

    const { result } = renderHook(() => useChromeBridgeDevices(SDK));
    await waitFor(() => expect(result.current.devices).toHaveLength(2));

    let outcome: any;
    await act(async () => {
      outcome = await result.current.revoke('dev-1');
    });

    expect(outcome).toEqual({ ok: true });
    await waitFor(() => expect(result.current.devices).toHaveLength(1));
    expect(result.current.devices[0].deviceId).toBe('dev-2');
  });

  it('a 404 on revoke reports "already removed" and refreshes', async () => {
    (global as any).fetch = jest.fn(async (url: string, init: any = {}) => {
      if (String(init?.method).toUpperCase() === 'DELETE') {
        return jsonResponse(404, { error: 'device not found' });
      }
      return jsonResponse(200, { devices: [] });
    });

    const { result } = renderHook(() => useChromeBridgeDevices(SDK));
    await waitFor(() => expect(result.current.loading).toBe(false));

    let outcome: any;
    await act(async () => {
      outcome = await result.current.revoke('gone');
    });

    expect(outcome).toEqual({ ok: false, message: 'That device was already removed.' });
  });

  it('re-reads the list on an interval while polling is true', async () => {
    const fetchMock = jest.fn(async () => jsonResponse(200, { devices: [DEV_CONNECTED] }));
    (global as any).fetch = fetchMock;

    renderHook(() => useChromeBridgeDevices(SDK, { polling: true }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2), { timeout: 3500 });
  });

  it('reports a load error', async () => {
    (global as any).fetch = jest.fn(async () => jsonResponse(500, { error: 'boom' }));

    const { result } = renderHook(() => useChromeBridgeDevices(SDK));

    await waitFor(() => expect(result.current.error).toBe('boom'));
  });
});
