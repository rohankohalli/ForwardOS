import { Link, NavLink } from 'react-router-dom'
import { characterProgressForXp, getCharacterById } from '../lib/character.js'

const navItems = [
  { icon: '⌂', label: 'Bridge', id: 'bridge', to: '/app', end: true },
  { icon: '◇', label: 'Missions', id: 'missions', to: '/app/missions' },
  { icon: '↗', label: 'Habits', id: 'habits', to: '/app/habits' },
  { icon: '◎', label: 'Goals', id: 'goals', to: '/app/goals' },
  { icon: '◈', label: 'Character', id: 'skills', to: '/app/skills' },
  { icon: '▤', label: 'Logbook', id: 'logbook', to: '/app/logbook' },
]

export default function NavigationSidebar({
  activeSection = 'bridge',
  onNavigate,
  user,
  playerState,
  characterId = 'kaelen',
  onSignOut,
}) {
  const name = user?.email?.split('@')[0] ?? 'Adventurer'
  const progress = characterProgressForXp(playerState?.totalXp ?? 0)
  const character = getCharacterById(characterId)

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <Link className="brand" to="/" aria-label="ForwardOS landing page">
        <span className="brand-mark">F<span>✦</span></span>
        <span className="brand-name">forward<span>os</span></span>
      </Link>

      <div className="pilot-card">
        <img className="sidebar-avatar-img" src={character.portrait} alt={`${character.name} portrait`} />
        <div>
          <p className="eyebrow">{character.name.toUpperCase()}</p>
          <strong>{name}</strong>
          <span className="rank">LV {String(progress.level).padStart(2, '0')} <i /> {progress.tier.title.toUpperCase()}</span>
        </div>
      </div>

      <nav className="nav-list" aria-label="Command Deck sections">
        <p className="eyebrow nav-label">YOUR JOURNEY</p>
        {navItems.map((item) => (
          <NavLink
            className={({ isActive }) => `nav-item ${isActive || activeSection === item.id ? 'active' : ''}`}
            to={item.to}
            end={item.end}
            key={item.label}
            onClick={() => onNavigate?.(item.id)}
          >
            <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="level-pill"><span>✦</span><div><b>LEVEL {String(progress.level).padStart(2, '0')}</b><small>{progress.tier.title.toUpperCase()} · {character.title.toUpperCase()}</small></div></div>
        <div className="profile-button"><span className="profile-dot">{name[0]?.toUpperCase() ?? 'A'}</span><span>{user?.email ?? 'Adventurer'}</span></div>
        <button className="sidebar-signout" onClick={onSignOut}><span aria-hidden="true">⇥</span> Sign out</button>
      </div>
    </aside>
  )
}
