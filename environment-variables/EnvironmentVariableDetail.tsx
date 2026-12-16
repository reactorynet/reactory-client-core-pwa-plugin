import React, { useState } from 'react';
import { Alert, Box, Stack, Typography } from '@mui/material';
import { useReactory } from '@reactory/client-core/api/ApiProvider';
import { ENVIRONMENT_VARIABLE_UPDATED_EVENT } from './form';
import { SET_ENVIRONMENT_VARIABLE_MUTATION } from './graphql';
import EnvironmentVariableEditor from './EnvironmentVariableEditor';
import { EnvironmentVariable, EnvironmentVariableEditorProps } from './types';

const DetailContent: React.FC<{ variable: EnvironmentVariable }> = ({ variable }) => {
  const reactory = useReactory() as Reactory.Client.ReactorySDK;
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ severity: 'success' | 'error'; message: string } | null>(null);

  const save = async (value: string): Promise<boolean> => {
    setSaving(true);
    setResult(null);
    try {
      const response: any = await reactory.graphqlMutation(SET_ENVIRONMENT_VARIABLE_MUTATION, {
        key: variable.key,
        value,
      });
      if (response?.errors?.length > 0) throw new Error(response.errors[0].message);
      const updated = response?.data?.ReactorySetEnvironmentVariable;
      if (!updated) throw new Error('The server did not confirm the change.');
      setResult({ severity: 'success', message: `${variable.key} was updated.` });
      reactory.emit(ENVIRONMENT_VARIABLE_UPDATED_EVENT, { key: variable.key });
      return true;
    } catch (error) {
      setResult({
        severity: 'error',
        message: `${variable.key} could not be updated. ${(error as Error)?.message ?? ''}`.trim(),
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const CustomEditor = variable.componentFqn
    ? reactory.getComponent<React.ComponentType<EnvironmentVariableEditorProps>>(variable.componentFqn)
    : null;
  const Editor = CustomEditor || EnvironmentVariableEditor;

  return (
    <Stack spacing={2} sx={{ py: 2 }}>
      <Box>
        <Typography variant="subtitle1" component="h2" sx={{ fontFamily: 'monospace', overflowWrap: 'anywhere' }}>
          {variable.key}
        </Typography>
        {variable.modules?.length > 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Used by {variable.modules.join(', ')}
          </Typography>
        )}
      </Box>
      {variable.componentFqn && !CustomEditor && (
        <Alert severity="warning">
          The editor {variable.componentFqn} is not available, so the default one is shown.
        </Alert>
      )}
      <Editor variable={variable} onSave={save} saving={saving} reactory={reactory} />
      {result && <Alert severity={result.severity}>{result.message}</Alert>}
    </Stack>
  );
};

/**
 * The panel under a table row, where the variable is edited.
 *
 * The table keeps a row open by its position, so another variable can take its
 * place after a search. The key starts a new panel for it: text typed for one
 * variable must never be saved to another.
 */
export const EnvironmentVariableDetail: React.FC<{ variable?: EnvironmentVariable }> = ({ variable }) =>
  variable ? <DetailContent key={variable.key} variable={variable} /> : null;

export default EnvironmentVariableDetail;
