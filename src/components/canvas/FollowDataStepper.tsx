import { useStore } from '../../state/store';
import { sampleObjects } from '../../data/scenarios';
import { cards } from '../../data/cards';

/**
 * Follow Data stepper (§16, §49). A compact floating panel that walks one record
 * through the architecture, answering at every hop: where the bytes live, where
 * compute happens, whether data was copied/transformed, and how fresh it is.
 */
export function FollowDataStepper() {
  const scenarioId = useStore((s) => s.scenarioId);
  const followObjectId = useStore((s) => s.followObjectId);
  const step = useStore((s) => s.followStep);
  const next = useStore((s) => s.followNext);
  const prev = useStore((s) => s.followPrev);
  const stop = useStore((s) => s.stopFollow);

  if (!followObjectId) return null;
  const obj = sampleObjects[scenarioId]?.[followObjectId];
  if (!obj) return null;

  const clamped = Math.min(step, obj.steps.length - 1);
  const s = obj.steps[clamped];
  const card = cards.get(s.card);
  const bytesCard = s.bytesLiveAt ? cards.get(s.bytesLiveAt) : null;
  const computeCard = s.computeAt ? cards.get(s.computeAt) : null;

  return (
    <div className="stepper">
      <div className="s-count">
        Step {clamped + 1} of {obj.steps.length} · {obj.label}
      </div>
      <div className="s-title">
        {card?.emoji} {s.title}
      </div>
      <p style={{ margin: 0 }}>{s.whatExistsNow}</p>
      <div className="s-facts">
        <div>Representation: <b>{s.representationNow}</b></div>
        <div>Freshness: <b>{s.freshness}</b></div>
        <div>Bytes live at: <b>{bytesCard ? bytesCard.name : '—'}</b></div>
        <div>Compute at: <b>{computeCard ? computeCard.name : 'none here'}</b></div>
        <div>Copied since last step: <b>{s.copied ? 'yes' : 'no'}</b></div>
        <div>Transformed: <b>{s.transformed ? 'yes' : 'no'}</b></div>
      </div>
      {s.nextComponentDoes && (
        <p style={{ margin: '4px 0 0', color: 'var(--text-2)' }}>
          <b>Next:</b> {s.nextComponentDoes}
        </p>
      )}
      <div className="s-nav">
        <button className="btn ghost" onClick={stop}>
          Exit
        </button>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={prev} disabled={clamped === 0}>
            ← Previous
          </button>
          <button className="btn primary" onClick={next} disabled={clamped >= obj.steps.length - 1}>
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
