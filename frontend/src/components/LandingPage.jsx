import { useState } from 'react'
import { Link } from 'react-router-dom'
import SiteNavbar from './SiteNavbar.jsx'
import AuthScreen from './AuthScreen.jsx'
import ThemePicker from './ThemePicker.jsx'
import CharacterAvatar from './CharacterAvatar.jsx'
import {
  CHARACTER_TIERS,
  PLAYABLE_CHARACTERS,
  SKILL_META,
  characterProgressForXp,
  getCharacterById,
  skillRankTitle,
} from '../lib/character.js'

const PILLARS = [
  {
    icon: '◎',
    color: 'coral',
    eyebrow: '01 · DIRECTED STRENGTH',
    title: 'Habits forge real attributes',
    copy: 'Every good habit anchors to a goal in Strength, Focus, or Vitality with a weekly target from 1 to 7 days.',
  },
  {
    icon: '✦',
    color: 'violet',
    eyebrow: '02 · APPEND-ONLY PROGRESSION',
    title: 'Permanent XP, zero wipeouts',
    copy: 'Log today or yesterday to earn 20–30 XP per action. Missed weeks gently reduce streaks without deleting earned levels or lore.',
  },
  {
    icon: '☾',
    color: 'lime',
    eyebrow: '03 · HONEST REFLECTION',
    title: 'Penalty-free weekly reviews',
    copy: 'Check in on habits you want to reduce after each week ends. Reviews record the truth and never deduct XP.',
  },
]

const PREVIEW_SKILLS = [
  { name: 'Strength', xp: 420 },
  { name: 'Focus', xp: 310 },
  { name: 'Vitality', xp: 180 },
]

