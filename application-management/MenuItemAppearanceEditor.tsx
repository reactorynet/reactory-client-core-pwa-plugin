import React from 'react';
import { Autocomplete, Avatar, Box, Button, IconButton, TextField, Tooltip, Typography } from '@mui/material';
import {
  Add as AddIcon,
  ArrowDownward as ArrowDownwardIcon,
  ArrowUpward as ArrowUpwardIcon,
  BrokenImage as BrokenImageIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { JsonEditorWidget } from '@reactory/client-core/components/reactory/ux/mui/widgets/JsonEditorWidget';
import { safeImageSource } from '@reactory/client-core/components/shared/navigation/appearance';

type Style = Record<string, unknown>;

export interface MenuItemViewport {
  sizes?: string[] | null;
  minWidth?: number | null;
  maxWidth?: number | null;
  sx?: Style | null;
}

export interface MenuItemAppearance {
  icon?: string | null;
  image?: string | null;
  sx?: Style | null;
  viewports?: MenuItemViewport[] | null;
}

const VIEWPORT_SIZES = ['mobile', 'tablet', 'desktop', 'xs', 'sm', 'md', 'lg', 'xl'];

const STYLE_HELP = 'MUI sx, e.g. {"color": "secondary.main", "fontWeight": 700}. '
  + 'Reach the icon or picture with "& .ReactoryNavigation-icon" or "& .ReactoryNavigation-image".';

const isStyle = (value: unknown): value is Style => (
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length > 0
);

const toWidth = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const width = Math.round(Number(value));
  return Number.isFinite(width) && width >= 0 ? width : null;
};

/**
 * Screen-size styles as they are stored. One without a size, or without a
 * style, is dropped: it would never change anything.
 */
export const normaliseMenuItemViewports = (viewports: unknown): MenuItemViewport[] => {
  if (!Array.isArray(viewports)) return [];
  return viewports
    .map((viewport: MenuItemViewport) => ({
      sizes: (viewport?.sizes || []).map((size) => `${size}`.trim()).filter(Boolean),
      minWidth: toWidth(viewport?.minWidth),
      maxWidth: toWidth(viewport?.maxWidth),
      sx: isStyle(viewport?.sx) ? viewport.sx : null,
    }))
    .filter(({ sizes, minWidth, maxWidth, sx }) => (
      sx !== null && (sizes.length > 0 || minWidth !== null || maxWidth !== null)
    ));
};

/**
 * The picture, style and screen-size styles of an entry, as the mutation takes
 * them. Unset ones are left out: the save replaces the whole entry, which clears
 * them, and nothing empty is stored.
 */
export const normaliseMenuItemAppearance = (item: MenuItemAppearance): Omit<MenuItemAppearance, 'icon'> => {
  const image = (item?.image || '').trim();
  const viewports = normaliseMenuItemViewports(item?.viewports);
  return {
    ...(image ? { image } : {}),
    ...(isStyle(item?.sx) ? { sx: item.sx } : {}),
    ...(viewports.length > 0 ? { viewports } : {}),
  };
};

export interface MenuItemAppearanceEditorProps {
  item: MenuItemAppearance;
  onChange: (patch: MenuItemAppearance) => void;
}

