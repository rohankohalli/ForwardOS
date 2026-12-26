const navItems = [
  { icon: '⌂', label: 'Bridge', href: '#bridge' },
  { icon: '✦', label: 'Missions', href: '#missions' },
  { icon: '◎', label: 'Goals', href: '#goals' },
  { icon: '◈', label: 'Skills', href: '#skills' },
  { icon: '▤', label: 'Logbook', href: '#logbook' },
  { icon: '↗', label: 'Expeditions', href: '#expeditions' },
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
          <a className={`nav-item ${activeSection === item.label.toLowerCase() ? 'active' : ''}`} href={item.href} key={item.label} onClick={(event) => onNavigate?.(event, item.label.toLowerCase())}>
            <span className="nav-icon">{item.icon}</span>{item.label}
            {item.label === 'Missions' && <span className="nav-count">1</span>}
          </a>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="fuel-pill"><span>◉</span><div><b>{playerState?.fuelBalance ?? 0}</b><small>FUEL CELLS</small></div></div>
        <button className="profile-button" onClick={onSignOut}><span className="profile-dot">{name[0]?.toUpperCase() ?? 'P'}</span><span>{user?.email ?? 'Pilot'}</span><span className="more">↗</span></button>
      </div>
    </aside>
  )
}
