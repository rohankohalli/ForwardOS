export default function SkillCard({ name, icon, level, progress, color, total }) {
  return (
    <article className="skill-card">
      <div className={`skill-icon ${color}`}>{icon}</div>
      <div className="skill-main">
        <div className="skill-title"><h3>{name}</h3><span>LVL {level}</span></div>
        <div className="progress-track"><span className={color} style={{ width: `${progress}%` }} /></div>
        <p>{total}</p>
      </div>
      <span className="skill-chevron">↗</span>
    </article>
  )
}
