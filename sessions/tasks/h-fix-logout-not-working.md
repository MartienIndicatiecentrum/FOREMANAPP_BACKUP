---
name: h-fix-logout-not-working
branch: fix/h-fix-logout-not-working
status: pending
created: 2025-10-19
---

# Fix Logout Functionality Not Working

## Problem/Goal
The logout button ("uitloggen") does not work - clicking it produces no response. Users cannot log out of the application, which is both a usability and security issue.

**Bug Details:**
- Symptom: Nothing happens when logout button is clicked
- Impact: Users cannot log out, potential security concern
- Affected areas: Unknown (need to investigate which portals are affected)

## Success Criteria
- [ ] Logout button responds when clicked
- [ ] User session is properly cleared/invalidated
- [ ] User is redirected to appropriate page after logout (login page or home)
- [ ] Logout works across all affected portals (Office/Foreman/Client)
- [ ] Browser console shows no errors during logout process
- [ ] Testing confirms logout functionality in all scenarios

## Context Manifest
<!-- Added by context-gathering agent -->

### How the Logout System Currently Works

The application uses a unified authentication system with a centralized `signOut` function in `useAuth.tsx` that all portals call. When a user clicks the logout button ("uitloggen"), the following sequence should occur:

**Step 1: Button Click Handler**
The logout button in each portal (Office, Foreman, Client) calls the `signOut` function from the `useAuth` hook:
- **Office.tsx** (line 96): `<Button variant="outline" size="sm" onClick={signOut}>`
- **Foreman.tsx** (line 119): `<Button variant="outline" size="sm" onClick={signOut}>`
- **ClientPortal.tsx** (lines 136-138): `onClick={() => { console.log('[Client Portal] Logout button clicked'); signOut(); }}`

All three portals use identical button patterns with proper event handlers.

**Step 2: signOut Function Execution** (`src/hooks/useAuth.tsx`, lines 412-460)
When `signOut()` is called, it performs these operations in sequence:

1. **Log start** (line 414): Console log "🔓 Starting sign out process..."
2. **Stop session monitoring** (line 417): Calls `stopSessionMonitoring()` to clean up idle timeout listeners
3. **Supabase auth signOut** (line 421): `await supabase.auth.signOut()` - clears server-side session
4. **localStorage clear** (line 428): `localStorage.clear()` - removes all client-side data including session tokens
5. **State reset** (lines 431-433): Resets `user`, `session`, and `userRole` to null
6. **Toast notification** (lines 436-439): Shows success message "Je bent succesvol uitgelogd"
7. **Navigation** (lines 442-445): Redirects to `/auth` after 300ms delay using `window.location.href`

**Error Recovery Path** (lines 446-459):
If any error occurs, the function:
- Logs the error to console
- Shows error toast
- **Force clears localStorage anyway** (line 455)
- **Force redirects to /auth** after 500ms (lines 456-458)

**Step 3: Session Monitoring Integration**
The `useAuth` hook integrates with `lib/session-monitor.ts` for automatic idle timeout:
- Monitors user activity events: mousedown, mousemove, keypress, scroll, touchstart, click
- 30-minute idle timeout with 5-minute warning
- Shows warning dialog via `SessionTimeoutDialog` component
- Can trigger automatic logout via `onIdle` callback (line 151-157)

### Potential Root Causes

Based on the implementation analysis, the logout button not responding could be caused by:

**1. Event Handler Not Firing (Most Likely)**
- The `onClick={signOut}` handler may not be properly bound
- React component re-rendering could be breaking the reference
- Event propagation might be blocked by parent elements
- The button might be disabled or have pointer-events disabled via CSS

**2. JavaScript Error Breaking Execution**
- An error in the `signOut` function early in execution (before console logs)
- Error in session monitoring cleanup (`stopSessionMonitoring`)
- Missing or corrupted Supabase client instance
- Promise rejection not being caught

**3. Supabase Auth Client Issues**
- Supabase client not initialized properly (missing env vars would throw error on load)
- Version incompatibility with @supabase/supabase-js@2.74.0
- Network timeout during `supabase.auth.signOut()` call
- CORS or security policy blocking the auth endpoint

