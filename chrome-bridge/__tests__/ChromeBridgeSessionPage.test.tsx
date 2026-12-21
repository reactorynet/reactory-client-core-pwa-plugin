/**
 * @jest-environment jsdom
 *
 * `core.ChromeBridgeSessionPage@1.0.0` — one open Chrome browser bridge session.
 */
import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('@reactory/client-core/api', () => ({
  useReactory: () => undefined,
}));

import ChromeBridgeSessionPage, { normalizeTab } from '../ChromeBridgeSessionPage';

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    json: async () => body,
  }) as unknown as Response;

const SESSION = {
  sessionId: '9f2c1e4a-1111-2222-3333-444455556666',
  deviceId: 'dev-1',
  chatSessionId: 'chat-7',
  createdAt: '2026-12-21T04:00:00.000Z',
  lastUsedAt: '2026-12-21T04:05:00.000Z',
  attachedTabs: [42, 43],
};

const DEVICE = { deviceId: 'dev-1', label: 'Dev Chrome', connected: true, createdAt: '2026-12-20T10:00:00.000Z' };

function installFetch(sessions: any[]) {
  (global as any).fetch = jest.fn(async (url: string) => {
    if (url.endsWith('/sessions')) return jsonResponse(200, { sessions });
    if (url.endsWith('/devices')) return jsonResponse(200, { devices: [DEVICE] });
    if (url.endsWith('/info')) return jsonResponse(200, { extensionUrl: '', serverUrl: '' });
    return jsonResponse(404, { error: 'not found' });
  });
}

const makeReactory = () => ({
  API_ROOT: 'http://localhost:4000',
  CLIENT_KEY: 'reactory',
  CLIENT_PUBLIC_KEY: 'pub',
  getAuthToken: () => 'jwt-token-123',
  goto: jest.fn(),
});

describe('ChromeBridgeSessionPage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    cleanup();
    jest.clearAllMocks();
  });

  it('normalizeTab falls back to overview for unknown or missing tabs', () => {
    expect(normalizeTab('tabs')).toBe('tabs');
    expect(normalizeTab('CONSOLE')).toBe('console');
    expect(normalizeTab(undefined)).toBe('overview');
    expect(normalizeTab('bogus')).toBe('overview');
  });

  it('reports a session that is not open and offers the way back', async () => {
    installFetch([]);
    const reactory = makeReactory();

    render(<ChromeBridgeSessionPage sessionId="gone" reactory={reactory} />);

    expect(await screen.findByText(/This session is not open/i)).toBeInTheDocument();

    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: /Back to Chrome sessions/i }));
    });
    expect(reactory.goto).toHaveBeenCalledWith('/reactor/chrome');
  });

  it('renders the overview for an open session', async () => {
    installFetch([SESSION]);

    render(<ChromeBridgeSessionPage sessionId={SESSION.sessionId} reactory={makeReactory()} />);

    expect(await screen.findByText(/Session/i, { selector: 'h1' })).toBeInTheDocument();
    expect(screen.getByText('Dev Chrome (dev-1)')).toBeInTheDocument();
    expect(screen.getByText('chat-7')).toBeInTheDocument();
    expect(screen.getByText('open')).toBeInTheDocument();
  });

  it('switching tab navigates with ?tab=', async () => {
    installFetch([SESSION]);
    const reactory = makeReactory();

    render(<ChromeBridgeSessionPage sessionId={SESSION.sessionId} reactory={reactory} />);
    await screen.findByText(/Session/i, { selector: 'h1' });

    await act(async () => {
      await userEvent.click(screen.getByRole('tab', { name: 'Tabs' }));
    });
    expect(reactory.goto).toHaveBeenCalledWith(
      `/reactor/chrome/${encodeURIComponent(SESSION.sessionId)}?tab=tabs`,
    );
  });

  it('the tabs view lists attached tabs', async () => {
    installFetch([SESSION]);

    render(
      <ChromeBridgeSessionPage
        sessionId={SESSION.sessionId}
        query={{ tab: 'tabs' }}
        reactory={makeReactory()}
      />,
    );

    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(screen.getByText('43')).toBeInTheDocument();
  });

  it('the tabs view says when no tabs are attached', async () => {
    installFetch([{ ...SESSION, attachedTabs: [] }]);

    render(
      <ChromeBridgeSessionPage
        sessionId={SESSION.sessionId}
        query={{ tab: 'tabs' }}
        reactory={makeReactory()}
      />,
    );

    expect(await screen.findByText(/No attached tabs reported/i)).toBeInTheDocument();
  });

  it('console and network are explicit placeholders', async () => {
    installFetch([SESSION]);

    render(
      <ChromeBridgeSessionPage
        sessionId={SESSION.sessionId}
        query={{ tab: 'console' }}
        reactory={makeReactory()}
      />,
    );

    expect(await screen.findByText(/Console capture/i)).toBeInTheDocument();
    expect(screen.getByText(/available in a later phase/i)).toBeInTheDocument();
  });
});
