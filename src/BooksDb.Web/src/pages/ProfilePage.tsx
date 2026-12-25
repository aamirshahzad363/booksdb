import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, CircleUserRound, LogOut, Save, Trash2 } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { changeOwnPassword, deleteMe, getMe, updateMe } from '../api/users.ts'
import { getErrorMessage } from '../api/client.ts'
import { useAuth } from '../auth/useAuth.ts'
import { ErrorState, LoadingState } from '../components/Feedback.tsx'
import type { UserProfile } from '../types.ts'
import { AppLink } from '../components/AppLink.tsx'

export function ProfilePage() {
  const { token, user, updateUser, signOut } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [accountDeleted, setAccountDeleted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    if (token) {
      getMe(token, controller.signal)
        .then((current) => {
          if (controller.signal.aborted) return
          setProfile(current)
          updateUser(current)
        })
        .catch((requestError: unknown) => {
          if (!controller.signal.aborted) setError(getErrorMessage(requestError))
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }
    return () => controller.abort()
  }, [token, updateUser])

  const loadProfile = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const current = await getMe(token)
      setProfile(current)
      updateUser(current)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [token, updateUser])

  if (accountDeleted) return <Navigate to="/" replace />
  if (!token || !user) return <Navigate to="/login" replace state={{ from: '/profile' }} />
  if (loading) return <LoadingState label="Opening your profile…" />
  if (error) return <ErrorState message={error} onRetry={() => void loadProfile()} />
  if (!profile) return <ErrorState message="Your profile could not be loaded." />

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile || !token) return
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const updated = await updateMe(token, {
        username: profile.username.trim(),
        email: profile.email.trim(),
        firstName: profile.firstName?.trim() || null,
        lastName: profile.lastName?.trim() || null,
      })
      setProfile(updated)
      updateUser(updated)
      setNotice('Your profile has been updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!token || !window.confirm('Delete your account? This cannot be undone.')) return
    setError(null)
    try {
      await deleteMe(token)
      setAccountDeleted(true)
      signOut()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    setPasswordNotice(null)
    setError(null)
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    if (newPassword.length < 12) {
      setError('Use at least 12 characters for the new password.')
      return
    }
    setChangingPassword(true)
    try {
      await changeOwnPassword(token, { currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordNotice('Your password has been changed.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <section className="profile-page">
      <AppLink to="/" className="back-link"><ArrowLeft size={16} /> Back to the shelf</AppLink>
      <div className="profile-card">
        <div className="profile-heading">
          <div className="profile-avatar"><CircleUserRound size={28} /></div>
          <div><span className="eyebrow">YOUR LITTLE CORNER</span><h1>My profile</h1><p>Keep your account details up to date.</p></div>
        </div>
        {error && <div className="form-alert" role="alert">{error}</div>}
        {notice && <div className="form-success" role="status">{notice}</div>}
        <form className="form-stack profile-form" onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-field"><label className="form-label" htmlFor="profile-first">First name</label><input id="profile-first" maxLength={100} value={profile.firstName ?? ''} onChange={(event) => setProfile({ ...profile, firstName: event.target.value })} /></div>
            <div className="form-field"><label className="form-label" htmlFor="profile-last">Last name</label><input id="profile-last" maxLength={100} value={profile.lastName ?? ''} onChange={(event) => setProfile({ ...profile, lastName: event.target.value })} /></div>
          </div>
          <div className="form-field"><label className="form-label" htmlFor="profile-username">Username</label><input id="profile-username" minLength={3} maxLength={50} value={profile.username} onChange={(event) => setProfile({ ...profile, username: event.target.value })} required /></div>
          <div className="form-field"><label className="form-label" htmlFor="profile-email">Email address</label><input id="profile-email" type="email" maxLength={254} value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required /></div>
          <div className="profile-readonly"><span>Member since</span><strong>{new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong></div>
          <button type="submit" className="button button--primary" disabled={saving}><Save size={16} /> {saving ? 'Saving…' : 'Save profile'}</button>
        </form>
        <div className="profile-divider" />
        <div className="profile-session">
          <div><h2>Change password</h2><p>Use at least 12 characters.</p></div>
        </div>
        {passwordNotice && <div className="form-success" role="status">{passwordNotice}</div>}
        <form className="form-stack profile-form" onSubmit={handlePasswordChange}>
          <div className="form-field"><label className="form-label" htmlFor="current-password">Current password</label><input id="current-password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></div>
          <div className="form-row">
            <div className="form-field"><label className="form-label" htmlFor="new-password">New password</label><input id="new-password" type="password" minLength={12} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></div>
            <div className="form-field"><label className="form-label" htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" minLength={12} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></div>
          </div>
          <button type="submit" className="button button--primary" disabled={changingPassword}>{changingPassword ? 'Changing…' : 'Change password'}</button>
        </form>
        <div className="profile-divider" />
        <div className="profile-session">
          <div><h2>Account actions</h2><p>Your session is kept in memory on this device.</p></div>
          <button className="button button--outline" type="button" onClick={() => { navigate('/'); signOut() }}><LogOut size={16} /> Sign out</button>
        </div>
        <div className="delete-account">
          <div><strong>Delete account</strong><p>Remove your account and personal details permanently.</p></div>
          <button className="button button--danger-quiet" type="button" onClick={() => void handleDelete()}><Trash2 size={16} /> Delete</button>
        </div>
      </div>
    </section>
  )
}
