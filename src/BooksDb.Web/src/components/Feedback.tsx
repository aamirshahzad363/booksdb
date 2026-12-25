import { AlertCircle, LoaderCircle } from 'lucide-react'

export function LoadingState({ label = 'Loading your shelf…' }: { label?: string }) {
  return (
    <div className="feedback feedback--loading" role="status">
      <LoaderCircle className="spinner" size={24} aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="feedback feedback--error" role="alert">
      <AlertCircle size={21} aria-hidden="true" />
      <div><strong>We hit a small snag.</strong><p>{message}</p></div>
      {onRetry && <button className="button button--outline button--small" onClick={onRetry}>Try again</button>}
    </div>
  )
}
