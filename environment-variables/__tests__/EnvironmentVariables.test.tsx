import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

const mockReactory: any = {
  graphqlMutation: jest.fn(),
  getComponent: jest.fn(() => null),
  emit: jest.fn(),
};

jest.mock('@reactory/client-core/api/ApiProvider', () => ({
  useReactory: () => mockReactory,
  withReactory: (component: any) => component,
}));

jest.mock('@reactory/client-core/components/reactory/ReactoryForm', () => ({
  ReactoryForm: ({ formId }: any) => <div data-testid="form">{formId}</div>,
}));

import { components as pluginComponents } from '../../index';
import {
  components,
  EnvironmentVariable,
  EnvironmentVariableDetail,
  EnvironmentVariables,
  EnvironmentVariablesToolbar,
  EnvironmentVariableValue,
} from '../index';
import { EnvironmentVariablesForm } from '../form';

const variable = (overrides: Partial<EnvironmentVariable> = {}): EnvironmentVariable => ({
  id: 'PLAIN',
  key: 'PLAIN',
  description: 'A plain variable',
  value: 'old',
  isSet: true,
  secret: false,
  modules: ['reactory-core'],
  ...overrides,
});

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const saveButton = () => screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;

beforeEach(() => {
  jest.clearAllMocks();
  mockReactory.getComponent.mockReturnValue(null);
  mockReactory.graphqlMutation.mockResolvedValue({ data: { ReactorySetEnvironmentVariable: { key: 'PLAIN' } } });
});

describe('registration', () => {
  it('registers every component the table and route refer to, for administrators', () => {
    const fqns = pluginComponents.map((entry) => `${entry.nameSpace}.${entry.name}@${entry.version}`);
    const options = (EnvironmentVariablesForm.uiSchema as any).variables['ui:options'];
    expect(fqns).toEqual(
      expect.arrayContaining([
        'core.EnvironmentVariables@1.0.0',
        options.componentMap.Toolbar,
        options.componentMap.DetailsPanel,
        ...options.columns.map((column: any) => column.component).filter(Boolean),
      ]),
    );
    expect(components.every((entry) => entry.roles?.join() === 'ADMIN')).toBe(true);
  });

  it('shows the table and says how long a change lasts', () => {
    render(<EnvironmentVariables />);
    expect(screen.getByTestId('form')).toHaveTextContent('core.EnvironmentVariablesList@1.0.0');
    expect(screen.getByRole('alert')).toHaveTextContent(/lost when the server restarts/);
  });
});

describe('EnvironmentVariableValue', () => {
  it('shows a value, and only the state of a secret', () => {
    const { rerender } = render(<EnvironmentVariableValue variable={variable()} />);
    expect(screen.getByText('old')).toBeInTheDocument();
    rerender(<EnvironmentVariableValue variable={variable({ secret: true, value: null })} />);
    expect(screen.getByText('Hidden')).toBeInTheDocument();
    rerender(<EnvironmentVariableValue variable={variable({ secret: true, value: null, isSet: false })} />);
    expect(screen.getByText('Not set')).toBeInTheDocument();
  });
});

describe('EnvironmentVariablesToolbar', () => {
  it('searches once after typing stops', () => {
    jest.useFakeTimers();
    const onSearchChange = jest.fn();
    render(<EnvironmentVariablesToolbar onSearchChange={onSearchChange} />);
    const label = 'Search by key, description or module';
    type(label, 'mon');
    type(label, 'mongo');
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(onSearchChange.mock.calls).toEqual([['mongo']]);
    jest.useRealTimers();
  });
});

describe('EnvironmentVariableDetail', () => {
  it('saves a changed value and refreshes the table', async () => {
    render(<EnvironmentVariableDetail variable={variable()} />);
    expect(saveButton().disabled).toBe(true);
    type('Value', 'new');
    fireEvent.click(saveButton());
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('PLAIN was updated.'));
    expect(mockReactory.graphqlMutation.mock.calls[0][1]).toEqual({ key: 'PLAIN', value: 'new' });
    expect(mockReactory.emit).toHaveBeenCalledWith('core.EnvironmentVariableUpdated', { key: 'PLAIN' });
  });

  it('saves on Enter without submitting the form the table is in', async () => {
    const onSubmit = jest.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <EnvironmentVariableDetail variable={variable()} />
      </form>,
    );
    type('Value', 'new');
    expect(fireEvent.keyDown(screen.getByLabelText('Value'), { key: 'Enter' })).toBe(false);
    await screen.findByText('PLAIN was updated.');
    expect(mockReactory.graphqlMutation).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('asks for a secret twice, in password fields, and clears them after saving', async () => {
    render(<EnvironmentVariableDetail variable={variable({ key: 'HIDDEN', secret: true, value: null })} />);
    const first = screen.getByLabelText('New value') as HTMLInputElement;
    const second = screen.getByLabelText('Confirm new value') as HTMLInputElement;
    expect([first.type, second.type]).toEqual(['password', 'password']);

    type('New value', 'abc');
    expect(saveButton().disabled).toBe(true);
    type('Confirm new value', 'abd');
    expect(screen.getByText('The two values are not the same.')).toBeInTheDocument();
    expect(saveButton().disabled).toBe(true);
    type('Confirm new value', 'abc');
    fireEvent.click(saveButton());

    await waitFor(() => expect(first.value).toBe(''));
    expect(second.value).toBe('');
    expect(mockReactory.graphqlMutation.mock.calls[0][1]).toEqual({ key: 'HIDDEN', value: 'abc' });
  });

  it('reports a failure and keeps what was typed', async () => {
    mockReactory.graphqlMutation.mockRejectedValue(new Error('Not recorded.'));
    render(<EnvironmentVariableDetail variable={variable()} />);
    type('Value', 'new');
    fireEvent.click(saveButton());
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('PLAIN could not be updated. Not recorded.'));
    expect((screen.getByLabelText('Value') as HTMLInputElement).value).toBe('new');
    expect(mockReactory.emit).not.toHaveBeenCalled();
  });

  it('drops typed text when another variable takes the place of the row', () => {
    const { rerender } = render(<EnvironmentVariableDetail variable={variable()} />);
    type('Value', 'typed for PLAIN');
    rerender(<EnvironmentVariableDetail variable={variable({ id: 'OTHER', key: 'OTHER', value: 'other' })} />);
    expect((screen.getByLabelText('Value') as HTMLInputElement).value).toBe('other');
  });

  it('uses the editor the variable names', async () => {
    const Custom = ({ onSave }: any) => <button onClick={() => onSave('custom')}>Custom</button>;
    mockReactory.getComponent.mockReturnValue(Custom);
    render(<EnvironmentVariableDetail variable={variable({ componentFqn: 'test.Editor@1.0.0' })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
    await waitFor(() => expect(mockReactory.graphqlMutation.mock.calls[0][1]).toEqual({ key: 'PLAIN', value: 'custom' }));
    expect(screen.queryByLabelText('Value')).toBeNull();
    await screen.findByText('PLAIN was updated.');
  });

  it('falls back to the default editor when the named one is missing', () => {
    render(<EnvironmentVariableDetail variable={variable({ componentFqn: 'test.Missing@1.0.0' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('test.Missing@1.0.0 is not available');
    expect(screen.getByLabelText('Value')).toBeInTheDocument();
  });
});
