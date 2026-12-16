import React, { useEffect, useRef, useState } from 'react';
import { Box, TextField } from '@mui/material';

const SEARCH_DELAY_MS = 300;

export interface EnvironmentVariablesToolbarProps {
  /** The search the table shows now. */
  searchText?: string;
  onSearchChange?: (text: string) => void;
}

/** The search field above the table. A new search starts at the first page. */
export const EnvironmentVariablesToolbar: React.FC<EnvironmentVariablesToolbarProps> = ({
  searchText = '',
  onSearchChange,
}) => {
  const [search, setSearch] = useState(searchText);
  const lastSearch = useRef(searchText);

  useEffect(() => {
    if (lastSearch.current === search) return undefined;
    const timer = setTimeout(() => {
      lastSearch.current = search;
      onSearchChange?.(search);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, onSearchChange]);

  return (
    <Box sx={{ p: 2 }}>
      <TextField
        size="small"
        fullWidth
        type="search"
        label="Search by key, description or module"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          // The table is inside a form, which Enter would submit.
          if (event.key === 'Enter') event.preventDefault();
        }}
      />
    </Box>
  );
};

export default EnvironmentVariablesToolbar;
