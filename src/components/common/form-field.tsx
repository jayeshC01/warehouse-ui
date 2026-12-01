import { IconButton, InputAdornment, TextField } from '@mui/material'
import { type ReactNode, useState } from 'react'
import { EyeIcon, EyeOffIcon } from './icons'

type FormFieldProps = {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  error?: string
  helperText?: string
  type?: 'text' | 'password' | 'number'
  autoComplete?: string
  autoFocus?: boolean
  required?: boolean
  disabled?: boolean
  maxLength?: number
  startIcon?: ReactNode
  endAdornment?: ReactNode
}

export function FormField({
  label,
  name,
  value,
  onChange,
  error,
  helperText,
  type = 'text',
  autoComplete,
  autoFocus,
  required,
  disabled,
  maxLength,
  startIcon,
  endAdornment,
}: FormFieldProps) {
  return (
    <TextField
      label={label}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      type={type}
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      required={required}
      disabled={disabled}
      error={Boolean(error)}
      helperText={error ?? helperText}
      fullWidth
      slotProps={{
        htmlInput: { maxLength },
        input: {
          startAdornment: startIcon && (
            <InputAdornment position="start" sx={{ color: 'text.secondary' }}>
              {startIcon}
            </InputAdornment>
          ),
          endAdornment: endAdornment && <InputAdornment position="end">{endAdornment}</InputAdornment>,
        },
      }}
    />
  )
}

export function PasswordField(props: Omit<FormFieldProps, 'type' | 'endAdornment'>) {
  const [visible, setVisible] = useState(false)
  return (
    <FormField
      {...props}
      type={visible ? 'text' : 'password'}
      endAdornment={
        <IconButton
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((v) => !v)}
          edge="end"
          size="small"
        >
          {visible ? <EyeOffIcon fontSize="small" /> : <EyeIcon fontSize="small" />}
        </IconButton>
      }
    />
  )
}
