const navItems = [
  { icon: '⌂', label: 'Bridge', href: '#bridge' },
  { icon: '✦', label: 'Missions', href: '#missions' },
  { icon: '◈', label: 'Skills', href: '#skills' },
  { icon: '▤', label: 'Logbook', href: '#logbook' },
]

export default function NavigationSidebar({ activeSection = 'bridge', onNavigate }) {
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
          <strong>Cadet Nova</strong>
          <span className="rank">LEVEL 04 <i /> ORBITAL TRAINEE</span>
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
        <div className="fuel-pill"><span>◉</span><div><b>34</b><small>FUEL CELLS</small></div><span className="fuel-plus">+</span></div>
        <button className="profile-button"><span className="profile-dot">N</span><span>Nova's profile</span><span className="more">···</span></button>
      </div>
    </aside>
  )
}
