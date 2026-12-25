import { useCallback, useMemo, useState } from 'react'
import * as usersApi from '../api/users.ts'
import type { UserProfile } from '../types.ts'
import { AuthContext } from './AuthContext.ts'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<UserProfile | null>(null)

  const acceptSession = useCallback((accessToken: string, profile: UserProfile) => {
    setToken(accessToken)
    setUser(profile)
  }, [])

  const signIn = useCallback(async (login: string, password: string) => {
    const response = await usersApi.login({ login, password })
    if (response.user.mustChangePassword) {
      setUser(response.user)
      setToken(null)
      return true
    }
    acceptSession(response.accessToken, response.user)
    return false
  }, [acceptSession])

  const signUp = useCallback(async (input: {
    username: string
    email: string
    password: string
    firstName: string
    lastName: string
  }) => {
    const response = await usersApi.register(input)
    acceptSession(response.accessToken, response.user)
    return
  }, [acceptSession])

  const updateUser = useCallback((profile: UserProfile) => setUser(profile), [])
  const signOut = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ token, user, acceptSession, signIn, signUp, updateUser, signOut }),
    [token, user, acceptSession, signIn, signUp, updateUser, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
