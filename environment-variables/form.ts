import Reactory from '@reactorynet/reactory-core';
import { ENVIRONMENT_VARIABLES_QUERY } from './graphql';

export const ENVIRONMENT_VARIABLES_FORM_ID = 'core.EnvironmentVariablesList@1.0.0';

/** Raised after a variable is saved, so that the table loads the new values. */
export const ENVIRONMENT_VARIABLE_UPDATED_EVENT = 'core.EnvironmentVariableUpdated';

const tableOptions: Reactory.Client.Components.IMaterialTableWidgetOptions = {
  showLabel: false,
  allowAdd: false,
  allowDelete: false,
  // The toolbar has its own search field, which returns to the first page.
  search: false,
  columns: [
    { title: 'Key', field: 'key', sx: { fontFamily: 'monospace', overflowWrap: 'anywhere', minWidth: 220 } } as any,
    { title: 'Description', field: 'description', sx: { minWidth: 240 } } as any,
    {
      title: 'Default value',
      field: 'defaultValue',
      sx: { fontFamily: 'monospace', overflowWrap: 'anywhere' },
    } as any,
    {
      title: 'Current value',
      field: 'value',
      component: 'core.EnvironmentVariableValue@1.0.0',
      propsMap: { rowData: 'variable' },
    },
  ],
  remoteData: true,
  query: 'environmentVariables',
  variables: { 'query.search': 'search' },
  resultMap: { variables: 'data', paging: 'paging' },
  options: {
    toolbar: true,
    search: false,
    selection: false,
    grouping: false,
    filtering: false,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50, 100],
    detailPanelType: 'single',
    showDetailPanelIcon: true,
  },
  refreshEvents: [{ name: ENVIRONMENT_VARIABLE_UPDATED_EVENT }],
  componentMap: {
    Toolbar: 'core.EnvironmentVariablesToolbar@1.0.0',
    DetailsPanel: 'core.EnvironmentVariableDetail@1.0.0',
  },
  detailPanelPropsMap: { 'props.rowData': 'variable' },
  localization: {
    body: { emptyDataSourceMessage: 'No environment variables found.' },
  },
};

export const EnvironmentVariablesForm: Reactory.Forms.IReactoryForm = {
  id: ENVIRONMENT_VARIABLES_FORM_ID,
  nameSpace: 'core',
  name: 'EnvironmentVariablesList',
  version: '1.0.0',
  title: 'Environment variables',
  description: 'The environment variables that the server modules use.',
  uiFramework: 'material',
  uiSupport: ['material'],
  uiResources: [],
  // Shown by core.EnvironmentVariables, so it is not a component of its own.
  registerAsComponent: false,
  roles: ['ADMIN'],
  tags: ['environment', 'configuration', 'administration'],
  schema: {
    type: 'object',
    properties: {
      variables: {
        type: 'array',
        // Shown above the search field.
        title: 'Variables used by the loaded server modules',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string', title: 'ID' },
            key: { type: 'string', title: 'Key' },
            description: { type: 'string', title: 'Description' },
            defaultValue: { type: 'string', title: 'Default value' },
            value: { type: 'string', title: 'Current value' },
          },
        },
      },
    },
  },
  uiSchema: {
    'ui:form': {
      componentType: 'div',
      showSubmit: false,
      showRefresh: false,
      toolbarPosition: 'none',
    },
    'ui:field': 'GridLayout',
    'ui:grid-layout': [{ variables: { xs: 12, sm: 12, md: 12, lg: 12, xl: 12 } }],
    variables: {
      'ui:widget': 'MaterialTableWidget',
      'ui:options': tableOptions,
    },
  } as Reactory.Schema.IFormUISchema,
  graphql: {
    queries: {
      environmentVariables: {
        name: 'ReactoryEnvironmentVariables',
        text: ENVIRONMENT_VARIABLES_QUERY,
        variables: { 'query.search': 'search' },
        resultType: 'object',
        resultMap: { variables: 'data', paging: 'paging' },
      },
    },
  },
};

export default EnvironmentVariablesForm;
