import { SvgIcon, type SvgIconProps } from '@mui/material'

export function EyeIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" />
    </SvgIcon>
  )
}

export function EyeOffIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M3.3 2 2 3.3l3.2 3.2C3.6 7.8 2.5 9.6 2 12c1 2.5 5 7 10 7 1.8 0 3.4-.6 4.8-1.4l3.9 3.9 1.3-1.3L3.3 2zM12 16.5A4.5 4.5 0 0 1 7.5 12c0-.8.2-1.5.5-2.1l1.6 1.6a2.5 2.5 0 0 0 2.9 2.9l1.6 1.6c-.6.3-1.3.5-2.1.5zM12 5c-1.3 0-2.6.3-3.7.8l2 2c.5-.2 1.1-.3 1.7-.3a4.5 4.5 0 0 1 4.5 4.5c0 .6-.1 1.2-.3 1.7l3 3c1.4-1.2 2.4-2.6 2.8-3.7-1-2.5-5-7-10-7z" />
    </SvgIcon>
  )
}

export function UserIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4 0-8 2-8 5v2h16v-2c0-3-4-5-8-5z" />
    </SvgIcon>
  )
}

export function LockIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M17 9V7A5 5 0 0 0 7 7v2H5v12h14V9h-2zm-8-2a3 3 0 0 1 6 0v2H9V7zm3 10.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
    </SvgIcon>
  )
}

export function WarehouseIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 2 2 7v15h4V11h12v11h4V7L12 2zM8 13v2h8v-2H8zm0 4v2h8v-2H8zm0 4v1h8v-1H8z" />
    </SvgIcon>
  )
}
