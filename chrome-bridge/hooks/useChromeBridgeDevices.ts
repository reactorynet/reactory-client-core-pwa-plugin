import { useCallback, useEffect, useRef, useState } from 'react';
import { ChromeBridgeApiError, listDevices, revokeDevice } from '../api';
import type { ChromeBridgeDevice } from '../types';

export interface UseChromeBridgeDevicesOptions {
  /** Re-fetch every 2 s while true (used while a pairing code is live). */
  polling?: boolean;
}

export interface UseChromeBridgeDevicesResult {
  devices: ChromeBridgeDevice[];
  loading: boolean;
  error: string | null;
  connectedCount: number;
  /** Re-read the device list. */
  reload: () => Promise<void>;
  /** Revoke a device, then refresh the list. */
  revoke: (deviceId: string) => Promise<{ ok: boolean; message?: string }>;
  /** Id of the device currently being revoked (for a per-row spinner). */
  revokingDeviceId: string | null;
}

/**
 * Loads the user's paired Chrome devices and revokes one on request.
 *
 * A request sequence number means a slow first response can never overwrite a
 * newer one (the same guard `useSqlConnections` uses). `polling` drives the
 * 2-second re-read while a pairing code is waiting for the browser to pair.
 */
export const useChromeBridgeDevices = (
  reactory: any,
  options: UseChromeBridgeDevicesOptions = {},
): UseChromeBridgeDevicesResult => {
  const { polling = false } = options;

  const [devices, setDevices] = useState<ChromeBridgeDevice[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [revokingDeviceId, setRevokingDeviceId] = useState<string | null>(null);

  const mountedRef = useRef<boolean>(true);
  const sequenceRef = useRef<number>(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(
    async (silent = false) => {
      if (!reactory || typeof fetch !== 'function') return;

      const sequence = sequenceRef.current + 1;
      sequenceRef.current = sequence;

      if (!silent) {
        setLoading(true);
        setError(null);
      }

      try {
        const list = await listDevices(reactory);
        if (sequenceRef.current !== sequence || mountedRef.current === false) return;
        setDevices(list);
        if (silent) setError(null);
      } catch (err: any) {
        if (sequenceRef.current !== sequence || mountedRef.current === false) return;
        if (!silent) setError(err?.message || 'Failed to load Chrome devices.');
      } finally {
        if (sequenceRef.current === sequence && mountedRef.current !== false && !silent) {
          setLoading(false);
        }
      }
    },
    [reactory],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!polling) return undefined;
    const timer = setInterval(() => {
      void load(true);
    }, 2000);
    return () => clearInterval(timer);
  }, [polling, load]);

  const revoke = useCallback(
    async (deviceId: string): Promise<{ ok: boolean; message?: string }> => {
      setRevokingDeviceId(deviceId);
      try {
        await revokeDevice(reactory, deviceId);
        await load();
        return { ok: true };
      } catch (err: any) {
        if (err instanceof ChromeBridgeApiError && err.status === 404) {
          await load();
          return { ok: false, message: 'That device was already removed.' };
        }
        return { ok: false, message: err?.message || 'Could not revoke the device.' };
      } finally {
        if (mountedRef.current !== false) setRevokingDeviceId(null);
      }
    },
    [reactory, load],
  );

  return {
    devices,
    loading,
    error,
    connectedCount: devices.filter((device) => device.connected).length,
    reload: () => load(),
    revoke,
    revokingDeviceId,
  };
};

export default useChromeBridgeDevices;
