import React from 'react';
import { Button, Paper, Stack, Typography } from '@mui/material';
import type { ChromeBridgeDevice, ChromeBridgeLease } from '../types';
import { sessionPath } from '../routes';

export interface SessionListProps {
  sessions: ChromeBridgeLease[];
  devices: ChromeBridgeDevice[];
  /** Navigate to the session page. */
  onOpen: (sessionId: string) => void;
}

/** "2 min ago" for a lease timestamp. */
const ago = (iso: string): string => {
  const at = new Date(iso).getTime();
  if (!Number.isFinite(at)) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - at) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
};

/**
 * The open browser bridge sessions (leases), read-only. Each row opens the
 * session page at /reactor/chrome/:sessionId. Hidden when there are none.
 */
export const SessionList: React.FC<SessionListProps> = ({ sessions, devices, onOpen }) => {
  if (!sessions.length) return null;

  const labelFor = (deviceId: string): string =>
    devices.find((d) => d.deviceId === deviceId)?.label || deviceId.slice(0, 8);

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" component="h2" gutterBottom>
        Active agent sessions
      </Typography>
      <Stack spacing={1} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {sessions.map((session) => (
          <Stack
            key={session.sessionId}
            component="li"
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{
              alignItems: { xs: 'flex-start', sm: 'center' },
              py: 0.75,
              borderBottom: '1px solid',
              borderColor: 'divider',
              '&:last-child': { borderBottom: 0 },
            }}
          >
            <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0 }} noWrap>
              <strong>{labelFor(session.deviceId)}</strong> · session <code>{session.sessionId.slice(0, 8)}</code> ·
              started {ago(session.createdAt)} · last used {ago(session.lastUsedAt)}
            </Typography>
            <Button type="button" size="small" variant="outlined" onClick={() => onOpen(session.sessionId)}>
              Open session
            </Button>
          </Stack>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
        Close a session from a chat with <code>chrome_close_session</code>.
      </Typography>
    </Paper>
  );
};

export default SessionList;
