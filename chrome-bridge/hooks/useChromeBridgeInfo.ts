import { useCallback, useEffect, useRef, useState } from 'react';
import { getBridgeInfo } from '../api';
import type { ChromeBridgeInfo } from '../types';

export interface UseChromeBridgeInfoResult {
  info: ChromeBridgeInfo;
  /** True while the first read is in flight. */
  loading: boolean;
}

const EMPTY_INFO: ChromeBridgeInfo = { extensionUrl: '', serverUrl: '' };

/**
 * Reads the server-supplied pairing info once per mount:
 * the extension install link (`REACTORY_CHROME_EXTENSION_URL`) and the API root.
 *
 * The page renders nothing it was not given — an empty `extensionUrl` hides the
 * install link instead of inventing one.
 */
export const useChromeBridgeInfo = (reactory: any): UseChromeBridgeInfoResult => {
  const [info, setInfo] = useState<ChromeBridgeInfo>(EMPTY_INFO);
  const [loading, setLoading] = useState<boolean>(false);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (!reactory || typeof fetch !== 'function') return;
    setLoading(true);
    try {
      const result = await getBridgeInfo(reactory);
      if (mountedRef.current === false) return;
      setInfo({
        extensionUrl: String(result?.extensionUrl ?? ''),
        serverUrl: String(result?.serverUrl ?? ''),
      });
    } catch {
      // The info is optional for rendering the page: keep the empty defaults.
      if (mountedRef.current !== false) setInfo(EMPTY_INFO);
    } finally {
      if (mountedRef.current !== false) setLoading(false);
    }
  }, [reactory]);

  useEffect(() => {
    void load();
  }, [load]);

  return { info, loading };
};

export default useChromeBridgeInfo;
