import { useState } from 'react'
import { BookOpen, CircleUserRound, LogOut, Menu, Plus, ShieldCheck, X } from 'lucide-react'
import { Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.ts'
import { AppLink } from './AppLink.tsx'

export function AppShell() {
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  if (user?.mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }

  function handleSignOut() {
    signOut()
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-header__inner">
          <AppLink className="brand" to="/" aria-label="Bluebird Books home" onClick={() => setMenuOpen(false)}>
            <span className="brand__mark"><BookOpen size={21} strokeWidth={2} /></span>
            <span>bluebird<span className="brand__accent">books</span></span>
          </AppLink>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <nav className={`site-nav${menuOpen ? ' site-nav--open' : ''}`} aria-label="Main navigation">
            <AppLink to="/" onClick={() => setMenuOpen(false)}>Discover</AppLink>
            {user ? (
              <>
                {user.role === 'Admin' && <AppLink to="/books/new" onClick={() => setMenuOpen(false)}><Plus size={16} /> Add a book</AppLink>}
                <AppLink to="/profile" onClick={() => setMenuOpen(false)}><CircleUserRound size={16} /> My profile</AppLink>
                {user.role === 'Admin' && <AppLink to="/admin/users" onClick={() => setMenuOpen(false)}><ShieldCheck size={16} /> Manage users</AppLink>}
                <button className="nav-signout" type="button" onClick={handleSignOut}>
                  <LogOut size={16} /> Sign out
                </button>
              </>
            ) : (
              <>
                <AppLink to="/login" onClick={() => setMenuOpen(false)}>Sign in</AppLink>
                <AppLink className="button button--small" to="/register" onClick={() => setMenuOpen(false)}>Create account</AppLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="page-content" id="main-content" tabIndex={-1}><Outlet /></main>
      <footer className="site-footer">
        <span className="footer-mark"><BookOpen size={16} /> Bluebird Books</span>
        <span>A little space for your next great read.</span>
      </footer>
    </div>
  )
}
