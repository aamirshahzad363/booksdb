import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'

interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string
  children: React.ReactNode
}

export function AppLink({ to, onClick, children, ...props }: AppLinkProps) {
  const navigate = useNavigate()

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    onClick?.(event)
    navigate(to)
  }

  return (
    <a {...props} href={to} onClick={handleClick}>
      {children}
    </a>
  )
}
