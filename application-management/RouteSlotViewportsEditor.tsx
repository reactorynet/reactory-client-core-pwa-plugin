import React from 'react';
import { Autocomplete, Box, Button, IconButton, MenuItem, TextField, Tooltip, Typography } from '@mui/material';
import {
  Add as AddIcon,
  ArrowDownward as ArrowDownwardIcon,
  ArrowUpward as ArrowUpwardIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { JsonEditorWidget } from '@reactory/client-core/components/reactory/ux/mui/widgets/JsonEditorWidget';

export interface RouteSlotViewport {
  sizes?: string[] | null;
  minWidth?: number | null;
  maxWidth?: number | null;
  show?: boolean | null;
  componentFqn?: string | null;
  props?: Record<string, unknown> | null;
  propsMap?: Record<string, unknown> | null;
}

const VIEWPORT_SIZES = ['mobile', 'tablet', 'desktop', 'xs', 'sm', 'md', 'lg', 'xl'];

const isFilled = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && Object.keys(value as object).length > 0
);

const toWidth = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const width = Math.round(Number(value));
  return Number.isFinite(width) && width >= 0 ? width : null;
};

/**
 * Overrides as they are stored. One without a size or width is dropped: it would
 * never apply, and the slot itself already covers every remaining size.
 */
export const normaliseViewports = (viewports: unknown): RouteSlotViewport[] => {
  if (!Array.isArray(viewports)) return [];
  return viewports
    .map((viewport: RouteSlotViewport) => ({
      sizes: (viewport?.sizes || []).map((size) => `${size}`.trim()).filter(Boolean),
      minWidth: toWidth(viewport?.minWidth),
      maxWidth: toWidth(viewport?.maxWidth),
      show: typeof viewport?.show === 'boolean' ? viewport.show : null,
      componentFqn: viewport?.componentFqn || null,
      props: isFilled(viewport?.props) ? viewport.props : null,
      propsMap: isFilled(viewport?.propsMap) ? viewport.propsMap : null,
    }))
    .filter(({ sizes, minWidth, maxWidth }) => sizes.length > 0 || minWidth !== null || maxWidth !== null);
};

const SHOW_OPTIONS = { inherit: null, show: true, hide: false };

type ShowOption = keyof typeof SHOW_OPTIONS;

const toShowOption = (show?: boolean | null): ShowOption => {
  if (show === true) return 'show';
  return show === false ? 'hide' : 'inherit';
};

export interface RouteSlotViewportsEditorProps {
  slotKey: 'header' | 'footer';
  viewports?: RouteSlotViewport[] | null;
  onChange: (viewports: RouteSlotViewport[]) => void;
  componentFqns: string[];
}

/** Edits the overrides of a route slot, in the order in which they are tried. */
export const RouteSlotViewportsEditor: React.FC<RouteSlotViewportsEditorProps> = ({
  slotKey,
  viewports,
  onChange,
  componentFqns,
}) => {
  const entries = viewports || [];

  const update = (index: number, patch: RouteSlotViewport) => onChange(
    entries.map((entry, position) => (position === index ? { ...entry, ...patch } : entry)),
  );
  const remove = (index: number) => onChange(entries.filter((_, position) => position !== index));
  const swap = (index: number, other: number) => {
    const next = [...entries];
    [next[index], next[other]] = [next[other], next[index]];
    onChange(next);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Typography variant="subtitle2">Viewport Sizes</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {`Use a different ${slotKey} on some screen sizes. The first match is used; every other size gets the ${slotKey} above.`}
      </Typography>
      {entries.map((entry, index) => (
        <Box
          key={index}
          data-testid={`${slotKey}-viewport-${index}`}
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
              onChange={(_event: any, sizes: string[]) => update(index, { sizes })}
              renderInput={(params: any) => <TextField {...params} label="Sizes" />}
            />
            <Tooltip title="Try earlier">
              <span>
                <IconButton size="small" aria-label="Try earlier" disabled={index === 0} onClick={() => swap(index, index - 1)}>
                  <ArrowUpwardIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Try later">
              <span>
                <IconButton
                  size="small"
                  aria-label="Try later"
                  disabled={index === entries.length - 1}
                  onClick={() => swap(index, index + 1)}
                >
                  <ArrowDownwardIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Remove viewport">
              <IconButton size="small" aria-label="Remove viewport" onClick={() => remove(index)}>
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
              onChange={(event) => update(index, { minWidth: toWidth(event.target.value) })}
            />
            <TextField
              label="Max width (px)"
              size="small"
              type="number"
              fullWidth
              value={entry.maxWidth ?? ''}
              onChange={(event) => update(index, { maxWidth: toWidth(event.target.value) })}
            />
            <TextField
              select
              label="Visibility"
              size="small"
              fullWidth
              value={toShowOption(entry.show)}
              onChange={(event) => update(index, { show: SHOW_OPTIONS[event.target.value as ShowOption] })}
            >
              <MenuItem value="inherit">Same as above</MenuItem>
              <MenuItem value="show">Show</MenuItem>
              <MenuItem value="hide">Hide</MenuItem>
            </TextField>
          </Box>
          <Autocomplete
            freeSolo
            size="small"
            options={componentFqns}
            value={entry.componentFqn || ''}
            onInputChange={(_event: any, componentFqn: string, reason: string) => {
              if (reason !== 'reset') update(index, { componentFqn });
            }}
            onChange={(_event: any, componentFqn: string | null) => update(index, { componentFqn: componentFqn || '' })}
            renderInput={(params: any) => (
              <TextField {...params} label="Component FQN" helperText="Leave empty to keep the component above" />
            )}
          />
          <JsonEditorWidget
            id={`${slotKey}_viewport_${index}_props`}
            schema={{ type: 'object', title: 'Props' }}
            uiSchema={{ 'ui:options': { minRows: 2 } }}
            value={entry.props || {}}
            onChange={(props) => update(index, { props: (props as Record<string, unknown>) || {} })}
          />
        </Box>
      ))}
      <Box>
        <Button size="small" startIcon={<AddIcon />} onClick={() => onChange([...entries, { sizes: ['mobile'] }])}>
          Add viewport
        </Button>
      </Box>
    </Box>
  );
};

export default RouteSlotViewportsEditor;
