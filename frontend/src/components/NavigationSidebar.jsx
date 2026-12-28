const navItems = [
  { icon: '⌂', label: 'Bridge', id: 'bridge' },
  { icon: '↗', label: 'Habits', id: 'habits' },
  { icon: '◎', label: 'Goals', id: 'goals' },
  { icon: '◈', label: 'Character', id: 'skills' },
  { icon: '▤', label: 'Logbook', id: 'logbook' },
]

export default function NavigationSidebar({ activeSection = 'bridge', onNavigate, user, playerState, onSignOut }) {
  const name = user?.email?.split('@')[0] ?? 'Pilot'
  let level = 1
  let xpRemaining = Math.max(0, playerState?.totalXp ?? 0)
  while (xpRemaining >= level * 100) { xpRemaining -= level * 100; level += 1 }
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <a className="brand" href="#top" aria-label="ForwardOS home">
        <span className="brand-mark">F<span>✦</span></span>
        <span className="brand-name">forward<span>os</span></span>
      </a>

      <div className="pilot-card">
        <div className="pilot-avatar" aria-hidden="true"><span>✦</span></div>
        <div>
          <p className="eyebrow">YOUR PILOT</p>
          <strong>{name}</strong>
          <span className="rank">LEVEL {String(level).padStart(2, '0')} <i /> PILOT</span>
        </div>
      </div>

      <nav className="nav-list">
        <p className="eyebrow nav-label">YOUR UNIVERSE</p>
        {navItems.map((item) => (
          <a className={`nav-item ${activeSection === item.id ? 'active' : ''}`} href={`#${item.id}`} key={item.label} onClick={(event) => onNavigate?.(event, item.id)}>
            <span className="nav-icon">{item.icon}</span>{item.label}
          </a>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="level-pill"><span>✦</span><div><b>LEVEL {String(level).padStart(2, '0')}</b><small>CHARACTER XP</small></div></div>
        <div className="profile-button"><span className="profile-dot">{name[0]?.toUpperCase() ?? 'P'}</span><span>{user?.email ?? 'Pilot'}</span></div>
        <button className="sidebar-signout" onClick={onSignOut}><span aria-hidden="true">⇥</span> Sign out</button>
      </div>
    </aside>
  )
}
