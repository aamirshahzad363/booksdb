import { createContext } from 'react'
import type { UserProfile } from '../types.ts'

export interface AuthContextValue {
  token: string | null
  user: UserProfile | null
  acceptSession: (token: string, user: UserProfile) => void
  signIn: (login: string, password: string) => Promise<boolean>
  signUp: (input: {
    username: string
    email: string
    password: string
    firstName: string
    lastName: string
  }) => Promise<void>
  updateUser: (user: UserProfile) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
