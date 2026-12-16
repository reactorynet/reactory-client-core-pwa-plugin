import React from 'react';
import { Alert, Box, Typography } from '@mui/material';
import { useReactory } from '@reactory/client-core/api/ApiProvider';
import { ReactoryForm } from '@reactory/client-core/components/reactory/ReactoryForm';
import { ENVIRONMENT_VARIABLES_FORM_ID, EnvironmentVariablesForm } from './form';

/** The page where administrators inspect and correct environment variables. */
export const EnvironmentVariables: React.FC = () => {
  const reactory = useReactory();

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, width: '100%' }}>
      <Typography variant="h5" component="h1" sx={{ mb: 2 }}>
        Environment variables
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        A change applies to this running server only, and is lost when the server restarts. To keep a
        change, also update the server&apos;s environment file. Settings that the server reads at startup
        can only be changed there.
      </Alert>
      <ReactoryForm
        formDef={EnvironmentVariablesForm}
        formId={ENVIRONMENT_VARIABLES_FORM_ID}
        reactory={reactory as any}
      />
    </Box>
  );
};

export default EnvironmentVariables;
