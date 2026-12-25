export interface UserProfile {
  id: number
  username: string
  email: string
  firstName: string | null
  lastName: string | null
  role: 'User' | 'Admin'
  mustChangePassword: boolean
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  user: UserProfile
  accessToken: string
  expiresAt: string
}

export interface Book {
  id: number
  title: string
  author: string
  isbn: string | null
  description: string | null
  publisher: string | null
  publicationYear: number | null
  genre: string | null
  createdAt: string
  updatedAt: string
}

export interface BookWriteRequest {
  title: string
  author: string
  isbn: string | null
  description: string | null
  publisher: string | null
  publicationYear: number | null
  genre: string | null
}

export interface UserProfileRequest {
  username: string
  email: string
  firstName: string | null
  lastName: string | null
}

export interface AdminUserProfile {
  id: number
  username: string
  email: string
  role: 'User' | 'Admin'
  mustChangePassword: boolean
  createdAt: string
}
