import { useState } from 'react'
import NavigationSidebar from './components/NavigationSidebar.jsx'
import CommandDeck from './components/CommandDeck.jsx'
import './App.css'

function App() {
  const [activeSection, setActiveSection] = useState('bridge')

  function navigateTo(event, section) {
    event.preventDefault()
    showSection(section)
  }

  function showSection(section) {
    setActiveSection(section)
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="app-shell">
      <NavigationSidebar activeSection={activeSection} onNavigate={navigateTo} />
      <section className="main-panel" id="bridge">
        <header className="topbar">
          <div className="breadcrumb"><span>SECTOR 01</span><b>/</b><strong>{activeSection.toUpperCase()}</strong></div>
          <div className="topbar-right"><span className="sync-status"><i /> ALL SYSTEMS NOMINAL</span><button className="help-button" aria-label="Help">?</button></div>
        </header>
        <CommandDeck onNavigate={showSection} />
      </section>
    </main>
  )
}

export default App
