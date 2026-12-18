/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  MenuItemAppearance,
  MenuItemAppearanceEditor,
  normaliseMenuItemAppearance,
  normaliseMenuItemViewports,
} from '../MenuItemAppearanceEditor';

const renderEditor = (initial: MenuItemAppearance) => {
  const onChange = jest.fn();
  const Host = () => {
    const [item, setItem] = React.useState(initial);
    return (
      <MenuItemAppearanceEditor
        item={item}
        onChange={(patch) => { onChange(patch); setItem((current) => ({ ...current, ...patch })); }}
      />
    );
  };
  render(<Host />);
  return { latest: () => onChange.mock.calls[onChange.mock.calls.length - 1][0] as MenuItemAppearance };
};

describe('MenuItemAppearanceEditor', () => {
  it('sets a picture and warns about an address that will not be shown', () => {
    const { latest } = renderEditor({ icon: 'store' });
    const image = screen.getByLabelText('Image');

    fireEvent.change(image, { target: { value: '/images/shop.svg' } });
    expect(latest()).toEqual({ image: '/images/shop.svg' });
    expect(screen.getByTestId('menu-item-image-preview').querySelector('img')).toHaveAttribute('src', '/images/shop.svg');

    fireEvent.change(image, { target: { value: 'javascript:alert(1)' } });
    expect(screen.getByText(/will not be shown/)).toBeInTheDocument();
    expect(screen.getByTestId('menu-item-image-preview').querySelector('img')).toBeNull();
  });

  it('edits the style as JSON', () => {
    const { latest } = renderEditor({});
    fireEvent.change(screen.getByLabelText('Style (sx)'), { target: { value: '{"color": "secondary.main"}' } });
    expect(latest()).toEqual({ sx: { color: 'secondary.main' } });
  });

  it('adds, reorders and removes screen-size styles', () => {
    const { latest } = renderEditor({ viewports: [{ sizes: ['tablet'], sx: { px: 1 } }] });

    fireEvent.click(screen.getByRole('button', { name: 'Add screen-size style' }));
    expect(latest().viewports).toEqual([{ sizes: ['tablet'], sx: { px: 1 } }, { sizes: ['mobile'], sx: {} }]);

    const added = screen.getByTestId('menu-item-viewport-1');
    fireEvent.change(within(added).getByLabelText('Max width (px)'), { target: { value: '480' } });
    fireEvent.change(within(added).getByLabelText('Style (sx)'), { target: { value: '{"display": "none"}' } });
    expect(latest().viewports?.[1]).toEqual({ sizes: ['mobile'], maxWidth: 480, sx: { display: 'none' } });

    fireEvent.click(within(added).getByRole('button', { name: 'Move up' }));
    expect(latest().viewports?.map((entry) => entry.sizes)).toEqual([['mobile'], ['tablet']]);

    fireEvent.click(within(screen.getByTestId('menu-item-viewport-0')).getByRole('button', { name: 'Remove screen-size style' }));
    expect(latest().viewports).toEqual([{ sizes: ['tablet'], sx: { px: 1 } }]);
  });
});

describe('normaliseMenuItemAppearance', () => {
  it('keeps what is set, trimmed', () => {
    expect(normaliseMenuItemAppearance({
      image: ' /images/shop.svg ',
      sx: { color: 'primary.main' },
      viewports: [{ sizes: [' mobile '], minWidth: '320' as unknown as number, sx: { px: 0 } }],
    })).toEqual({
      image: '/images/shop.svg',
      sx: { color: 'primary.main' },
      viewports: [{ sizes: ['mobile'], minWidth: 320, maxWidth: null, sx: { px: 0 } }],
    });
  });

  it('leaves out what is empty, so a save clears it', () => {
    expect(normaliseMenuItemAppearance({ image: '  ', sx: {}, viewports: [] })).toEqual({});
    expect(normaliseMenuItemAppearance({ sx: ['not', 'a', 'style'] as unknown as Record<string, unknown> })).toEqual({});
  });

  it('drops screen-size styles that could never change anything', () => {
    expect(normaliseMenuItemViewports([
      { sizes: [], sx: { px: 0 } },
      { sizes: ['mobile'], sx: {} },
      { sizes: ['mobile'] },
      { maxWidth: 480, sx: { px: 0 } },
    ])).toEqual([{ sizes: [], minWidth: null, maxWidth: 480, sx: { px: 0 } }]);
    expect(normaliseMenuItemViewports(null)).toEqual([]);
  });
});
