import { useState, type FormEvent } from 'react'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { changePassword } from '../api/users.ts'
import { getErrorMessage } from '../api/client.ts'
import { useAuth } from '../auth/useAuth.ts'

export function ChangePasswordPage() {
  const { acceptSession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { login?: string; currentPassword?: string } | null
  const [login, setLogin] = useState(state?.login ?? '')
  const [currentPassword, setCurrentPassword] = useState(state?.currentPassword ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!state?.login && !login) {
    return <Navigate to="/login" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (newPassword !== confirmation) {
      setError('The new passwords do not match.')
      return
    }
    if (newPassword.length < 12) {
      setError('Use at least 12 characters for the new password.')
      return
    }
    setSubmitting(true)
    try {
      const response = await changePassword({
        login: login.trim(),
        currentPassword,
        newPassword,
      })
      acceptSession(response.accessToken, response.user)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-panel" style={{ minHeight: '100vh', display: 'grid', alignContent: 'center', margin: '0 auto' }}>
      <div className="auth-form-heading">
        <span className="eyebrow">FIRST-TIME SECURITY CHECK</span>
        <h2>Change your password</h2>
        <p>Choose a new password before continuing.</p>
      </div>
      <form className="form-stack" onSubmit={handleSubmit}>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <div className="form-field">
          <label className="form-label" htmlFor="change-login">Email or username</label>
          <input id="change-login" value={login} onChange={(event) => setLogin(event.target.value)} required />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="current-password">Current password</label>
          <div className="input-with-icon">
            <LockKeyhole size={18} />
            <input id="current-password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          </div>
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="new-password">New password</label>
          <input id="new-password" type="password" minLength={12} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" type="password" minLength={12} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
        </div>
        <button className="button button--primary button--wide" type="submit" disabled={submitting}>
          {submitting ? 'Changing password…' : 'Change password'} {!submitting && <ArrowRight size={17} />}
        </button>
      </form>
    </main>
  )
}
