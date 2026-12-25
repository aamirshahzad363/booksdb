import { useEffect, useState } from 'react'
import { Search, ShieldCheck, UserRound } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client.ts'
import { createAdminUser, demoteUser, listUsers, promoteUser } from '../api/users.ts'
import { useAuth } from '../auth/useAuth.ts'
import { ErrorState, LoadingState } from '../components/Feedback.tsx'
import type { AdminUserProfile } from '../types.ts'

export function AdminUsersPage() {
  const { token, user, signOut } = useAuth()
  const navigate = useNavigate()
  const [users, setUsers] = useState<AdminUserProfile[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [promotingId, setPromotingId] = useState<number | null>(null)
  const [demotingId, setDemotingId] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    password: '',
    mustChangePassword: true,
  })
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!token || user?.role !== 'Admin') return
    listUsers(token)
      .then(setUsers)
      .catch((requestError: unknown) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }, [token, user?.role])

  if (!token || user?.role !== 'Admin') {
    return <Navigate to="/" replace />
  }

  async function runSearch() {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      setUsers(await listUsers(token, search))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  async function promote(id: number) {
    if (!token || !window.confirm('Promote this user to administrator?')) return
    setPromotingId(id)
    setError(null)
    try {
      const promoted = await promoteUser(token, id)
      setUsers((current) => current.map((item) => item.id === promoted.id ? promoted : item))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setPromotingId(null)
    }
  }

  async function demote(id: number) {
    if (!token || !window.confirm('Demote this administrator to a normal user?')) return
    setDemotingId(id)
    setError(null)
    try {
      const demoted = await demoteUser(token, id)
      setUsers((current) => current.map((item) => item.id === demoted.id ? demoted : item))
      if (user?.id === demoted.id) {
        signOut()
        navigate('/', { replace: true })
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setDemotingId(null)
    }
  }

  async function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    setCreating(true)
    setError(null)
    try {
      const created = await createAdminUser(token, createForm)
      setUsers((current) => [created, ...current.filter((item) => item.id !== created.id)])
      setCreateForm({ username: '', email: '', firstName: '', lastName: '', password: '', mustChangePassword: true })
      setCreateOpen(false)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="profile-page" style={{ maxWidth: 960 }}>
      <div className="profile-card">
        <div className="profile-heading">
          <div className="profile-avatar"><ShieldCheck size={28} /></div>
          <div><span className="eyebrow">ADMINISTRATION</span><h1>User access</h1><p>Search for users and promote accounts to administrator.</p></div>
        </div>
        <button className="button button--primary" type="button" onClick={() => setCreateOpen((open) => !open)}>
          {createOpen ? 'Cancel' : 'Add new user'}
        </button>
        {createOpen && (
          <form className="form-stack" style={{ margin: '18px 0' }} onSubmit={createUser}>
            <div className="form-row">
              <div className="form-field"><label className="form-label" htmlFor="create-first">First name</label><input id="create-first" value={createForm.firstName} onChange={(event) => setCreateForm((current) => ({ ...current, firstName: event.target.value }))} required /></div>
              <div className="form-field"><label className="form-label" htmlFor="create-last">Last name</label><input id="create-last" value={createForm.lastName} onChange={(event) => setCreateForm((current) => ({ ...current, lastName: event.target.value }))} required /></div>
            </div>
            <div className="form-row">
              <div className="form-field"><label className="form-label" htmlFor="create-username">Username</label><input id="create-username" minLength={3} maxLength={50} value={createForm.username} onChange={(event) => setCreateForm((current) => ({ ...current, username: event.target.value }))} required /></div>
              <div className="form-field"><label className="form-label" htmlFor="create-email">Email address</label><input id="create-email" type="email" maxLength={254} value={createForm.email} onChange={(event) => setCreateForm((current) => ({ ...current, email: event.target.value }))} required /></div>
            </div>
            <div className="form-field"><label className="form-label" htmlFor="create-password">Initial password</label><input id="create-password" type="password" minLength={12} value={createForm.password} onChange={(event) => setCreateForm((current) => ({ ...current, password: event.target.value }))} required /></div>
            <label className="form-label"><input type="checkbox" checked={createForm.mustChangePassword} onChange={(event) => setCreateForm((current) => ({ ...current, mustChangePassword: event.target.checked }))} /> Require password change on first login</label>
            <button className="button button--primary" type="submit" disabled={creating}>{creating ? 'Creating…' : 'Create user'}</button>
          </form>
        )}
        <div className="catalog-toolbar" style={{ marginBottom: 20 }}>
          <label className="search-field">
            <Search size={18} />
            <span className="sr-only">Search users</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void runSearch() }} placeholder="Search username or email…" />
          </label>
          <button className="button button--primary" type="button" onClick={() => void runSearch()}>Search</button>
        </div>
        {error && <ErrorState message={error} />}
        {loading && <LoadingState label="Loading users…" />}
        {!loading && !error && (
          <div className="admin-user-list">
            {users.map((item) => (
              <div className="admin-user-row" key={item.id}>
                <div className="profile-avatar" style={{ width: 42, height: 42, flexBasis: 42 }}><UserRound size={20} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{item.username}</strong>
                  <p style={{ margin: '3px 0 0', color: '#78899a', fontSize: 12, overflowWrap: 'anywhere' }}>{item.email}</p>
                </div>
                <span className={`genre-pill${item.role === 'Admin' ? '' : ''}`}>{item.role}</span>
                {item.role === 'User' ? (
                  <button className="button button--outline" type="button" disabled={promotingId === item.id} onClick={() => void promote(item.id)}>
                    {promotingId === item.id ? 'Promoting…' : 'Promote'}
                  </button>
                ) : (
                  <button className="button button--danger-quiet" type="button" disabled={demotingId === item.id} onClick={() => void demote(item.id)}>
                    {demotingId === item.id ? 'Demoting…' : 'Demote'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
