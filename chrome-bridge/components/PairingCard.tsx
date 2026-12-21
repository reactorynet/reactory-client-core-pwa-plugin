import React, { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Link,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import type { ChromeBridgeDevice, ChromeBridgeInfo } from '../types';
import type { UsePairingCodeResult } from '../hooks/usePairingCode';

export interface PairingCardProps {
  pairing: UsePairingCodeResult;
  info: ChromeBridgeInfo;
  /** Set when a new device connected while a code was live. */
  pairedDevice?: ChromeBridgeDevice | null;
  /** Dismiss the success message. */
  onDismissPaired?: () => void;
}

/** 6 digits as `048 219` — easier to read out loud. */
export const formatPairingCode = (code: string): string => {
  const digits = String(code || '').replace(/\D/g, '');
  if (digits.length !== 6) return digits;
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
};

export const formatCountdown = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
};

const step = (n: number, children: React.ReactNode) => (
  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
    <Box
      sx={{
        width: 24,
        height: 24,
        borderRadius: '50%',
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        fontWeight: 600,
        flexShrink: 0,
      }}
      aria-hidden
    >
      {n}
    </Box>
    <Typography variant="body2" sx={{ pt: '2px' }}>
      {children}
    </Typography>
  </Stack>
);

/**
 * "Connect a Browser" card: the three steps, the pairing code and its countdown.
 *
 * Nothing is issued until the user asks. While a code is displayed, the page
 * polls the device list (the parent owns that flag) and this card shows the
 * success message when a new connected device appears.
 */
export const PairingCard: React.FC<PairingCardProps> = ({ pairing, info, pairedDevice, onDismissPaired }) => {
  const [copied, setCopied] = useState(false);

  const code = pairing.code || '';
  const displayCode = useMemo(() => formatPairingCode(code), [code]);
  const isCodeVisible = pairing.state === 'code' || pairing.state === 'expired';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" component="h2" gutterBottom>
        Connect a browser
      </Typography>

      <Stack spacing={1.5} sx={{ mb: 2 }}>
        {step(1, 'Use a dedicated Chrome profile — never your everyday profile.')}
        {step(
          2,
          info.extensionUrl ? (
            <>
              Install the Reactory Browser Bridge extension{' '}
              <Link href={info.extensionUrl} target="_blank" rel="noopener noreferrer">
                (install link)
              </Link>
              .
            </>
          ) : (
            <>Ask your administrator for the Reactory Browser Bridge extension install link.</>
          ),
        )}
        {step(
          3,
          'Generate a code and enter it in the Reactory Browser Bridge popup in Chrome. Codes are single-use and expire after 5 minutes.',
        )}
      </Stack>

      {pairedDevice ? (
        <Alert severity="success" sx={{ mb: 2 }} onClose={onDismissPaired}>
          Paired: {pairedDevice.label} is connected.
        </Alert>
      ) : null}

      {pairing.state === 'error' ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {pairing.error}
        </Alert>
      ) : null}

      {!isCodeVisible ? (
        <Box>
          <Button
            type="button"
            variant="contained"
            onClick={() => void pairing.issue()}
            disabled={pairing.state === 'issuing'}
            startIcon={pairing.state === 'issuing' ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            Generate pairing code
          </Button>
        </Box>
      ) : (
        <Box>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
          >
            <Box
              component="output"
              aria-label="Pairing code"
              sx={{
                fontFamily: 'monospace',
                fontSize: 34,
                letterSpacing: 4,
                px: 2,
                py: 1,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'action.hover',
                userSelect: 'all',
              }}
            >
              {displayCode || '••••••'}
            </Box>
            <Stack spacing={0.5}>
              <Typography variant="body2" color={pairing.state === 'expired' ? 'error.main' : 'text.secondary'}>
                {pairing.state === 'expired'
                  ? 'Code expired. Generate a new one.'
                  : `expires in ${formatCountdown(pairing.secondsLeft)}`}
              </Typography>
              {pairing.state === 'code' ? (
                <Stack direction="row" spacing={1}>
                  <Button type="button" size="small" variant="outlined" onClick={() => void copy()}>
                    {copied ? 'Copied' : 'Copy code'}
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    onClick={() => void pairing.issue()}
                  >
                    New code
                  </Button>
                </Stack>
              ) : (
                <Button
                  type="button"
                  size="small"
                  variant="contained"
                  onClick={() => void pairing.issue()}
                >
                  Generate new code
                </Button>
              )}
            </Stack>
          </Stack>

          {pairing.state === 'code' ? (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }} aria-live="polite">
              Waiting for a browser to pair…
            </Typography>
          ) : null}

        </Box>
      )}

      {info.serverUrl ? (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1.5 }}>
          If the extension asks for the server URL, use {info.serverUrl}.
        </Typography>
      ) : null}
    </Paper>
  );
};

export default PairingCard;
