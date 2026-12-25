import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell.tsx'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx'
import { BookDetailPage, BookEditorPage } from './pages/BookPages.tsx'
import { CatalogPage } from './pages/CatalogPage.tsx'
import { ProfilePage } from './pages/ProfilePage.tsx'
import { ChangePasswordPage } from './pages/ChangePasswordPage.tsx'
import { AdminUsersPage } from './pages/AdminUsersPage.tsx'

function RoutedApp() {
  return (
    <Routes>
      <Route path="/" element={<AppShell />}>
        <Route index element={<CatalogPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="admin/users" element={<AdminUsersPage />} />
        <Route path="books/new" element={<BookEditorPage mode="create" />} />
        <Route path="books/:id/edit" element={<BookEditorPage mode="edit" />} />
        <Route path="books/:id" element={<BookDetailPage />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <RoutedApp />
      </BrowserRouter>
    </AuthProvider>
  )
}
