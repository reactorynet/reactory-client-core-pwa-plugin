import Reactory from '@reactorynet/reactory-core';

/** An environment variable, as the `ReactoryEnvironmentVariables` query returns it. */
export interface EnvironmentVariable {
  id: string;
  key: string;
  description?: string | null;
  defaultValue?: string | null;
  /** The value in the running server. Always null for a secret. */
  value?: string | null;
  isSet: boolean;
  secret: boolean;
  /** The component to edit the variable with. The default editor is used when empty. */
  componentFqn?: string | null;
  /** The ids of the modules that use the variable. */
  modules: string[];
}

/**
 * The props every variable editor gets: the default one, and the component a
 * module names in `componentFqn`.
 */
export interface EnvironmentVariableEditorProps {
  variable: EnvironmentVariable;
  /** Saves a new value. Resolves to true when the server accepted it. */
  onSave: (value: string) => Promise<boolean>;
  saving: boolean;
  reactory: Reactory.Client.ReactorySDK;
}
