import { useState } from 'react'
import { SKILL_META } from '../lib/character.js'

const DIFFICULTY_LABEL = {
  [-1]: 'Ease In',
  0: 'Steady',
  1: 'Stretch',
}

/**
 * Phase 2 adaptive personal mission board with inline editing, swap/dismiss,
 * completion XP rewards, and explicit good / notForMe preference feedback.
 */
export default function MissionBoard({
  missions = [],
  hasSetup = false,
  busy,
  onGenerate,
  onUpdateMission,
  onCompleteMission,
}) {
  const [editingId, setEditingId] = useState(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftTarget, setDraftTarget] = useState(1)

  const activeMission = missions.find((mission) => mission.status === 'active') ?? null
  const recentCompleted = missions.filter((mission) => mission.status === 'completed').slice(0, 3)

  function beginEdit(mission) {
    setEditingId(mission.id)
    setDraftTitle(mission.title)
    setDraftTarget(mission.targetCount)
  }

  async function saveEdit(event, mission) {
    event.preventDefault()
    await onUpdateMission(mission.id, {
      title: draftTitle,
      targetCount: Number(draftTarget),
    })
    setEditingId(null)
  }

  return (
    <section className="mission-board" id="missions" aria-labelledby="missions-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PERSONAL MISSIONS · ADAPTIVE</p>
          <h2 id="missions-heading">Your current objective</h2>
        </div>
        {hasSetup && !activeMission && (
          <button type="button" className="text-button" disabled={busy} onClick={() => onGenerate()}>
            + <span>Suggest mission</span>
          </button>
        )}
      </div>

      {!activeMission ? (
        <div className="empty-card mission-empty">
          <span className="empty-icon">◈</span>
          <div>
            <h3>{hasSetup ? 'Ready for a tailored mission.' : 'Set a goal and habit to unlock adaptive missions.'}</h3>
            <p>
              {hasSetup
                ? 'Missions adapt to your current streak, weekly rhythm, and Good / Not for me ratings.'
                : 'Once you have at least one goal or habit, ForwardOS generates personal missions tuned to your pace.'}
            </p>
          </div>
          {hasSetup && (
            <button type="button" className="primary-button" disabled={busy} onClick={() => onGenerate()}>
              Generate mission <span>→</span>
            </button>
          )}
        </div>
      ) : (
        <article className={`mission-card affinity-${SKILL_META[activeMission.skill]?.color ?? 'violet'}`}>
          <div className="mission-top">
            <div className="mission-badges">
              <span className="mission-pill">{activeMission.kind === 'reduce' ? 'REDUCE' : 'BUILD'}</span>
              {activeMission.skill && (
                <span className={`mission-pill skill-${SKILL_META[activeMission.skill]?.color ?? 'violet'}`}>
                  {SKILL_META[activeMission.skill]?.icon} {activeMission.skill.toUpperCase()}
                </span>
              )}
              <span className="mission-pill muted">{DIFFICULTY_LABEL[activeMission.difficultyDelta] ?? 'Steady'}</span>
            </div>
            <span className="mission-xp">+{activeMission.xpReward} XP</span>
          </div>

          {editingId === activeMission.id ? (
            <form className="inline-form mission-edit-form" onSubmit={(event) => saveEdit(event, activeMission)}>
              <label>
                Mission title
                <input
                  required
                  maxLength="140"
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.target.value)}
                />
              </label>
              <label>
                Target count
                <select value={draftTarget} onChange={(event) => setDraftTarget(event.target.value)}>
                  {[1, 2, 3, 4, 5, 6, 7].map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>
              <div className="mission-edit-actions">
                <button className="primary-button" disabled={busy}>Save</button>
                <button type="button" className="ghost-button mission-btn" onClick={() => setEditingId(null)}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <h3>{activeMission.title}</h3>
              <p className="mission-desc">{activeMission.description}</p>
            </>
          )}

          <div className="mission-footer">
            <div className="mission-actions">
              <button
                type="button"
                className="primary-button mission-complete-btn"
                disabled={busy}
                onClick={() => onCompleteMission(activeMission)}
              >
                Complete (+{activeMission.xpReward} XP) <span>✓</span>
              </button>
              <button type="button" className="ghost-button mission-btn" disabled={busy} onClick={() => beginEdit(activeMission)}>
                Edit
              </button>
              <button type="button" className="ghost-button mission-btn" disabled={busy} onClick={() => onGenerate(activeMission.id)}>
                Swap ↻
              </button>
              <button type="button" className="ghost-button mission-btn" disabled={busy} onClick={() => onUpdateMission(activeMission.id, { status: 'dismissed' })}>
                Dismiss
              </button>
            </div>

            <div className="mission-feedback" role="group" aria-label="Mission fit feedback">
              <button
                type="button"
                className={`feedback-chip ${activeMission.feedback === 'good' ? 'active' : ''}`}
                aria-pressed={activeMission.feedback === 'good'}
                disabled={busy}
                onClick={() => onUpdateMission(activeMission.id, {
                  feedback: activeMission.feedback === 'good' ? null : 'good',
                })}
              >
                Good fit
              </button>
              <button
                type="button"
                className={`feedback-chip ${activeMission.feedback === 'notForMe' ? 'active-neg' : ''}`}
                aria-pressed={activeMission.feedback === 'notForMe'}
                disabled={busy}
                onClick={() => onUpdateMission(activeMission.id, {
                  feedback: activeMission.feedback === 'notForMe' ? null : 'notForMe',
                })}
              >
                Not for me
              </button>
            </div>
          </div>
        </article>
      )}

      {recentCompleted.length > 0 && (
        <div className="completed-missions" aria-label="Completed missions">
          {recentCompleted.map((mission) => (
            <div className="completed-mission-row" key={mission.id}>
              <span>✓</span>
              <strong>{mission.title}</strong>
              <small>+{mission.xpReward} XP</small>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
