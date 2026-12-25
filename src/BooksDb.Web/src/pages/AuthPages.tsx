import { useState, type FormEvent } from 'react'
import { ArrowRight, BookOpen, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError, getErrorMessage } from '../api/client.ts'
import { useAuth } from '../auth/useAuth.ts'
import { AppLink } from '../components/AppLink.tsx'

function AuthLayout({ children, variant }: { children: React.ReactNode; variant: 'login' | 'register' }) {
  return (
    <section className="auth-layout">
      <div className="auth-aside">
        <AppLink to="/" className="auth-aside__brand"><BookOpen size={22} /> bluebird<span>books</span></AppLink>
        <div className="auth-aside__quote">
          <span className="eyebrow">A SHELF OF YOUR OWN</span>
          <h1>{variant === 'login' ? 'Welcome back to your happy place.' : 'Good books are even better shared.'}</h1>
          <p>{variant === 'login' ? 'Your next favorite read is right where you left it.' : 'Join readers making room for the books they love.'}</p>
          <span className="auth-aside__ornament" aria-hidden="true">✳</span>
        </div>
        <span className="auth-aside__footer">A quiet place for curious minds.</span>
      </div>
      <div className="auth-panel">{children}</div>
    </section>
  )
}

function PasswordInput({ id, value, onChange, autoComplete, minLength }: {
  id: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  minLength?: number
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-wrap">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        minLength={minLength}
        required
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? 'Hide password' : 'Show password'}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  )
}

export function LoginPage() {
  const { signIn, user } = useAuth()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/'

  if (user && !user.mustChangePassword) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const mustChangePassword = await signIn(login.trim(), password)
      navigate(mustChangePassword ? '/change-password' : redirectTo, {
        replace: true,
        state: mustChangePassword ? { login: login.trim(), currentPassword: password } : undefined,
      })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout variant="login">
      <div className="auth-form-heading">
        <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
        <h2>Welcome back</h2>
        <p>Sign in to your Bluebird Books account.</p>
      </div>
      <form className="form-stack" onSubmit={handleSubmit}>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <label className="form-label" htmlFor="login">Email or username</label>
        <div className="input-with-icon"><Mail size={18} /><input id="login" autoComplete="username" value={login} onChange={(event) => setLogin(event.target.value)} required /></div>
        <div className="field-heading"><label className="form-label" htmlFor="password">Password</label></div>
        <div className="input-with-icon"><LockKeyhole size={18} /><PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" /></div>
        <button className="button button--primary button--wide" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'} {!submitting && <ArrowRight size={17} />}
        </button>
      </form>
      <p className="auth-switch">New to the shelf? <AppLink to="/register">Create an account</AppLink></p>
    </AuthLayout>
  )
}

export function RegisterPage() {
  const { signUp, user } = useAuth()
  const [form, setForm] = useState({ username: '', email: '', password: '', firstName: '', lastName: '' })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  if (user && !user.mustChangePassword) return <Navigate to="/" replace />

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await signUp(form)
      navigate('/', { replace: true })
    } catch (requestError) {
      const validationErrors = requestError instanceof ApiError
        ? Object.values(requestError.fields).flat().join(' ')
        : ''
      setError(validationErrors || getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout variant="register">
      <div className="auth-form-heading">
        <span className="eyebrow">MAKE ROOM FOR GOOD STORIES</span>
        <h2>Join the bookshelf</h2>
        <p>Create an account and start sharing your favorites.</p>
      </div>
      <form className="form-stack" onSubmit={handleSubmit}>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <div className="form-row">
          <div className="form-field"><label className="form-label" htmlFor="firstName">First name <span>(optional)</span></label><input id="firstName" autoComplete="given-name" maxLength={100} value={form.firstName} onChange={(event) => update('firstName', event.target.value)} /></div>
          <div className="form-field"><label className="form-label" htmlFor="lastName">Last name <span>(optional)</span></label><input id="lastName" autoComplete="family-name" maxLength={100} value={form.lastName} onChange={(event) => update('lastName', event.target.value)} /></div>
        </div>
        <div className="form-field"><label className="form-label" htmlFor="username">Username</label><div className="input-with-icon"><UserRound size={18} /><input id="username" autoComplete="username" minLength={3} maxLength={50} value={form.username} onChange={(event) => update('username', event.target.value)} required /></div></div>
        <div className="form-field"><label className="form-label" htmlFor="email">Email address</label><div className="input-with-icon"><Mail size={18} /><input id="email" type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(event) => update('email', event.target.value)} required /></div></div>
        <div className="form-field"><label className="form-label" htmlFor="new-password">Password</label><div className="input-with-icon"><LockKeyhole size={18} /><PasswordInput id="new-password" value={form.password} onChange={(value) => update('password', value)} autoComplete="new-password" minLength={12} /></div><small className="field-hint">Use at least 12 characters.</small></div>
        <button className="button button--primary button--wide" type="submit" disabled={submitting}>
          {submitting ? 'Creating your account…' : 'Create my account'} {!submitting && <ArrowRight size={17} />}
        </button>
      </form>
      <p className="auth-switch">Already have an account? <AppLink to="/login">Sign in</AppLink></p>
    </AuthLayout>
  )
}
