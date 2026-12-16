import Reactory from '@reactorynet/reactory-core';
import EnvironmentVariables from './EnvironmentVariables';
import EnvironmentVariablesToolbar from './EnvironmentVariablesToolbar';
import EnvironmentVariableDetail from './EnvironmentVariableDetail';
import EnvironmentVariableEditor from './EnvironmentVariableEditor';
import EnvironmentVariableValue from './EnvironmentVariableValue';

export {
  EnvironmentVariables,
  EnvironmentVariablesToolbar,
  EnvironmentVariableDetail,
  EnvironmentVariableEditor,
  EnvironmentVariableValue,
};
export type { EnvironmentVariable, EnvironmentVariableEditorProps } from './types';

export const components: Reactory.Client.IReactoryComponentRegistryEntry<any>[] = [
  {
    nameSpace: 'core',
    name: 'EnvironmentVariables',
    version: '1.0.0',
    component: EnvironmentVariables,
    description: 'Page where administrators inspect and correct environment variables.',
    tags: ['environment', 'configuration', 'page'],
    roles: ['ADMIN'],
  },
  {
    nameSpace: 'core',
    name: 'EnvironmentVariablesToolbar',
    version: '1.0.0',
    component: EnvironmentVariablesToolbar,
    description: 'Search field for the environment variables table.',
    tags: ['environment', 'configuration', 'toolbar'],
    roles: ['ADMIN'],
  },
  {
    nameSpace: 'core',
    name: 'EnvironmentVariableDetail',
    version: '1.0.0',
    component: EnvironmentVariableDetail,
    description: 'Detail panel that edits one environment variable.',
    tags: ['environment', 'configuration', 'detail', 'panel'],
    roles: ['ADMIN'],
  },
  {
    nameSpace: 'core',
    name: 'EnvironmentVariableEditor',
    version: '1.0.0',
    component: EnvironmentVariableEditor,
    description: 'Default editor for an environment variable: a text field, or a confirmed password field for a secret.',
    tags: ['environment', 'configuration', 'editor'],
    roles: ['ADMIN'],
  },
  {
    nameSpace: 'core',
    name: 'EnvironmentVariableValue',
    version: '1.0.0',
    component: EnvironmentVariableValue,
    description: 'Shows the current value of an environment variable, or whether a secret is set.',
    tags: ['environment', 'configuration', 'cell'],
    roles: ['ADMIN'],
  },
];

export default components;
