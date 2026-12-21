import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Container, Paper, Stack, Typography } from '@mui/material';
import { useReactory } from '@reactory/client-core/api';

import { listSessions } from './api';
import { useChromeBridgeDevices } from './hooks/useChromeBridgeDevices';
import { useChromeBridgeInfo } from './hooks/useChromeBridgeInfo';
import { usePairingCode } from './hooks/usePairingCode';
import { PairingCard } from './components/PairingCard';
import { DeviceTable } from './components/DeviceTable';
import { RevokeDeviceDialog } from './components/RevokeDeviceDialog';
import { SessionList } from './components/SessionList';
import { sessionPath } from './routes';
import type { ChromeBridgeDevice, ChromeBridgeLease } from './types';

export interface ChromeBridgePageProps {
  /** Injected when the host wraps the component with the API. */
  reactory?: any;
}

/**
 * `core.ChromeBridgePage@1.0.0` — the Chrome Browser Bridge overview
 * (`/reactor/chrome`).
 *
 * Sections:
 *   - header with the connected / paired counts
 *   - the dedicated-profile + debugger-bar notice
 *   - "Connect a browser": the three steps and the single-use pairing code
 *   - the paired browsers list with Revoke (confirm dialog)
 *   - the open agent sessions (read-only; each row opens the session page)
 *
 * Nothing is issued until the user clicks "Generate pairing code". While a code
 * is live the device list is re-read every 2 s; when a device that was not
 * connected at issue time comes up connected, the card shows the success
 * message and the code is cleared.
 */
export const ChromeBridgePage: React.FC<ChromeBridgePageProps> = ({ reactory: propReactory }) => {
  const hookReactory = useReactory();
  const reactory = propReactory || hookReactory;

  const pairing = usePairingCode(reactory);
  const { devices, loading, error, connectedCount, reload, revoke, revokingDeviceId } = useChromeBridgeDevices(
    reactory,
    { polling: pairing.state === 'code' },
  );
  const { info } = useChromeBridgeInfo(reactory);

  const [pairedDevice, setPairedDevice] = useState<ChromeBridgeDevice | null>(null);
  const [deviceToRevoke, setDeviceToRevoke] = useState<ChromeBridgeDevice | null>(null);
  const [sessions, setSessions] = useState<ChromeBridgeLease[]>([]);

  /** deviceId → connected, captured when the code was issued. */
  const baselineRef = useRef<Map<string, boolean> | null>(null);

  // Detect the pairing: a device connected now that was not connected when the
  // code was issued (covers both a new row and a re-paired offline device).
  useEffect(() => {
    if (pairing.state !== 'code') {
      baselineRef.current = null;
      return;
    }
    if (!baselineRef.current) {
      baselineRef.current = new Map(devices.map((d) => [d.deviceId, d.connected]));
      return;
    }
    const newlyConnected = devices.find(
      (d) => d.connected && baselineRef.current!.get(d.deviceId) !== true,
    );
    if (newlyConnected) {
      setPairedDevice(newlyConnected);
      pairing.reset();
    }
  }, [devices, pairing]);

  // Sessions are shown read-only; re-read when the device list changes so a
  // revoke/removal is reflected in the labels.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await listSessions(reactory);
        if (!cancelled) setSessions(list);
      } catch {
        if (!cancelled) setSessions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reactory, devices.length]);

  const connectedChip = useMemo(
    () => (
      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
        <Chip size="small" color={connectedCount > 0 ? 'success' : 'default'} label={`${connectedCount} connected`} />
        <Chip size="small" variant="outlined" label={`${devices.length} paired`} />
      </Stack>
    ),
    [connectedCount, devices.length],
  );

  const confirmRevoke = async () => {
    if (!deviceToRevoke) return;
    const device = deviceToRevoke;
    const result = await revoke(device.deviceId);
    setDeviceToRevoke(null);
    if (typeof reactory?.createNotification === 'function') {
      if (result.ok) {
        reactory.createNotification(`Revoked ${device.label}`, { showInAppNotification: true, type: 'success' });
      } else if (result.message) {
        reactory.createNotification(result.message, { showInAppNotification: true, type: 'error' });
      }
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack spacing={2}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h5" component="h1">
            Chrome Browser Bridge
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Let Reactory agents drive a Chrome browser you pair here.
          </Typography>
          {connectedChip}
        </Paper>

        <Alert severity="info">
          Only pair a dedicated Chrome profile (e.g. &ldquo;Reactory Agent&rdquo;). While the agent has a tab
          attached, Chrome shows a bar saying the extension is debugging this browser.
        </Alert>

        <PairingCard
          pairing={pairing}
          info={info}
          pairedDevice={pairedDevice}
          onDismissPaired={() => setPairedDevice(null)}
        />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} aria-label="Loading Chrome devices" />
          </Box>
        ) : null}

        {error ? (
          <Alert
            severity="error"
            action={
              <Button type="button" size="small" color="inherit" onClick={() => void reload()}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        ) : null}

        <DeviceTable devices={devices} revokingDeviceId={revokingDeviceId} onRevoke={setDeviceToRevoke} />

        <SessionList
          sessions={sessions}
          devices={devices}
          onOpen={(sessionId) => {
            if (typeof reactory?.goto === 'function') reactory.goto(sessionPath(sessionId));
          }}
        />

        <RevokeDeviceDialog
          device={deviceToRevoke}
          busy={Boolean(deviceToRevoke && revokingDeviceId === deviceToRevoke.deviceId)}
          onCancel={() => setDeviceToRevoke(null)}
          onConfirm={() => void confirmRevoke()}
        />
      </Stack>
    </Container>
  );
};

export default ChromeBridgePage;
