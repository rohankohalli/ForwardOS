import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

const POPOVER_SUPPORTED = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover')

export default function SiteNavbar({ user, theme, onThemeChange, onSignOut }) {
  const location = useLocation()
  const headerRef = useRef(null)
  const innerRef = useRef(null)
  const menuRef = useRef(null)
  const lastCollapsedWidthRef = useRef(0)

  const [isWide, setIsWide] = useState(false)
  const [fallbackOpenPath, setFallbackOpenPath] = useState(null)
  const fallbackOpen = fallbackOpenPath === location.pathname

  useEffect(() => {
    const menu = menuRef.current
    if (POPOVER_SUPPORTED && menu && menu.matches(':popover-open')) {
      menu.hidePopover()
    }
  }, [location.pathname])

  useLayoutEffect(() => {
    const header = headerRef.current
    const inner = innerRef.current
    const menu = menuRef.current
    if (!header || !inner || !menu) return undefined

    let rafId = 0

    const syncLayout = (forceMeasure = false) => {
      const currentWidth = header.getBoundingClientRect().width
      if (!forceMeasure && !isWide && currentWidth <= lastCollapsedWidthRef.current) {
        return
      }

      const wasOpen = POPOVER_SUPPORTED ? menu.matches(':popover-open') : fallbackOpen
      header.classList.add('is-measuring', 'is-wide')
      if (POPOVER_SUPPORTED) menu.removeAttribute('popover')

      const fitsInline = inner.scrollWidth <= inner.clientWidth + 1
      header.classList.toggle('is-wide', fitsInline)

      if (fitsInline) {
        if (POPOVER_SUPPORTED) menu.removeAttribute('popover')
        setFallbackOpenPath(null)
      } else {
        lastCollapsedWidthRef.current = currentWidth
        if (POPOVER_SUPPORTED) {
          menu.setAttribute('popover', 'auto')
          if (wasOpen && !menu.matches(':popover-open')) {
            try { menu.showPopover() } catch { /* ignore if detached */ }
          }
        }
      }

      setIsWide(fitsInline)
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        header.classList.remove('is-measuring')
      })
    }

    syncLayout(true)

    if (typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(rafId)
    const observer = new ResizeObserver(() => syncLayout(false))
    observer.observe(header)
    observer.observe(menu)

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [user, isWide, fallbackOpen])

  function handleMenuToggle() {
    if (!POPOVER_SUPPORTED) {
      setFallbackOpenPath((openPath) => (openPath === location.pathname ? null : location.pathname))
    }
  }

  function closeMenu() {
    if (POPOVER_SUPPORTED && menuRef.current?.matches(':popover-open')) {
      menuRef.current.hidePopover()
    }
    setFallbackOpenPath(null)
  }

  const nextTheme = theme === 'aurora' ? 'deep-space' : 'aurora'

  return (
    <header
      ref={headerRef}
      className={`site-header${isWide ? ' is-wide' : ''}`}
    >
      <div className="header-inner" ref={innerRef}>
        <Link className="brand site-logo" to="/">
          <span className="brand-mark">F<span>✦</span></span>
          <span className="brand-name">forward<span>os</span></span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <button
            className="menu-button"
            type="button"
            popoverTarget={POPOVER_SUPPORTED ? 'site-menu' : undefined}
            popoverTargetAction={POPOVER_SUPPORTED ? 'toggle' : undefined}
            aria-controls="site-menu"
            aria-expanded={!isWide && !POPOVER_SUPPORTED ? fallbackOpen : undefined}
            onClick={handleMenuToggle}
          >
            <span className="menu-icon" aria-hidden="true">☰</span>
            <span>Menu</span>
          </button>

          <ul
            id="site-menu"
            ref={menuRef}
            className={`site-menu${!isWide && !POPOVER_SUPPORTED && fallbackOpen ? ' is-open' : ''}`}
          >
            <li>
              <NavLink to="/" end className="site-nav-link" onClick={closeMenu}>
                Overview
              </NavLink>
            </li>
            <li>
              <NavLink to="/how-it-works" className="site-nav-link" onClick={closeMenu}>
                How it works
              </NavLink>
            </li>
            {user ? (
              <>
                <li>
                  <NavLink to="/app" className="site-nav-link site-nav-cta" onClick={closeMenu}>
                    Command Deck →
                  </NavLink>
                </li>
                <li>
                  <button
                    type="button"
                    className="site-nav-button"
                    onClick={() => { closeMenu(); onSignOut?.() }}
                  >
                    Sign out
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink to="/login" className="site-nav-link" onClick={closeMenu}>
                    Sign in
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/signup" className="site-nav-link site-nav-cta" onClick={closeMenu}>
                    Start journey →
                  </NavLink>
                </li>
              </>
            )}
            <li>
              <button
                type="button"
                className="theme-chip"
                onClick={() => onThemeChange(nextTheme)}
                aria-label={`Switch to ${nextTheme === 'aurora' ? 'Aurora Light' : 'Obsidian Ember'} theme`}
              >
                <span aria-hidden="true">{theme === 'aurora' ? '☀' : '☾'}</span>
                <span>{theme === 'aurora' ? 'Aurora' : 'Obsidian'}</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
