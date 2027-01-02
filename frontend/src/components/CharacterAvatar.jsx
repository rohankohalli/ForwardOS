import { SKILL_META, getCharacterById } from '../lib/character.js'

/**
 * Framed cinematic character portrait that gains metallic/HUD evolution accents across tiers 1-5.
 */
export default function CharacterAvatar({ characterId = 'kaelen', name, level = 1, tier = 1, affinity, size = 'lg' }) {
  const character = getCharacterById(characterId)
  const resolvedAffinity = affinity ?? character.affinity
  const colorKey = SKILL_META[resolvedAffinity]?.color ?? 'coral'
  const labelName = name ?? character.name

  return (
    <div
      className={`character-portrait hero-portrait tier-${tier} affinity-${colorKey} size-${size}`}
      aria-label={`${labelName}, Level ${level} ${character.title}`}
      role="img"
    >
      <img
        className="hero-portrait-img"
        src={character.portrait}
        alt={`${character.name} — ${character.title}`}
        loading="eager"
        decoding="async"
      />
      <div className="hero-portrait-vignette" aria-hidden="true" />
      {tier >= 2 && <span className="hero-frame-corners" aria-hidden="true" />}
      {tier >= 3 && <span className="hero-frame-ring" aria-hidden="true" />}
      {tier >= 4 && <span className="hero-frame-crown" aria-hidden="true">◆</span>}
      <span className="hero-level-chip" aria-hidden="true">LV {String(level).padStart(2, '0')}</span>
    </div>
  )
}
