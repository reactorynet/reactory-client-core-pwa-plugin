import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useReactory } from '@reactory/client-core/api';

import { listDevices, listSessions } from './api';
import { sessionPath } from './routes';
import type { ChromeBridgeDevice, ChromeBridgeLease, SessionTab } from './types';

export interface ChromeBridgeSessionPageProps {
  /** Route param (`componentProps: { sessionId: "${route.sessionId}" }`). */
  sessionId?: string;
  /** The router wrapper passes the query object; `tab` selects the view. */
  query?: Record<string, unknown>;
  reactory?: any;
}

const TABS: SessionTab[] = ['overview', 'tabs', 'console', 'network'];

export const normalizeTab = (value: unknown): SessionTab => {
  const candidate = String(value ?? '').toLowerCase();
  return (TABS as string[]).includes(candidate) ? (candidate as SessionTab) : 'overview';
};

const formatDate = (iso?: string): string => {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : String(iso);
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <Box sx={{ display: 'flex', gap: 2, py: 0.5 }}>
    <Typography variant="body2" color="text.secondary" sx={{ minWidth: 140 }}>
      {label}
    </Typography>
    <Typography variant="body2" component="div" sx={{ wordBreak: 'break-all' }}>
      {children}
    </Typography>
  </Box>
);

/**
 * `core.ChromeBridgeSessionPage@1.0.0` — one open browser bridge session
 * (`/reactor/chrome/:sessionId?tab=overview|tabs|console|network`).
 *
 * v1 tabs:
 *   overview  — the lease record (ids, timestamps)
 *   tabs      — attached tab ids (when the server includes `attachedTabs`)
 *   console   — placeholder (needs the server-side CdpSession console buffer)
 *   network   — placeholder
 *
 * The URL shape is stable from day one so a `?tab=console` deep link resolves
 * rather than 404s; the placeholder says what is not there yet.
 */
export const ChromeBridgeSessionPage: React.FC<ChromeBridgeSessionPageProps> = ({
  sessionId,
  query,
  reactory: propReactory,
}) => {
  const hookReactory = useReactory();
  const reactory = propReactory || hookReactory;

  const [sessions, setSessions] = useState<ChromeBridgeLease[]>([]);
  const [devices, setDevices] = useState<ChromeBridgeDevice[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sessionList, deviceList] = await Promise.all([
        listSessions(reactory).catch(() => [] as ChromeBridgeLease[]),
        listDevices(reactory).catch(() => [] as ChromeBridgeDevice[]),
      ]);
      setSessions(sessionList);
      setDevices(deviceList);
    } finally {
      setLoading(false);
    }
  }, [reactory]);

  useEffect(() => {
    void load();
  }, [load]);

  const goTo = (path: string) => {
    if (typeof reactory?.goto === 'function') reactory.goto(path);
  };

  const tab = normalizeTab(query?.tab);
  const session = sessionId ? sessions.find((s) => s.sessionId === sessionId) : undefined;
  const device = session ? devices.find((d) => d.deviceId === session.deviceId) : undefined;

  if (loading && !session) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <LinearProgress />
      </Container>
    );
  }

  if (!session) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" component="h1" gutterBottom>
            Session not open
          </Typography>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This session is not open (it may have expired).
          </Alert>
          <Button type="button" variant="outlined" onClick={() => goTo('/reactor/chrome')}>
            Back to Chrome sessions
          </Button>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack spacing={2}>
        <Paper sx={{ p: 2 }}>
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Button type="button" size="small" variant="text" onClick={() => goTo('/reactor/chrome')}>
              ← Chrome sessions
            </Button>
          </Stack>
          <Typography variant="h5" component="h1" sx={{ mt: 1 }}>
            Session <code>{session.sessionId.slice(0, 8)}</code>
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Chip size="small" color="success" label="open" />
            <Chip size="small" variant="outlined" label={device?.label || session.deviceId.slice(0, 8)} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            started {formatDate(session.createdAt)} · last used {formatDate(session.lastUsedAt)}
          </Typography>
        </Paper>

        <Paper sx={{ p: 0 }}>
          <Tabs
            value={tab}
            onChange={(_event, value: SessionTab) => goTo(sessionPath(session.sessionId, value))}
            aria-label="Session views"
          >
            <Tab value="overview" label="Overview" />
            <Tab value="tabs" label="Tabs" />
            <Tab value="console" label="Console" />
            <Tab value="network" label="Network" />
          </Tabs>
          <Divider />
          <Box sx={{ p: 2 }}>
            {tab === 'overview' ? (
              <Box>
                <Field label="Session id">{session.sessionId}</Field>
                <Field label="Device">{device ? `${device.label} (${device.deviceId})` : session.deviceId}</Field>
                <Field label="Chat session">{session.chatSessionId || '—'}</Field>
                <Field label="Created">{formatDate(session.createdAt)}</Field>
                <Field label="Last used">{formatDate(session.lastUsedAt)}</Field>
                <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                  Close the session from a chat with <code>chrome_close_session</code>.
                </Typography>
              </Box>
            ) : null}

            {tab === 'tabs' ? (
              session.attachedTabs && session.attachedTabs.length > 0 ? (
                <Stack spacing={0.5}>
                  {session.attachedTabs.map((id) => (
                    <Typography key={id} variant="body2">
                      Tab <code>{id}</code> — debugger attached
                    </Typography>
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No attached tabs reported for this session.
                </Typography>
              )
            ) : null}

            {tab === 'console' || tab === 'network' ? (
              <Alert severity="info">
                {tab === 'console' ? 'Console capture' : 'Network capture'} for a session is available in a later
                phase. Use <code>chrome_list_console_messages</code> / <code>chrome_list_network_requests</code>{' '}
                from a chat for now.
              </Alert>
            ) : null}
          </Box>
        </Paper>
      </Stack>
    </Container>
  );
};

export default ChromeBridgeSessionPage;
