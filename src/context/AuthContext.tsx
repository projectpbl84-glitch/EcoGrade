
import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react'

import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export type Profile = {
  id: string
  school_id: string
  class_id: string | null
  full_name: string
  role: 'student' | 'teacher' | 'admin'
  balance: number
  total_earned: number
  is_active: boolean
}

type AuthContextType = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  profileError: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
)

export function AuthProvider({
  children
}: {
  children: ReactNode
}) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [initialized, setInitialized] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  const userId = session?.user.id

  useEffect(() => {
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession)
        setInitialized(true)
      })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let cancelled = false

    setProfile(null)
    setProfileError(null)

    if (!userId) {
      setProfileLoading(false)
      return
    }

    setProfileLoading(true)

    async function loadProfile() {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId!)
          .eq('is_active', true)
          .maybeSingle()

        if (cancelled) return

        if (error) throw error

        if (!data) {
          setProfileError(
            'Профиль не найден или аккаунт отключён.'
          )
          return
        }

        setProfile(data as Profile)

      } catch {
        if (!cancelled) {
          setProfileError(
            'Не удалось загрузить профиль. Попробуй войти снова.'
          )
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      cancelled = true
    }
  }, [userId])

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    })

    if (error) throw error
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()

    if (error) throw error

    setSession(null)
    setProfile(null)
    setProfileError(null)
  }

  const loading =
    !initialized ||
    profileLoading ||
    Boolean(
      userId &&
      profile?.id !== userId &&
      !profileError
    )

  return (
    <AuthContext.Provider
      value={{
        session,
        profile: profile?.id === userId ? profile : null,
        loading,
        profileError,
        signIn,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}
