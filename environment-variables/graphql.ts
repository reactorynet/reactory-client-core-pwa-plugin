const VARIABLE_FIELDS = `
  id
  key
  description
  defaultValue
  value
  isSet
  secret
  componentFqn
  modules
`;

export const ENVIRONMENT_VARIABLES_QUERY = `
  query ReactoryEnvironmentVariables($search: String, $paging: PagingRequest) {
    ReactoryEnvironmentVariables(search: $search, paging: $paging) {
      paging {
        page
        pageSize
        total
        hasNext
      }
      variables {
        ${VARIABLE_FIELDS}
      }
    }
  }
`;

export const SET_ENVIRONMENT_VARIABLE_MUTATION = `
  mutation ReactorySetEnvironmentVariable($key: String!, $value: String!) {
    ReactorySetEnvironmentVariable(key: $key, value: $value) {
      ${VARIABLE_FIELDS}
    }
  }
`;