**4. State Management Race Condition**
- Multiple rapid clicks causing concurrent logout attempts
- React state update after component unmount
- AuthProvider context not properly providing the signOut function
- Portal-specific routing preventing execution

**5. Browser/localStorage Issues**
- localStorage quota exceeded or disabled
- Browser security settings blocking localStorage.clear()
- Service worker or cache interfering
- Browser extension blocking the operation

### Technical Reference Details

#### Core Files & Line Numbers

**Authentication Hook** - `src/hooks/useAuth.tsx`:
- `signOut` function: lines 412-460
- `startSessionMonitoring`: lines 143-172
- `stopSessionMonitoring`: lines 174-177
- AuthContext Provider: lines 463-488
- useAuth hook export: lines 491-496

**Portal Logout Buttons**:
- **Office Portal**: `src/pages/Office.tsx` line 96
- **Foreman Portal**: `src/pages/Foreman.tsx` line 119
- **Client Portal**: `src/pages/ClientPortal.tsx` lines 133-144

**Additional Logout Locations**:
- AdminPanel: `src/pages/AdminPanel.tsx` line 193
- Index page: `src/pages/Index.tsx` line 221
- TimesheetApproval: `src/pages/TimesheetApproval.tsx` line 396
- WorkOrderApproval: `src/pages/WorkOrderApproval.tsx` line 272

**Supporting Infrastructure**:
- Session Monitor: `src/lib/session-monitor.ts` (full file)
- Supabase Client: `src/integrations/supabase/client.ts` lines 15-21
- App Routing: `src/App.tsx` (routes wrapped in AuthProvider)
- Auth Page: `src/pages/Auth.tsx` (target redirect page)

#### Function Signatures

```typescript
// Main signOut function signature
const signOut = async () => Promise<void>

// Used in all portals via destructuring
const { signOut } = useAuth();

// Button onClick pattern
<Button onClick={signOut} />
// or
<Button onClick={() => signOut()} />
```

#### Expected Console Output

When logout works correctly, console should show:
1. `🔓 Starting sign out process...`
2. `🔓 Session monitoring stopped`
3. `🔓 Supabase auth cleared`
4. `🔓 State cleared`
5. `🔓 Redirecting to home page...`

When it fails, console will show one of:
- Nothing (event handler not firing)
- Partial logs then error
- `🔓 Sign out error: [error message]`

#### Environment Requirements

- Supabase environment variables must be set in `.env`:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
- Browser must support localStorage
- No CORS restrictions on Supabase auth endpoint

#### Data Flow

```
User clicks "Uitloggen" button
  ↓
onClick handler fires signOut()
  ↓
stopSessionMonitoring() → destroySessionMonitor()
  ↓
supabase.auth.signOut() → server-side session cleared
  ↓
localStorage.clear() → all client data removed
  ↓
React state reset (user=null, session=null)
  ↓
Toast notification shown
  ↓
window.location.href = '/auth' (hard redirect)
```

### Debugging Checklist

To diagnose the specific cause:

1. **Check browser console** - Are there any errors? Which console.log statements appear?
2. **Test button click** - Add `console.log` directly in onClick to verify handler fires
3. **Inspect network tab** - Does the Supabase signOut API call get made?
4. **Check localStorage** - Is it accessible? Does clear() work?
5. **Test across portals** - Does it fail in all three portals or just one?
6. **Check session state** - Is user actually logged in when button is clicked?
7. **Verify React DevTools** - Is useAuth hook providing the signOut function?

### Related Components

- `SessionTimeoutDialog`: Shows warning before automatic logout (can also trigger manual logout)
- `PortalSwitcher`: Portal navigation (doesn't interfere with logout)
- `TestModeMenu`: Test mode controls (shouldn't affect logout)
- Client Portal has separate `useClientPortalAuth` but Client page uses main `useAuth`

## User Notes
<!-- Any specific notes or requirements from the developer -->

## Work Log
<!-- Updated as work progresses -->
- [YYYY-MM-DD] Started task, initial research
