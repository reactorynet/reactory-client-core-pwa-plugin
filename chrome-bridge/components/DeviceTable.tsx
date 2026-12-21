import React from 'react';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import type { ChromeBridgeDevice } from '../types';

export interface DeviceTableProps {
  devices: ChromeBridgeDevice[];
  revokingDeviceId?: string | null;
  onRevoke: (device: ChromeBridgeDevice) => void;
}

/** Short "last seen" text for a device. */
export const lastSeenText = (device: ChromeBridgeDevice): string => {
  if (!device.lastSeenAt) return 'never connected';
  const seen = new Date(device.lastSeenAt).getTime();
  if (!Number.isFinite(seen)) return 'never connected';
  const seconds = Math.max(0, Math.floor((Date.now() - seen) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
};

/**
 * The paired browsers list. Each row shows the device label, the browser /
 * profile it reported at pair time, whether it is connected, and when it was
 * last seen. Revoke opens the confirm dialog owned by the page.
 */
export const DeviceTable: React.FC<DeviceTableProps> = ({ devices, revokingDeviceId, onRevoke }) => {
  if (devices.length === 0) {
    return (
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          Paired browsers
        </Typography>
        <Typography variant="body2" color="text.secondary">
          No browsers paired yet. Use the steps above to pair one.
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" component="h2" gutterBottom>
        Paired browsers
      </Typography>
      <Stack spacing={1} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {devices.map((device) => {
          const details = [device.browser, device.profile].filter(Boolean).join(' · ');
          return (
            <Box
              component="li"
              key={device.deviceId}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                py: 1,
                borderBottom: '1px solid',
                borderColor: 'divider',
                '&:last-child': { borderBottom: 0 },
              }}
            >
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" noWrap>
                  {device.label}
                </Typography>
                <Typography variant="caption" color="text.secondary" component="div" noWrap>
                  {details || device.deviceId}
                </Typography>
              </Box>

              <Chip
                size="small"
                label={device.connected ? 'Connected' : 'Offline'}
                color={device.connected ? 'success' : 'default'}
                variant={device.connected ? 'filled' : 'outlined'}
              />

              <Typography variant="caption" color="text.secondary" sx={{ minWidth: 90, textAlign: 'right' }}>
                {lastSeenText(device)}
              </Typography>

              <Button
                type="button"
                size="small"
                color="error"
                variant="outlined"
                aria-label={`Revoke ${device.label}`}
                disabled={revokingDeviceId === device.deviceId}
                onClick={() => onRevoke(device)}
              >
                Revoke
              </Button>
            </Box>
          );
        })}
      </Stack>
    </Paper>
  );
};

export default DeviceTable;
