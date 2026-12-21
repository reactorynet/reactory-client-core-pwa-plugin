/**
 * @jest-environment jsdom
 *
 * `core.ChromeBridgePage@1.0.0` — the Chrome Browser Bridge overview.
 *
 * The page is driven by fetch (the REST helper), so the tests route by URL
 * like the server would.
 */
import React from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('@reactory/client-core/api', () => ({
  useReactory: () => undefined,
}));

import ChromeBridgePage from '../ChromeBridgePage';
import type { ChromeBridgeDevice, ChromeBridgeLease } from '../types';

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    json: async () => body,
  }) as unknown as Response;

interface FetchState {
  devices: ChromeBridgeDevice[];
  sessions: ChromeBridgeLease[];
  info: { extensionUrl: string; serverUrl: string };
  deleted: string[];
}

const DEV_CONNECTED: ChromeBridgeDevice = {
  deviceId: 'dev-1',
  label: 'Dev Chrome',
  browser: 'Chrome/159',
  profile: 'Reactory Agent',
  connected: true,
  createdAt: '2026-12-20T10:00:00.000Z',
  lastSeenAt: new Date().toISOString(),
};

const QA_OFFLINE: ChromeBridgeDevice = {
  deviceId: 'dev-2',
  label: 'QA Chrome',
  browser: 'Chrome/159',
  profile: 'QA',
  connected: false,
  createdAt: '2026-12-18T10:00:00.000Z',
};

const SESSION: ChromeBridgeLease = {
  sessionId: '9f2c1e4a-1111-2222-3333-444455556666',
  deviceId: 'dev-1',
  createdAt: new Date().toISOString(),
  lastUsedAt: new Date().toISOString(),
};

function installFetch(state: FetchState) {
  const fn = jest.fn(async (url: string, init: any = {}) => {
    const method = String(init?.method || 'GET').toUpperCase();
    if (url.endsWith('/pairing-code') && method === 'POST') {
      return jsonResponse(200, {
        code: '048219',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      });
    }
    if (url.endsWith('/info')) return jsonResponse(200, state.info);
    if (url.endsWith('/sessions')) return jsonResponse(200, { sessions: state.sessions });
    if (url.includes('/devices/') && method === 'DELETE') {
      const deviceId = decodeURIComponent(url.split('/devices/')[1]);
      state.deleted.push(deviceId);
      state.devices = state.devices.filter((d) => d.deviceId !== deviceId);
      return jsonResponse(200, { revoked: true });
    }
    if (url.endsWith('/devices')) return jsonResponse(200, { devices: state.devices });
    return jsonResponse(404, { error: 'not found' });
  });
  (global as any).fetch = fn;
  return fn;
}

const makeReactory = () => ({
  API_ROOT: 'http://localhost:4000',
  CLIENT_KEY: 'reactory',
  CLIENT_PUBLIC_KEY: 'reactory-local-public-key',
  getAuthToken: () => 'jwt-token-123',
  goto: jest.fn(),
  createNotification: jest.fn(),
});

