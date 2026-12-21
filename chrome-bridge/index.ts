import Reactory from '@reactorynet/reactory-core';

import ChromeBridgePage from './ChromeBridgePage';
import ChromeBridgeSessionPage from './ChromeBridgeSessionPage';

export { ChromeBridgePage, ChromeBridgeSessionPage };
export * from './types';
export * from './routes';
export * from './api';

/**
 * Component registry entries for the Chrome Browser Bridge pages.
 *
 * The route table in the app config points at these FQNs:
 *   /reactor/chrome              → core.ChromeBridgePage@1.0.0
 *   /reactor/chrome/:sessionId   → core.ChromeBridgeSessionPage@1.0.0
 *
 * Roles: ADMIN, DEVELOPER and CHROME_USER — CHROME_USER is the role that
 * grants access to the chrome_* tools without the broader developer roles.
 */
export const components: Reactory.Client.IReactoryComponentRegistryEntry<any>[] = [
  {
    nameSpace: 'core',
    name: 'ChromeBridgePage',
    version: '1.0.0',
    component: ChromeBridgePage,
    description:
      'Chrome Browser Bridge overview: issue a pairing code, list and revoke paired browsers, see open sessions.',
    tags: ['chrome', 'browser', 'bridge', 'pairing', 'page'],
    roles: ['ADMIN', 'DEVELOPER', 'CHROME_USER'],
  },
  {
    nameSpace: 'core',
    name: 'ChromeBridgeSessionPage',
    version: '1.0.0',
    component: ChromeBridgeSessionPage,
    description:
      'One open Chrome Browser Bridge session: lease details, attached tabs and session views.',
    tags: ['chrome', 'browser', 'bridge', 'session', 'page'],
    roles: ['ADMIN', 'DEVELOPER', 'CHROME_USER'],
  },
];

export default components;
