import kaelenPortrait from '../assets/kaelen-bastion.jpg'
import lyraPortrait from '../assets/lyra-architect.jpg'
import sorenPortrait from '../assets/soren-conduit.jpg'

export const CHARACTER_TIERS = [
  { tier: 1, minLevel: 1, title: 'Initiate', unlock: 'Obsidian Frame' },
  { tier: 2, minLevel: 3, title: 'Strider', unlock: 'Brushed Steel Crest' },
  { tier: 3, minLevel: 5, title: 'Warden', unlock: 'Runic Telemetry Halo' },
  { tier: 4, minLevel: 8, title: 'Vanguard', unlock: 'Gilded Sigil Crown' },
  { tier: 5, minLevel: 12, title: 'Mythic', unlock: 'Solar Astral Seal' },
]

export const SKILL_META = {
  Strength: { color: 'coral', icon: '↗', rankPrefix: 'Iron' },
  Focus: { color: 'violet', icon: '◉', rankPrefix: 'Lucid' },
  Vitality: { color: 'lime', icon: '☾', rankPrefix: 'Vital' },
}

export const PLAYABLE_CHARACTERS = [
  {
    id: 'kaelen',
    name: 'Kaelen Vance',
    title: 'The Bastion',
    order: 'Vanguard Division',
    affinity: 'Strength',
    portrait: kaelenPortrait,
    motto: 'Endurance is not spectacle. It is showing up when the storm does not break.',
    lore: 'Former perimeter commander of the Outer Array. After the relay collapse, Kaelen rebuilt his discipline through measured daily exertion—proving that resilience is forged one rep, one mile, one unyielding day at a time.',
    chronicles: [
      { minLevel: 1, title: 'The Broken Wall', entry: 'You stopped waiting for a second wind and began laying brick one habit at a time.' },
      { minLevel: 3, title: 'Iron Cadence', entry: 'Momentum no longer depends on mood. Your body answers the bell before doubt speaks.' },
      { minLevel: 5, title: 'Perimeter Held', entry: 'Weeks pass without collapse; even missed days leave the foundation intact.' },
      { minLevel: 8, title: 'Forge Signal', entry: 'Others notice the quiet certainty of someone who keeps promises made in private.' },
      { minLevel: 12, title: 'Unbroken Bastion', entry: 'Discipline has become architecture. Nothing external dictates your pace.' },
    ],
  },
  {
    id: 'lyra',
    name: 'Lyra Chen',
    title: 'The Architect',
    order: 'Signal Directorate',
    affinity: 'Focus',
    portrait: lyraPortrait,
    motto: 'Attention is the scarcest currency in a noisy universe. Spend it like steel.',
    lore: 'Lead telemetry cryptographer who walked away from fragmented alert feeds to reclaim deep cognitive command. Lyra treats every uninterrupted hour as a calibrated signal cut cleanly through static.',
    chronicles: [
      { minLevel: 1, title: 'Zero Static', entry: 'You silenced one distraction and reclaimed the first quiet hour.' },
      { minLevel: 3, title: 'Clean Telemetry', entry: 'Scattered impulses give way to deliberate, repeatable focus.' },
      { minLevel: 5, title: 'Deep Horizon', entry: 'Long projects stop looking intimidating once broken into daily blocks.' },
      { minLevel: 8, title: 'Signal Sovereign', entry: 'Noise still exists; it simply no longer has root access to your mind.' },
      { minLevel: 12, title: 'The Quiet Core', entry: 'Clarity on demand. Every goal becomes a blueprint waiting to be executed.' },
    ],
  },
  {
    id: 'soren',
    name: 'Soren Solis',
    title: 'The Conduit',
    order: 'Bio-Continuum',
    affinity: 'Vitality',
    portrait: sorenPortrait,
    motto: 'Power without recovery burns the vessel. Longevity is the true edge.',
    lore: 'Field medic and endurance specialist from the Meridian Ring. Soren learned that sustained output comes from sleep, breath, and deliberate restoration—turning everyday recovery into unshakeable vitality.',
    chronicles: [
      { minLevel: 1, title: 'First Breath', entry: 'You stopped treating exhaustion as proof of effort and honored recovery.' },
      { minLevel: 3, title: 'Steady Pulse', entry: 'Sleep, movement, and hydration lock into an effortless baseline.' },
      { minLevel: 5, title: 'Vital Reserve', entry: 'Energy stops crashing mid-week; your reserves hold steady under pressure.' },
      { minLevel: 8, title: 'Living Equilibrium', entry: 'Calm under load becomes your default operating state.' },
      { minLevel: 12, title: 'Harmonic Continuum', entry: 'Vitality powers everything else—strength, focus, and the years ahead.' },
    ],
  },
]