describe('ChromeBridgePage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    cleanup();
    jest.clearAllMocks();
  });

  it('renders the empty state when nothing is paired', async () => {
    installFetch({
      devices: [],
      sessions: [],
      info: { extensionUrl: 'https://chrome.example/bridge', serverUrl: 'https://apex.reactory.net' },
      deleted: [],
    });

    render(<ChromeBridgePage reactory={makeReactory()} />);

    expect(await screen.findByText(/No browsers paired yet/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Chrome Browser Bridge/i })).toBeInTheDocument();
    expect(screen.getByText('0 connected')).toBeInTheDocument();
    expect(screen.getByText('0 paired')).toBeInTheDocument();
  });

  it('shows the extension link from the server info and hides it when not configured', async () => {
    installFetch({
      devices: [],
      sessions: [],
      info: { extensionUrl: 'https://chrome.example/bridge', serverUrl: 'https://apex.reactory.net' },
      deleted: [],
    });
    const { unmount } = render(<ChromeBridgePage reactory={makeReactory()} />);

    const link = await screen.findByRole('link', { name: /install link/i });
    expect(link).toHaveAttribute('href', 'https://chrome.example/bridge');
    expect(screen.getByText(/If the extension asks for the server URL/i)).toHaveTextContent(
      'https://apex.reactory.net',
    );

    unmount();
    cleanup();

    installFetch({
      devices: [],
      sessions: [],
      info: { extensionUrl: '', serverUrl: 'https://apex.reactory.net' },
      deleted: [],
    });
    render(<ChromeBridgePage reactory={makeReactory()} />);
    expect(await screen.findByText(/Ask your administrator/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /install link/i })).not.toBeInTheDocument();
  });

  it('generates a pairing code and shows the countdown', async () => {
    installFetch({ devices: [], sessions: [], info: { extensionUrl: '', serverUrl: '' }, deleted: [] });

    render(<ChromeBridgePage reactory={makeReactory()} />);
    await screen.findByText(/No browsers paired yet/i);

    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: /Generate pairing code/i }));
    });

    const code = await screen.findByLabelText('Pairing code');
    expect(code).toHaveTextContent('048 219');
    expect(screen.getByText(/expires in 4:5\d/i)).toBeInTheDocument();
    expect(screen.getByText(/Waiting for a browser to pair/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy code/i })).toBeInTheDocument();
  });

  it('shows the success message when a new connected device appears while a code is live', async () => {
    const state: FetchState = {
      devices: [],
      sessions: [],
      info: { extensionUrl: '', serverUrl: '' },
      deleted: [],
    };
    installFetch(state);

    render(<ChromeBridgePage reactory={makeReactory()} />);
    await screen.findByText(/No browsers paired yet/i);

    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: /Generate pairing code/i }));
    });
    await screen.findByLabelText('Pairing code');

    // The extension paired: the next poll (2 s) sees the connected device.
    state.devices = [DEV_CONNECTED];

    expect(await screen.findByText(/Paired: Dev Chrome is connected/i, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(await screen.findByText('1 connected')).toBeInTheDocument();
    expect(screen.getByText('1 paired')).toBeInTheDocument();
    expect(screen.queryByLabelText('Pairing code')).not.toBeInTheDocument();
  });

  it('shows Connected / Offline per device and Revoke confirms before deleting', async () => {
    const state: FetchState = {
      devices: [DEV_CONNECTED, QA_OFFLINE],
      sessions: [],
      info: { extensionUrl: '', serverUrl: '' },
      deleted: [],
    };
    const fetchMock = installFetch(state);
    const reactory = makeReactory();

    render(<ChromeBridgePage reactory={reactory} />);

    expect(await screen.findByText('Dev Chrome')).toBeInTheDocument();
    expect(screen.getByText('QA Chrome')).toBeInTheDocument();
    expect(screen.getByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('Offline')).toBeInTheDocument();
    expect(screen.getByText('never connected')).toBeInTheDocument();

    // Revoke opens a confirm dialog; nothing is deleted yet.
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Revoke Dev Chrome' }));
    });

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Revoke Dev Chrome\?/i)).toBeInTheDocument();
    expect(state.deleted).toEqual([]);

    await act(async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: /^Revoke$/i }));
    });

    await waitFor(() => expect(state.deleted).toEqual(['dev-1']));
    await waitFor(() => expect(screen.queryByText('Dev Chrome')).not.toBeInTheDocument());
    expect(reactory.createNotification).toHaveBeenCalledWith(
      'Revoked Dev Chrome',
      expect.objectContaining({ type: 'success' }),
    );
    expect(screen.getByText('QA Chrome')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]: any[]) => String(url).includes('/devices/dev-1'))).toBe(true);
  });

  it('lists open sessions and opens a session page on click', async () => {
    const state: FetchState = {
      devices: [DEV_CONNECTED],
      sessions: [SESSION],
      info: { extensionUrl: '', serverUrl: '' },
      deleted: [],
    };
    installFetch(state);
    const reactory = makeReactory();

    render(<ChromeBridgePage reactory={reactory} />);

    expect(await screen.findByText(/Active agent sessions/i)).toBeInTheDocument();

    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: /Open session/i }));
    });

    expect(reactory.goto).toHaveBeenCalledWith(
      `/reactor/chrome/${encodeURIComponent(SESSION.sessionId)}`,
    );
  });
});
