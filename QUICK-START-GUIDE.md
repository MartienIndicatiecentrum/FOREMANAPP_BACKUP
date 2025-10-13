# VoormanApp Frontend - Quick Start Guide

## 🚀 Snelle Integratie (5 minuten)

### Stap 1: Wrap je App met EnvironmentValidator

**Bestand**: `src/App.tsx` of `src/main.tsx`

```tsx
import { EnvironmentValidator } from '@/components/env/EnvironmentValidator';

function App() {
  return (
    <EnvironmentValidator>
      <AuthProvider>
        <Router>
          {/* Your routes */}
        </Router>
      </AuthProvider>
    </EnvironmentValidator>
  );
}
```

### Stap 2: Voeg RoleGate toe aan Routes

**Bestand**: Routing file (bijv. `src/App.tsx`)

```tsx
import { RoleGate } from '@/components/auth/RoleGate';
import Office from '@/pages/Office';
import Foreman from '@/pages/Foreman';

<Routes>
  <Route path="/" element={<Index />} />
  <Route path="/auth" element={<Auth />} />

  {/* Office routes - alleen OFFICE en ADMIN */}
  <Route
    path="/office"
    element={
      <RoleGate allow={['OFFICE', 'ADMIN']}>
        <Office />
      </RoleGate>
    }
  />

  {/* Foreman routes - alleen FOREMAN */}
  <Route
    path="/foreman"
    element={
      <RoleGate allow={['FOREMAN']}>
        <Foreman />
      </RoleGate>
    }
  />
</Routes>
```

### Stap 3: Update Auth Flow met Redirects

**Bestand**: `src/pages/Auth.tsx`

```tsx
import { useRoleRedirect } from '@/hooks/useRoleRedirect';

function Auth() {
  const { signIn } = useAuth();
  const { redirectToRole } = useRoleRedirect();

  const handleLogin = async (email: string, password: string) => {
    const { error } = await signIn(email, password);
    if (!error) {
      // Redirect naar role-specifieke pagina
      redirectToRole();
    }
  };

  // ... rest of component
}
```

### Stap 4: Update API Calls in Components

**Voorbeeld - Office Dashboard**:
```tsx
import { fetchOfficeOverview, getDashboardStats } from '@/lib/api';
import { LoadingState, EmptyState, ErrorState } from '@/components/ui';

function OfficeDashboard() {
  const [timesheets, setTimesheets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tsData, statsData] = await Promise.all([
        fetchOfficeOverview(),
        getDashboardStats(),
      ]);
      setTimesheets(tsData);
      setStats(statsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingState message="Laden..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;
  if (!timesheets.length) return <EmptyState title="Geen dagstaten" />;

  return (/* ... */);
}
```

**Voorbeeld - Foreman Timesheets**:
```tsx
import { fetchForemanTimesheets, getTimesheetDetail } from '@/lib/api';

function ForemanTimesheets() {
  const [timesheets, setTimesheets] = useState([]);

  useEffect(() => {
    loadTimesheets();
  }, []);

  const loadTimesheets = async () => {
    const data = await fetchForemanTimesheets();
    setTimesheets(data);
  };

  // ... rest of component
}
```

---

## 🔧 Database Setup

### Controleer of View Bestaat

Login op Supabase Dashboard en voer uit:

```sql
-- Check if view exists
SELECT schemaname, viewname
FROM pg_views
WHERE viewname LIKE '%timesheets%';
```

### Optie 1: View in Public Schema (Aanbevolen)

Als de view `v_timesheets` of `v_timesheets_overview` in `office` schema staat:

```sql
-- Create alias in public schema
CREATE OR REPLACE VIEW public.v_timesheets AS
SELECT
  t.id,
  t.date,
  t.status,
  s.full_name as foreman_name,
  l.name as location_name,
  p.name as project_name,
  c.name as client_name,
  t.notes,
  t.created_at,
  t.submitted_at
FROM public.timesheets t
JOIN public.staff s ON s.id = t.foreman_id
JOIN public.locations l ON l.id = t.location_id
JOIN public.projects p ON p.id = l.project_id
JOIN public.clients c ON c.id = p.client_id;

-- Grant access
GRANT SELECT ON public.v_timesheets TO authenticated;
```

### Optie 2: Expose Office Schema

