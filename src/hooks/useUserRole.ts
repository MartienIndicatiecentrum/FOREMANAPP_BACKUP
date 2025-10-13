import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { getRoleFlags } from '../lib/roles'

export function useUserRole() {
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [flags, setFlags] = useState<{role: any; isAdmin: boolean; isOffice: boolean; isForeman: boolean} | null>(null)

  useEffect(() => {
    let ignore = false

    async function run() {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setUserId(null)
        setFlags(null)
        setLoading(false)
        return
      }
      setUserId(user.id)
      const f = await getRoleFlags(user.id)
      if (!ignore) setFlags(f)
      setLoading(false)
    }

    run()
    const { data: sub } = supabase.auth.onAuthStateChange(() => run())
    return () => { ignore = true; sub.subscription.unsubscribe() }
  }, [])

  return { loading, userId, ...flags }
}
