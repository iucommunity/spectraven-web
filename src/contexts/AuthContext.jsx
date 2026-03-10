import { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../lib/services'
import { UserModel } from '../lib/models'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null) // Firebase Auth user
  const [userDetail, setUserDetail] = useState(null) // UserModel from Firestore
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged(async (firebaseUser) => {
      setUser(firebaseUser)
      if (firebaseUser) {
        try {
          const detail = await authService.loadUserDetail()
          setUserDetail(detail)
        } catch (e) {
          console.error('Failed to load user detail:', e)
        }
      } else {
        setUserDetail(null)
        authService.meDetail = null
      }
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const refreshUser = async () => {
    const detail = await authService.loadUserDetail()
    setUserDetail(detail)
    return detail
  }

  return (
    <AuthContext.Provider value={{ user, userDetail, loading, refreshUser, setUserDetail }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
