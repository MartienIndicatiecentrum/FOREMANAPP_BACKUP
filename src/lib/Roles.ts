export type AppRole = 'FOREMAN' | 'OFFICE' | 'ADMIN'

export interface AppUser {
  id: string
  email: string | null
  role: AppRole | null
}

/**
 * Haalt de applicatierol op uit public.user_roles.
 * Let op: één gebruiker kan meerdere rollen hebben – kies prioriteit ADMIN > OFFICE > FOREMAN.
 */
export async function getUserRole(userId: string): Promise<AppRole | null> {
  const { data, error } = await import('./supabaseClient').then(({ supabase }) =>
    supabase.from('user_roles').select('role').eq('user_id', userId)
  )
  if (error) throw error
  if (!data?.length) return null

  const roles = data.map(r => r.role as AppRole)
  if (roles.includes('ADMIN')) return 'ADMIN'
  if (roles.includes('OFFICE')) return 'OFFICE'
  if (roles.includes('FOREMAN')) return 'FOREMAN'
  return null
}

/** Helper: geef een booleaanse rolstructuur terug voor UI-routing. */
export async function getRoleFlags(userId: string) {
  const role = await getUserRole(userId)
  return {
    role,
    isAdmin: role === 'ADMIN',
    isOffice: role === 'OFFICE' || role === 'ADMIN',
    isForeman: role === 'FOREMAN',
  }
}
