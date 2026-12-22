'use client';

import React from 'react';
import { Box, Typography, MenuItem, Select } from '@mui/material';
import { StyledFormControl } from './style';

interface SelectInputProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
  options: { value: string | number; label: string }[];
  width?: string;
}

const SelectInput: React.FC<SelectInputProps> = ({ name, value, onChange, label, options, width = "90%" }) => {
  const handleChange = (event: React.ChangeEvent<{ value: unknown }>) => {
    onChange(event.target.value as string);
  };

  return (
    <Box sx={{ marginTop: '10px', width }}>
      <Typography textAlign="right">{label} :</Typography>
      <StyledFormControl fullWidth variant="filled" sx={{border:"1px solid var(--senf-line, #d9e2ee)" , borderRadius:"15px", background: "var(--senf-surface, #fff)"}}>
        <Select
          sx={{color: 'var(--senf-text, var(--admin-text, #122033))'}}
          name={name}
          value={value}
          onChange={handleChange}
          displayEmpty
          defaultValue=""
          inputProps={{ style: { textAlign: 'left', direction: 'ltr', color: 'var(--senf-text, var(--admin-text, #122033))' } }}
        >
          <MenuItem value="">
            <em>بدون انتخاب</em>
          </MenuItem>
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </StyledFormControl>
    </Box>
  );
};

export default SelectInput;