const CHARACTER_STORAGE_KEY = 'forwardos-character'

export function getCharacterById(id) {
  return PLAYABLE_CHARACTERS.find((character) => character.id === id) ?? PLAYABLE_CHARACTERS[0]
}

export function getStoredCharacterId() {
  if (typeof window === 'undefined') return PLAYABLE_CHARACTERS[0].id
  const stored = window.localStorage.getItem(CHARACTER_STORAGE_KEY)
  return PLAYABLE_CHARACTERS.some((character) => character.id === stored) ? stored : PLAYABLE_CHARACTERS[0].id
}

export function setStoredCharacterId(id) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(CHARACTER_STORAGE_KEY, getCharacterById(id).id)
}

const SKILL_CLASSES = {
  Strength: {
    archetype: 'Vanguard',
    affinity: 'Strength',
    flavor: 'Forged through physical momentum and consistent daily effort.',
  },
  Focus: {
    archetype: 'Sage',
    affinity: 'Focus',
    flavor: 'Sharpened by deliberate attention and deep, steady work.',
  },
  Vitality: {
    archetype: 'Guardian',
    affinity: 'Vitality',
    flavor: 'Sustained by energy, recovery, and restorative rhythms.',
  },
}

export function xpRequiredForLevel(targetLevel) {
  const safeTarget = Math.max(1, Math.trunc(targetLevel))
  let total = 0
  for (let level = 1; level < safeTarget; level += 1) {
    total += 100 * level
  }
  return total
}

export function characterProgressForXp(totalXp) {
  const safeTotal = Math.max(0, Math.trunc(totalXp))
  let intoXp = safeTotal
  let level = 1
  let nextLevelXp = 100

  while (intoXp >= nextLevelXp) {
    intoXp -= nextLevelXp
    level += 1
    nextLevelXp = 100 * level
  }

  let tier = CHARACTER_TIERS[0]
  for (const entry of CHARACTER_TIERS) {
    if (level >= entry.minLevel) tier = entry
  }
  const nextTier = CHARACTER_TIERS.find((entry) => entry.minLevel > level) ?? null
  const xpToNextTier = nextTier ? Math.max(0, xpRequiredForLevel(nextTier.minLevel) - safeTotal) : 0

  return {
    totalXp: safeTotal,
    level,
    intoXp,
    nextLevelXp,
    remainingXp: nextLevelXp - intoXp,
    progressPercent: Math.round((intoXp / nextLevelXp) * 100),
    tier,
    nextTier,
    xpToNextTier,
  }
}

export function characterClassForSkills(skills = []) {
  const ordered = ['Strength', 'Focus', 'Vitality'].map((skill) => ({
    skill,
    xp: skills.find((entry) => entry.skill === skill)?.xp ?? 0,
  }))
  const maxXp = Math.max(...ordered.map((entry) => entry.xp))
  const leaders = ordered.filter((entry) => entry.xp === maxXp)

  if (maxXp <= 0 || leaders.length !== 1) {
    return {
      archetype: 'Wayfarer',
      affinity: leaders[0]?.skill ?? 'Strength',
      flavor: 'Your character evolves alongside the skills you practice most.',
    }
  }

  return SKILL_CLASSES[leaders[0].skill]
}

export function skillRankTitle(level) {
  if (level >= 10) return 'Mythic'
  if (level >= 6) return 'Master'
  if (level >= 3) return 'Adept'
  return 'Apprentice'
}