export default function LandingPage({
  user,
  game,
  theme,
  onThemeChange,
  characterId = 'kaelen',
  onSelectCharacter,
  onAuthenticate,
  onSignOut,
  busy,
  error,
}) {
  const [previewTier, setPreviewTier] = useState(3)
  const selectedCharacter = getCharacterById(characterId)
  const characterName = user?.email?.split('@')[0] ?? selectedCharacter.name
  const totalXp = game?.playerState?.totalXp ?? 0
  const selectedTierMeta = CHARACTER_TIERS.find((entry) => entry.tier === previewTier) ?? CHARACTER_TIERS[2]

  return (
    <div className="public-shell">
      <SiteNavbar user={user} theme={theme} onThemeChange={onThemeChange} onSignOut={onSignOut} />

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <p className="eyebrow date-line">FORWARDOS · CHARACTER-DRIVEN DISCIPLINE</p>
            <h1 className="landing-title">
              Turn daily actions into <em>character progression.</em>
            </h1>
            <p className="landing-lead">
              Choose an archetype, bind your real-world habits to Strength, Focus, or Vitality, and unlock new visual tiers and chronicle chapters as you level up—without burnout loops or streak penalties.
            </p>

            <div className="landing-actions">
              {user ? (
                <Link className="primary-button landing-primary" to="/app">
                  Open Command Deck <span>→</span>
                </Link>
              ) : (
                <a className="primary-button landing-primary" href="#roster">
                  Choose your character <span>→</span>
                </a>
              )}
              <Link className="ghost-button" to="/how-it-works">
                How progression works
              </Link>
            </div>

            <dl className="landing-metrics">
              <div>
                <dt>PLAYABLE ROSTER</dt>
                <dd>3 Archetypes · 5 Lore Chapters</dd>
              </div>
              <div>
                <dt>DAILY WINDOW</dt>
                <dd>Today &amp; yesterday only</dd>
              </div>
              <div>
                <dt>MISSED WEEKS</dt>
                <dd>0 XP lost · append-only ledger</dd>
              </div>
            </dl>
          </div>

          <div className="landing-hero-panel">
            {user ? (
              <section className="auth-card pilot-ready-card" aria-label="Signed in character">
                <div className="hero-selected-chip">
                  <img src={selectedCharacter.portrait} alt="" className="hero-selected-thumb" />
                  <div>
                    <p className="eyebrow">ACTIVE ARCHETYPE</p>
                    <strong>{selectedCharacter.name} · {selectedCharacter.title}</strong>
                  </div>
                </div>
                <h2>Welcome back, <em>{characterName}.</em></h2>
                <p className="auth-copy">
                  Your character dossier is synced with <strong>{totalXp} XP</strong> across your active goals and habits.
                </p>
                <div className="pilot-ready-actions">
                  <Link className="primary-button" to="/app">
                    Continue to Command Deck <span>→</span>
                  </Link>
                  <Link className="ghost-button" to="/app/logbook">
                    View Logbook
                  </Link>
                </div>
              </section>
            ) : (
              <div className="hero-auth-stack">
                <div className="hero-selected-banner">
                  <img src={selectedCharacter.portrait} alt="" className="hero-selected-thumb" />
                  <div>
                    <p className="eyebrow">SELECTED CHARACTER · {selectedCharacter.affinity.toUpperCase()}</p>
                    <strong>{selectedCharacter.name} — {selectedCharacter.title}</strong>
                  </div>
                  <a href="#roster" className="hero-change-link">Change</a>
                </div>
                <AuthScreen embedded onSubmit={onAuthenticate} busy={busy} error={error} />
              </div>
            )}
          </div>
        </section>

        <section className="landing-section" id="roster" aria-labelledby="roster-heading">
          <div className="landing-section-head">
            <p className="eyebrow">CHARACTER SELECTION · CHOOSE YOUR LINEAGE</p>
            <h2 id="roster-heading">Select who you step into the world as.</h2>
          </div>

          <div className="roster-grid">
            {PLAYABLE_CHARACTERS.map((character) => {
              const isSelected = character.id === selectedCharacter.id
              const skillMeta = SKILL_META[character.affinity]
              return (
                <article
                  key={character.id}
                  className={`roster-card affinity-${skillMeta.color} ${isSelected ? 'selected' : ''}`}
                >
                  <div className="roster-media">
                    <img
                      src={character.portrait}
                      alt={`${character.name} — ${character.title}`}
                      className="roster-portrait"
                      loading="lazy"
                    />
                    <span className={`roster-skill-badge ${skillMeta.color}`}>
                      {skillMeta.icon} {character.affinity}
                    </span>
                  </div>

                  <div className="roster-body">
                    <p className="eyebrow">{character.order.toUpperCase()}</p>
                    <h3>{character.name} <span>{character.title}</span></h3>
                    <blockquote className="roster-motto">“{character.motto}”</blockquote>
                    <p className="roster-lore">{character.lore}</p>
                    <button
                      type="button"
                      className={`roster-select-btn ${isSelected ? 'selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => onSelectCharacter?.(character.id)}
                    >
                      {isSelected ? '✓ Selected Archetype' : `Choose ${character.name.split(' ')[0]} →`}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <section className="landing-section landing-showcase" aria-labelledby="showcase-heading">
          <div className="landing-section-head">
            <p className="eyebrow">LORE CHRONICLES &amp; TIER EVOLUTION</p>
            <h2 id="showcase-heading">{selectedCharacter.name}’s progression path.</h2>
          </div>

          <div className={`character-dossier affinity-${SKILL_META[selectedCharacter.affinity].color}`}>
            <div className="dossier-heading">
              <div>
                <p className="eyebrow">{selectedCharacter.order.toUpperCase()} · LORE &amp; VISUAL TIERS</p>
                <h3>Preview frame upgrades &amp; unlocked story chapters</h3>
              </div>
              <span className="dossier-rank">LV {String(selectedTierMeta.minLevel).padStart(2, '0')} · {selectedTierMeta.title.toUpperCase()}</span>
            </div>

            <div className="preview-controls" role="group" aria-label="Preview evolution tier">
              <div className="preview-control-group">
                {CHARACTER_TIERS.map((entry) => (
                  <button
                    key={entry.tier}
                    type="button"
                    className={`preview-pill ${previewTier === entry.tier ? 'active' : ''}`}
                    onClick={() => setPreviewTier(entry.tier)}
                  >
                    Lv {entry.minLevel} · {entry.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="dossier-body">
              <CharacterAvatar
                characterId={selectedCharacter.id}
                name={selectedCharacter.name}
                level={selectedTierMeta.minLevel}
                tier={previewTier}
                affinity={selectedCharacter.affinity}
              />

              <div className="character-identity">
                <p className="eyebrow">{selectedTierMeta.title.toUpperCase()} · {selectedTierMeta.unlock.toUpperCase()}</p>
                <h3>{selectedCharacter.title}</h3>
                <p className="character-flavor">{selectedCharacter.lore}</p>
                <div className="character-xp">
                  <div><span>LEVEL PROGRESS</span><b>240 / 500 XP</b></div>
                  <div className="character-xp-track"><i style={{ width: '48%' }} /></div>
                  <small>Unlocks {selectedTierMeta.unlock} at Level {selectedTierMeta.minLevel}</small>
                </div>
              </div>

              <div className="character-attributes">
                <p className="eyebrow">ATTRIBUTES</p>
                {PREVIEW_SKILLS.map((skill) => {
                  const progress = characterProgressForXp(skill.xp)
                  const meta = SKILL_META[skill.name]
                  return (
                    <div className="attribute-row" key={skill.name}>
                      <span className={`attribute-icon ${meta.color}`}>{meta.icon}</span>
                      <div className="attribute-main">
                        <div><strong>{skill.name}</strong><b>LV {String(progress.level).padStart(2, '0')} · {skillRankTitle(progress.level)}</b></div>
                        <div className="attribute-track"><i className={meta.color} style={{ width: `${progress.progressPercent}%` }} /></div>
                        <small>{progress.intoXp} / {progress.nextLevelXp} XP</small>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="chronicle-grid" aria-label="Character lore chronicles">
              {selectedCharacter.chronicles.map((chapter, index) => {
                const unlocked = selectedTierMeta.minLevel >= chapter.minLevel
                return (
                  <article className={`chronicle-card ${unlocked ? 'unlocked' : 'locked'}`} key={chapter.title}>
                    <div className="chronicle-head">
                      <span>CHAPTER 0{index + 1} · LV {String(chapter.minLevel).padStart(2, '0')}</span>
                      <b>{unlocked ? 'UNLOCKED' : 'LOCKED'}</b>
                    </div>
                    <h4>{chapter.title}</h4>
                    <p>{unlocked ? chapter.entry : `Reach Level ${chapter.minLevel} to unlock this lore entry.`}</p>
                  </article>
                )
              })}
            </div>
          </div>

          <ThemePicker selected={theme} onSelect={onThemeChange} />
        </section>

        <section className="landing-section" aria-labelledby="core-loop-heading">
          <div className="landing-section-head">
            <p className="eyebrow">THE CORE SYSTEM</p>
            <h2 id="core-loop-heading">Built for longevity, not streak anxiety.</h2>
          </div>

          <div className="pillar-grid">
            {PILLARS.map((pillar) => (
              <article className="pillar-card" key={pillar.title}>
                <div className={`habit-icon ${pillar.color}`}>{pillar.icon}</div>
                <p className="eyebrow">{pillar.eyebrow}</p>
                <h3>{pillar.title}</h3>
                <p>{pillar.copy}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="bottom-note"><span>✦</span> YOUR PROGRESS IS BECOMING PART OF WHO YOU ARE.</div>
          <nav className="footer-links" aria-label="Footer">
            <Link to="/">Overview</Link>
            <Link to="/how-it-works">How it works</Link>
            <Link to={user ? '/app' : '/login'}>{user ? 'Command Deck' : 'Sign in'}</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
