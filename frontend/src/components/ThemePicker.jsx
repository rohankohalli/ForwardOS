import { THEMES } from '../styles/themes.js'

export default function ThemePicker({ selected, onSelect }) {
  return (
    <section className="theme-picker" aria-labelledby="theme-picker-title">
      <div className="theme-picker-heading">
        <div><p className="eyebrow">SET THE ATMOSPHERE</p><h2 id="theme-picker-title">Choose your universe</h2></div>
        <span className="theme-picker-hint">Tap to preview</span>
      </div>
      <div className="theme-options" role="group" aria-label="Color themes">
        {THEMES.map((theme) => <button
          className={`theme-option ${selected === theme.id ? 'selected' : ''}`}
          key={theme.id}
          type="button"
          aria-pressed={selected === theme.id}
          onClick={() => onSelect(theme.id)}
        >
          <span className={`theme-swatch theme-swatch-${theme.id}`} aria-hidden="true">
            {theme.colors.map((color) => <i key={color} style={{ backgroundColor: color }} />)}
            <b>✦</b>
          </span>
          <span className="theme-option-copy"><strong>{theme.name}</strong><small>{theme.mood}</small></span>
          <span className="theme-check" aria-hidden="true">{selected === theme.id ? '✓' : '+'}</span>
        </button>)}
      </div>
    </section>
  )
}
