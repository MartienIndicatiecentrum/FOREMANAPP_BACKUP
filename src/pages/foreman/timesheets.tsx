// src/pages/foreman/Timesheets.tsx
import { useEffect, useState } from 'react'
import { useUserRole } from '../../hooks/useUserRole'
import { fetchForemanTimesheets } from '../../lib/api'

export default function ForemanTimesheets() {
  const { loading, isForeman } = useUserRole()
  const [rows, setRows] = useState<any[]>([])

  useEffect(() => {
    if (loading) return
    if (!isForeman) return // eventueel redirect
    fetchForemanTimesheets().then(setRows).catch(console.error)
  }, [loading, isForeman])

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-4">Mijn dagstaten</h1>
      <ul className="space-y-2">
        {rows.map(r => (
          <li key={r.id} className="rounded border p-3">
            {r.date} – {r.status}
          </li>
        ))}
      </ul>
    </div>
  )
}
