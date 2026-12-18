/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { RouteSlotViewport, RouteSlotViewportsEditor } from '../RouteSlotViewportsEditor';

const renderEditor = (initial: RouteSlotViewport[]) => {
  const onChange = jest.fn();
  const Host = () => {
    const [viewports, setViewports] = React.useState(initial);
    return (
      <RouteSlotViewportsEditor
        slotKey="header"
        viewports={viewports}
        onChange={(next) => { onChange(next); setViewports(next); }}
        componentFqns={['reactory.MobileBottomHeader@1.0.0']}
      />
    );
  };
  render(<Host />);
  return { latest: () => onChange.mock.calls[onChange.mock.calls.length - 1][0] as RouteSlotViewport[] };
};

describe('RouteSlotViewportsEditor', () => {
  it('adds an override for mobile and binds a component to it', () => {
    const { latest } = renderEditor([]);
    fireEvent.click(screen.getByRole('button', { name: 'Add viewport' }));
    expect(latest()).toEqual([{ sizes: ['mobile'] }]);

    fireEvent.change(screen.getByLabelText('Component FQN'), {
      target: { value: 'reactory.MobileBottomHeader@1.0.0' },
    });
    expect(latest()).toEqual([{ sizes: ['mobile'], componentFqn: 'reactory.MobileBottomHeader@1.0.0' }]);
  });

  it('stores widths as numbers and clears them again', () => {
    const { latest } = renderEditor([{ sizes: ['mobile'] }]);
    const maxWidth = screen.getByLabelText('Max width (px)');
    fireEvent.change(maxWidth, { target: { value: '480' } });
    expect(latest()[0].maxWidth).toBe(480);
    fireEvent.change(maxWidth, { target: { value: '' } });
    expect(latest()[0].maxWidth).toBeNull();
  });

  it('reorders and removes overrides', () => {
    const { latest } = renderEditor([{ sizes: ['mobile'] }, { sizes: ['tablet'] }]);
    fireEvent.click(within(screen.getByTestId('header-viewport-1')).getByRole('button', { name: 'Try earlier' }));
    expect(latest().map((entry) => entry.sizes)).toEqual([['tablet'], ['mobile']]);

    fireEvent.click(within(screen.getByTestId('header-viewport-0')).getByRole('button', { name: 'Remove viewport' }));
    expect(latest()).toEqual([{ sizes: ['mobile'] }]);
  });
});
