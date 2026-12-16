import React, { useEffect, useState } from 'react';
import { Button, Stack, TextField } from '@mui/material';
import { EnvironmentVariableEditorProps } from './types';

/**
 * The editor for variables that do not name their own: a text field, or for a
 * secret a password field with a second field to confirm it.
 */
export const EnvironmentVariableEditor: React.FC<EnvironmentVariableEditorProps> = ({
  variable,
  onSave,
  saving,
}) => {
  const current = variable.secret ? '' : variable.value ?? '';
  const [value, setValue] = useState(current);
  const [confirmation, setConfirmation] = useState('');

  // Show the stored value again when it changes, for example after a save.
  useEffect(() => {
    setValue(current);
    setConfirmation('');
  }, [variable.key, current]);

  const mismatch = variable.secret && confirmation !== '' && confirmation !== value;
  const canSave = !saving && (variable.secret ? value !== '' && confirmation === value : value !== current);

  const save = async () => {
    if (!canSave) return;
    const saved = await onSave(value);
    if (saved && variable.secret) {
      setValue('');
      setConfirmation('');
    }
  };

  // The table is inside a form already, and forms cannot be nested. Enter saves
  // this value instead of submitting that form.
  const multiline = current.includes('\n');
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Enter' || multiline || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    void save();
  };

  return (
    <Stack onKeyDown={onKeyDown} spacing={2} sx={{ maxWidth: 640 }}>
      {variable.secret ? (
        <>
          <TextField
            size="small"
            type="password"
            label="New value"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={saving}
            autoComplete="new-password"
          />
          <TextField
            size="small"
            type="password"
            label="Confirm new value"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            disabled={saving}
            error={mismatch}
            helperText={mismatch ? 'The two values are not the same.' : undefined}
            autoComplete="new-password"
          />
        </>
      ) : (
        <TextField
          size="small"
          label="Value"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={saving}
          // A single-line field would drop the line breaks of the stored value.
          multiline={multiline}
        />
      )}
      <Button type="button" variant="contained" onClick={save} disabled={!canSave} sx={{ alignSelf: 'flex-start' }}>
        {saving ? 'Saving…' : 'Save'}
      </Button>
    </Stack>
  );
};

export default EnvironmentVariableEditor;