/** Edits how a menu entry looks: a picture in place of its icon, its style, and styles for some screen sizes. */
export const MenuItemAppearanceEditor: React.FC<MenuItemAppearanceEditorProps> = ({ item, onChange }) => {
  const [previewFailed, setPreviewFailed] = React.useState(false);
  const image = item.image || '';
  const preview = safeImageSource(image);
  const viewports = item.viewports || [];

  React.useEffect(() => setPreviewFailed(false), [image]);

  const updateViewport = (index: number, patch: MenuItemViewport) => onChange({
    viewports: viewports.map((entry, position) => (position === index ? { ...entry, ...patch } : entry)),
  });
  const removeViewport = (index: number) => onChange({
    viewports: viewports.filter((_, position) => position !== index),
  });
  const swapViewports = (index: number, other: number) => {
    const next = [...viewports];
    [next[index], next[other]] = [next[other], next[index]];
    onChange({ viewports: next });
  };

  let imageHelp = 'Shown in place of the icon: a web address, a path on this site, or a data:image address';
  if (image.trim() && !preview) imageHelp = 'This address will not be shown: only web addresses, paths and data:image are allowed';
  else if (previewFailed) imageHelp = 'The picture does not load; the icon will be shown instead';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
        <TextField
          label="Image"
          value={image}
          onChange={(event) => onChange({ image: event.target.value })}
          fullWidth
          error={Boolean(image.trim()) && (!preview || previewFailed)}
          helperText={imageHelp}
        />
        <Avatar
          variant="rounded"
          alt=""
          src={preview && !previewFailed ? preview : undefined}
          slotProps={{ img: { onError: () => setPreviewFailed(true) } }}
          sx={{ mt: 1, bgcolor: 'action.hover', color: 'text.secondary' }}
          data-testid="menu-item-image-preview"
        >
          {image.trim() ? <BrokenImageIcon /> : null}
        </Avatar>
      </Box>

      <JsonEditorWidget
        id="menu_item_sx"
        schema={{ type: 'object', title: 'Style (sx)' }}
        uiSchema={{ 'ui:options': { minRows: 2 } }}
        value={item.sx || {}}
        onChange={(sx) => onChange({ sx: (sx as Style) || {} })}
        helperText={STYLE_HELP}
      />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Typography variant="subtitle2">Screen-size styles</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Added to the style above on some screen sizes. Every matching entry applies; a later one wins where two set the same property.
        </Typography>
        {viewports.map((entry, index) => (
          <Box
            key={index}
            data-testid={`menu-item-viewport-${index}`}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              p: 1.5,
              border: '1px dashed',
              borderColor: 'divider',
              borderRadius: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Autocomplete
                multiple
                freeSolo
                size="small"
                sx={{ flex: 1 }}
                options={VIEWPORT_SIZES}
                value={entry.sizes || []}
                onChange={(_event: any, sizes: string[]) => updateViewport(index, { sizes })}
                renderInput={(params: any) => <TextField {...params} label="Sizes" />}
              />
              <Tooltip title="Move up">
                <span>
                  <IconButton size="small" aria-label="Move up" disabled={index === 0} onClick={() => swapViewports(index, index - 1)}>
                    <ArrowUpwardIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Move down">
                <span>
                  <IconButton
                    size="small"
                    aria-label="Move down"
                    disabled={index === viewports.length - 1}
                    onClick={() => swapViewports(index, index + 1)}
                  >
                    <ArrowDownwardIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Remove screen-size style">
                <IconButton size="small" aria-label="Remove screen-size style" onClick={() => removeViewport(index)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <TextField
                label="Min width (px)"
                size="small"
                type="number"
                fullWidth
                value={entry.minWidth ?? ''}
                onChange={(event) => updateViewport(index, { minWidth: toWidth(event.target.value) })}
              />
              <TextField
                label="Max width (px)"
                size="small"
                type="number"
                fullWidth
                value={entry.maxWidth ?? ''}
                onChange={(event) => updateViewport(index, { maxWidth: toWidth(event.target.value) })}
              />
            </Box>
            <JsonEditorWidget
              id={`menu_item_viewport_${index}_sx`}
              schema={{ type: 'object', title: 'Style (sx)' }}
              uiSchema={{ 'ui:options': { minRows: 2 } }}
              value={entry.sx || {}}
              onChange={(sx) => updateViewport(index, { sx: (sx as Style) || {} })}
            />
          </Box>
        ))}
        <Box>
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={() => onChange({ viewports: [...viewports, { sizes: ['mobile'], sx: {} }] })}
          >
            Add screen-size style
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default MenuItemAppearanceEditor;
