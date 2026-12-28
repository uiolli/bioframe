import { NavLink, useLocation } from 'react-router-dom'
import { NAV } from '../lib/nav'

export default function AthleteNav({ athleteId }: { athleteId: number }) {
  const { pathname } = useLocation()
  const base = `/athletes/${athleteId}`
  const section = NAV.find(n => n.path && pathname.startsWith(`${base}/${n.path}`))
  return (
    <>
      <nav className="main-nav" aria-label="Sezioni">
        {NAV.map(n => <NavLink key={n.path} to={n.path ? `${base}/${n.path}` : base} end={!n.path}>{n.label}</NavLink>)}
      </nav>
      {section?.children && (
        <nav className="sub-nav" aria-label={section.label}>
          {section.children.map(c => <NavLink key={c.path} to={`${base}/${section.path}/${c.path}`}>{c.label}</NavLink>)}
        </nav>
      )}
    </>
  )
}