```sql
-- Expose office schema
GRANT USAGE ON SCHEMA office TO authenticated;
GRANT SELECT ON office.v_timesheets_overview TO authenticated;
```

Dan update `src/lib/api.ts`:
```tsx
export async function fetchOfficeOverview(limit = 100) {
  const { data, error } = await supabase
    .from('office.v_timesheets_overview') // Schema prefix
    .select('*')
    // ... rest
}
```

---

## 🧪 Testing

### Test Office User

1. Login als test@voormanapp.nl (of andere OFFICE user)
2. Verwacht redirect naar `/office`
3. Dashboard toont alle dagstaten
4. Kan statussen wijzigen naar LOCKED

### Test Foreman User

1. Login als foreman user
2. Verwacht redirect naar `/foreman`
3. Ziet alleen eigen dagstaten
4. Kan DRAFT/SUBMITTED bewerken
5. Test toegang tot `/office` → moet 403 geven

### Test Auth Flow

1. Logout → redirect naar `/`
2. Probeer `/office` te openen → redirect naar `/auth`
3. Login → redirect naar role-specifieke pagina

---

## 🐛 Troubleshooting

### Error: "view not found"
**Oplossing**: Voer database setup uit (zie hierboven)

### Error: "Missing environment variables"
**Oplossing**: Check `.env` bestand:
```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJxxx...
```

### Warning: "Service role key found in client"
**Oplossing**: Verwijder `VITE_SUPABASE_SERVICE_ROLE_KEY` uit `.env`

### Error: "Row Level Security policy violation"
**Oorzaak**: User heeft geen rol in `user_roles` tabel
**Oplossing**:
```sql
-- Voeg rol toe voor user
INSERT INTO public.user_roles (user_id, role)
VALUES ('user-uuid-here', 'FOREMAN');
```

### 403 op alle pagina's
**Oorzaak**: `fetchUserRole()` returned `null`
**Oplossing**: Check of user bestaat in `user_roles`:
```sql
SELECT * FROM public.user_roles WHERE user_id = 'user-uuid';
```

---

## 📋 Checklist Implementatie

- [ ] `EnvironmentValidator` toegevoegd aan App wrapper
- [ ] `RoleGate` toegevoegd aan `/office` route
- [ ] `RoleGate` toegevoegd aan `/foreman` route
- [ ] `useRoleRedirect()` geïmplementeerd in login flow
- [ ] API calls vervangen door nieuwe functies uit `src/lib/api.ts`
- [ ] UI feedback components toegevoegd (Loading/Empty/Error)
- [ ] Database view `v_timesheets` bestaat en is toegankelijk
- [ ] Alle users hebben rol in `user_roles` tabel
- [ ] Service role key verwijderd uit production `.env`
- [ ] Getest met OFFICE user
- [ ] Getest met FOREMAN user
- [ ] Getest auth flow (login/logout/refresh)
- [ ] Getest 403 pagina bij onvoldoende rechten

---

## 🎯 Belangrijkste Bestanden

### Te Updaten
- `src/App.tsx` of `src/main.tsx` - Add EnvironmentValidator
- Routing file - Add RoleGate components
- `src/pages/Auth.tsx` - Add useRoleRedirect
- Office components - Use new API calls
- Foreman components - Use new API calls

### Nieuw Toegevoegd
- `src/components/auth/RoleGate.tsx`
- `src/components/env/EnvironmentValidator.tsx`
- `src/components/ui/loading-state.tsx`
- `src/components/ui/empty-state.tsx`
- `src/components/ui/error-state.tsx`
- `src/hooks/useRoleRedirect.tsx`
- `src/lib/types.ts`

### Gewijzigd
- `src/lib/api.ts` - Volledig herschreven
- `src/hooks/useAuth.tsx` - Multi-role support

---

## 💡 Tips

1. **Development Mode**: Environment info panel rechtsonder toont config
2. **Type Safety**: Import types uit `@/lib/types` voor type checking
3. **Error Handling**: Alle API calls hebben `try/catch` nodig
4. **Loading States**: Toon altijd feedback tijdens async operations
5. **Empty States**: Geef gebruiker duidelijke volgende stap bij geen data

---

## 📞 Support

Bij vragen of problemen:
1. Check `FRONTEND-IMPLEMENTATION-COMPLETE.md` voor details
2. Check console voor TypeScript errors
3. Check Supabase logs voor RLS violations
4. Check network tab voor API errors
