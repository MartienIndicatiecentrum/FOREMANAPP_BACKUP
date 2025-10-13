// src/pages/office/Dashboard.tsx
import { useEffect, useState } from 'react'
import { useUserRole } from '../../hooks/useUserRole'
import { fetchOfficeOverview } from '../../lib/api'

export default function OfficeDashboard() {
  const { loading, isOffice, isAdmin } = useUserRole()
  const [rows, setRows] = useState<any[]>([])

  useEffect(() => {
    if (loading) return
    if (!isOffice && !isAdmin) return // eventueel redirect
    fetchOfficeOverview().then(setRows).catch(console.error)
  }, [loading, isOffice, isAdmin])

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-4">Kantoor – Overzicht dagstaten</h1>
      <ul className="space-y-2">
        {rows.map(r => (
          <li key={r.id} className="rounded border p-3">
            <div className="font-medium">{r.date} – {r.status}</div>
            <div className="text-sm opacity-80">
              {r.client_name} • {r.project_name} • {r.location_name}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
