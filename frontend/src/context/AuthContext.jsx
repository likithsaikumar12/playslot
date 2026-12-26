import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState
} from 'react'

import {
  loginUser,
  registerUser,
  getCurrentUser
} from '../api/authApi'

import { getAvatar } from '../api/avatarApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const [avatar, setAvatar] = useState(null)
  const [avatarRevision, setAvatarRevision] = useState(0)
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const accountKey = user?.id != null ? String(user.id) + ":" + user.email : null
  const avatarUrl = avatar?.accountKey === accountKey ? avatar.url : null

  const refreshAvatar = useCallback(() => setAvatarRevision(value => value + 1), [])

  useEffect(() => {
    setAvatar(null)
    setAvatarError(false)
    if (!accountKey) {
      setAvatarLoading(false)
      return
    }

    const controller = new AbortController()
    let objectUrl = null
    setAvatarLoading(true)
    getAvatar({ signal: controller.signal })
      .then(blob => {
        if (controller.signal.aborted || !blob) return
        objectUrl = URL.createObjectURL(blob)
        setAvatar({ accountKey, url: objectUrl })
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvatarError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setAvatarLoading(false)
      })

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [accountKey, avatarRevision])


  useEffect(() => {

    const restoreSession = async () => {

      const token = localStorage.getItem('token')

      if (token) {
        try {
          const data = await getCurrentUser()
          setUser(data)
        } catch {
          localStorage.removeItem('token')
          setUser(null)
        }
      }

      setLoading(false)
    }

    restoreSession()

  }, [])

  const login = async (credentials) => {

    const data = await loginUser(credentials)

    const token = data.token || data.accessToken

    if (!token) {
      throw new Error('JWT token not received')
    }

    localStorage.setItem('token', token)

    try {
      const currentUser = await getCurrentUser()

      setUser(currentUser)

      return currentUser

    } catch (error) {

      localStorage.removeItem('token')
      setUser(null)

      throw error
    }
  }

  const register = async (data) => {
    return await registerUser(data)
  }

  // Merge server-returned profile fields only for the active account.
  // Never replace the token or copy arbitrary form fields into auth state.
  const syncProfile = useCallback((profile) => {
    setUser(current => {
      if (!current || !profile || current.id !== profile.id ||
          current.email !== profile.email) return current
      if (current.fullName === profile.fullName && current.phone === profile.phone &&
          current.enabled === profile.enabled && current.approved === profile.approved &&
          current.role === profile.role) return current
      return {
        ...current,
        fullName: profile.fullName,
        phone: profile.phone,
        enabled: profile.enabled,
        approved: profile.approved,
        role: profile.role
      }
    })
  }, [])

  const logout = () => {

    localStorage.removeItem('token')
    setUser(null)

  }

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      logout,
      syncProfile,
      avatarUrl,
      avatarLoading,
      avatarError,
      refreshAvatar,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  return useContext(AuthContext)
}