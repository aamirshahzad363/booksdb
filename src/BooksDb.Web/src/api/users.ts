import { apiRequest } from './client.ts'
import type { AuthResponse, UserProfile, UserProfileRequest } from '../types.ts'

export function register(body: {
  username: string
  email: string
  password: string
  firstName: string
  lastName: string
}) {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function login(body: { login: string; password: string }) {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function getMe(token: string, signal?: AbortSignal) {
  return apiRequest<UserProfile>('/api/users/me', { token, signal })
}

export function updateMe(token: string, profile: UserProfileRequest) {
  return apiRequest<UserProfile>('/api/users/me', {
    method: 'PUT',
    token,
    body: JSON.stringify(profile),
  })
}

export function deleteMe(token: string) {
  return apiRequest<void>('/api/users/me', { method: 'DELETE', token })
}

export function changePassword(body: { login: string; currentPassword: string; newPassword: string }) {
  return apiRequest<AuthResponse>('/api/account/change-password', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function changeOwnPassword(token: string, body: { currentPassword: string; newPassword: string }) {
  return apiRequest<void>('/api/account/password', {
    method: 'PUT',
    token,
    body: JSON.stringify(body),
  })
}

export function createAdminUser(token: string, body: {
  username: string
  email: string
  firstName: string
  lastName: string
  password: string
  mustChangePassword: boolean
}) {
  return apiRequest<import('../types.ts').AdminUserProfile>('/api/admin/users', {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  })
}

export function listUsers(token: string, search = '') {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return apiRequest<import('../types.ts').AdminUserProfile[]>(`/api/admin/users${query}`, { token })
}

export function promoteUser(token: string, id: number) {
  return apiRequest<import('../types.ts').AdminUserProfile>(`/api/admin/users/${id}/promote`, {
    method: 'POST',
    token,
  })
}

export function demoteUser(token: string, id: number) {
  return apiRequest<import('../types.ts').AdminUserProfile>(`/api/admin/users/${id}/demote`, {
    method: 'POST',
    token,
  })
}
