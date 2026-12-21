import React from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import type { ChromeBridgeDevice } from '../types';

export interface RevokeDeviceDialogProps {
  device: ChromeBridgeDevice | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Confirm dialog for revoking a paired browser. Revoking is destructive: the
 * device token is invalidated and a live connection is closed immediately.
 */
export const RevokeDeviceDialog: React.FC<RevokeDeviceDialogProps> = ({ device, busy, onCancel, onConfirm }) => (
  <Dialog open={Boolean(device)} onClose={busy ? undefined : onCancel} aria-labelledby="revoke-device-title">
    <DialogTitle id="revoke-device-title">Revoke {device?.label || 'device'}?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        Its token is invalidated and the browser disconnects immediately. You can pair it again with a
        new code.
      </DialogContentText>
    </DialogContent>
    <DialogActions>
      <Button type="button" onClick={onCancel} disabled={busy}>
        Cancel
      </Button>
      <Button type="button" color="error" variant="contained" onClick={onConfirm} disabled={busy}>
        {busy ? 'Revoking…' : 'Revoke'}
      </Button>
    </DialogActions>
  </Dialog>
);

export default RevokeDeviceDialog;
