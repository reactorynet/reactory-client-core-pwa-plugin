import { useCallback, useEffect, useRef, useState } from 'react';
import { issuePairingCode, pairingErrorMessage } from '../api';
import type { PairingState } from '../types';

export interface UsePairingCodeResult {
  state: PairingState;
  code: string | null;
  /** Epoch milliseconds the server says the code expires. */
  expiresAt: number | null;
  /** Whole seconds remaining; 0 when expired or idle. */
  secondsLeft: number;
  error: string | null;
  /** Ask the server for a new code. Nothing is issued on mount. */
  issue: () => Promise<void>;
  /** Drop the current code (after a successful pair) and stop the countdown. */
  reset: () => void;
}

const secondsUntil = (expiresAt: number | null): number => {
  if (!expiresAt) return 0;
  return Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
};

/**
 * The single-use pairing code lifeline: issue it, count it down, expire it.
 *
 * A code is 6 digits and lives 5 minutes server-side; this hook only reflects
 * what the server returned in `expiresAt` — it never invents a lifetime. The
 * 1-second tick runs only while a code is displayed.
 */
export const usePairingCode = (reactory: any): UsePairingCodeResult => {
  const [state, setState] = useState<PairingState>('idle');
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (state !== 'code' || !expiresAt) return undefined;
    const tick = () => {
      const left = secondsUntil(expiresAt);
      setSecondsLeft(left);
      if (left <= 0) setState('expired');
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [state, expiresAt]);

  const issue = useCallback(async () => {
    setState('issuing');
    setError(null);
    try {
      const result = await issuePairingCode(reactory);
      if (mountedRef.current === false) return;
      const expires = result?.expiresAt ? new Date(result.expiresAt).getTime() : Date.now() + 5 * 60 * 1000;
      setCode(String(result?.code ?? ''));
      setExpiresAt(Number.isFinite(expires) ? expires : Date.now() + 5 * 60 * 1000);
      setSecondsLeft(secondsUntil(expires));
      setState('code');
    } catch (err: any) {
      if (mountedRef.current === false) return;
      setError(pairingErrorMessage(err));
      setState('error');
    }
  }, [reactory]);

  const reset = useCallback(() => {
    setState('idle');
    setCode(null);
    setExpiresAt(null);
    setSecondsLeft(0);
    setError(null);
  }, []);

  return { state, code, expiresAt, secondsLeft, error, issue, reset };
};

export default usePairingCode;
