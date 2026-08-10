import { Link, useLocation } from 'react-router-dom'
import { useHousehold } from '@/context/HouseholdContext'
import { OfflineIndicator } from '@/components/OfflineIndicator'

const LINKS = [
  { to: '/mobile', label: 'Home' },
  { to: '/pet', label: 'Pet' },
  { to: '/groceries', label: 'Grocery' },
  { to: '/projects', label: 'Projects' },
  { to: '/kiosk', label: 'Kiosk' }
]

export function PageHeader({ title }: { title: string }) {
  const { household } = useHousehold()
  const location = useLocation()

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
      <div className="flex items-center justify-between px-4 pt-3">
        <h1 className="text-lg font-semibold">{title}</h1>
        <div className="flex items-center gap-2">
          <OfflineIndicator variant="light" />
          <span className="text-xs text-slate-400">{household?.name}</span>
        </div>
      </div>
      <nav className="flex gap-3 overflow-x-auto px-4 py-2 text-sm">
        {LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className={`whitespace-nowrap rounded-full px-3 py-1 ${
              location.pathname === link.to ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
