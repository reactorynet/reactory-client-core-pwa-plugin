import React from 'react';
import { Box, Typography } from '@mui/material';
import { EnvironmentVariable } from './types';

/** The current value of a variable in the table. A secret only shows whether it is set. */
export const EnvironmentVariableValue: React.FC<{ variable?: EnvironmentVariable }> = ({ variable }) => {
  if (!variable) return null;
  if (!variable.isSet || variable.secret) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {variable.isSet ? 'Hidden' : 'Not set'}
      </Typography>
    );
  }
  return (
    <Box component="span" sx={{ fontFamily: 'monospace', overflowWrap: 'anywhere' }}>
      {variable.value}
    </Box>
  );
};

export default EnvironmentVariableValue;
