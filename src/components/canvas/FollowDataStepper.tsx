import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../state/store';
import { sampleObjects } from '../../data/scenarios';
import { cards } from '../../data/cards';
import { DataSample, MedallionLayer } from '../../data/dataflow/schema';

/**
 * Follow Data stepper (§16, §49). Walks a BATCH of records through the
 * architecture as the medallion lifecycle. At every hop it answers where the
 * bytes live, where compute happens, whether data was copied/transformed, and
 * how fresh it is — and now SHOWS the sample data getting progressively refined
 * (raw → Bronze → Silver → Gold → Serving → Consumption), with an auto-play
 * that flows the batch end to end.
 */

/** Ordered medallion layers with display metadata (colour comes from CSS class). */
const MEDALLION: { id: MedallionLayer; label: string; emoji: string }[] = [
  { id: 'source', label: 'Source', emoji: '🗄️' },
  { id: 'bronze', label: 'Bronze', emoji: '🥉' },
  { id: 'silver', label: 'Silver', emoji: '🥈' },
  { id: 'gold', label: 'Gold', emoji: '🥇' },
  { id: 'serving', label: 'Serving', emoji: '🔎' },
  { id: 'consumption', label: 'Consume', emoji: '📊' },
];

const PLAY_MS = 2600;

function fmtCell(v: string | number | null): string {
  if (v === null) return '∅';
  return String(v);
}

/** The sample-data table for a step, with changed columns emphasised. */
function DataTable({ data }: { data: DataSample }) {
  const hl = new Set(data.highlightCols ?? []);
  return (
    <div className={`data-sample med-${data.layer}`}>
      <div className="ds-head">
        <span className={`med-badge med-${data.layer}`}>
          {MEDALLION.find((m) => m.id === data.layer)?.emoji} {data.layer.toUpperCase()}
        </span>
        <span className="ds-caption">{data.caption}</span>
      </div>
      <div className="ds-scroll">
        <table className="ds-table">
          <thead>
            <tr>
              {data.columns.map((c, i) => (
                <th key={c} className={hl.has(i) ? 'chg' : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    className={[hl.has(ci) ? 'chg' : '', cell === null ? 'nul' : ''].join(' ').trim() || undefined}
                  >
                    {fmtCell(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.note && <div className="ds-note">{data.note}</div>}
    </div>
  );
}

export function FollowDataStepper() {
  const scenarioId = useStore((s) => s.scenarioId);
  const followObjectId = useStore((s) => s.followObjectId);
  const step = useStore((s) => s.followStep);
  const next = useStore((s) => s.followNext);
  const prev = useStore((s) => s.followPrev);
  const stop = useStore((s) => s.stopFollow);
  const gotoStep = useStore((s) => s.gotoStep);

  const [playing, setPlaying] = useState(false);
  const obj = followObjectId ? sampleObjects[scenarioId]?.[followObjectId] : undefined;
  const atEnd = obj ? step >= obj.steps.length - 1 : true;

  // auto-play: advance one step every PLAY_MS until the batch reaches the end
  const nextRef = useRef(next);
  nextRef.current = next;
  useEffect(() => {
    if (!playing || atEnd) return;
    const t = setTimeout(() => nextRef.current(), PLAY_MS);
    return () => clearTimeout(t);
  }, [playing, atEnd, step]);
  // stop playing once we hit the end
  useEffect(() => {
    if (atEnd) setPlaying(false);
  }, [atEnd]);

  if (!obj) return null;

  const clamped = Math.min(step, obj.steps.length - 1);
  const s = obj.steps[clamped];
  const card = cards.get(s.card);
  const bytesCard = s.bytesLiveAt ? cards.get(s.bytesLiveAt) : null;
  const computeCard = s.computeAt ? cards.get(s.computeAt) : null;

  // where are we in the medallion track?
  const currentLayer = s.data?.layer;
  const currentLayerIdx = MEDALLION.findIndex((m) => m.id === currentLayer);

  const restart = () => {
    gotoStep(0);
    setPlaying(true);
  };

  return (
    <div className="stepper">
      {/* medallion progress track */}
      <div className="med-track" role="list">
        {MEDALLION.map((m, i) => {
          const state =
            currentLayerIdx < 0 ? '' : i < currentLayerIdx ? 'done' : i === currentLayerIdx ? 'active' : '';
          return (
            <div key={m.id} className={`med-step med-${m.id} ${state}`} role="listitem">
              <span className="med-dot" aria-hidden />
              <span className="med-name">
                {m.emoji} {m.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="s-count">
        Step {clamped + 1} of {obj.steps.length} · {obj.label}
      </div>
      <div className="s-title">
        {card?.emoji} {s.title}
      </div>
      <p style={{ margin: 0 }}>{s.whatExistsNow}</p>

      {s.data && <DataTable data={s.data} />}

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
            ← Prev
          </button>
          {atEnd ? (
            <button className="btn" onClick={restart}>
              ↻ Replay
            </button>
          ) : (
            <button className="btn primary" onClick={() => setPlaying((p) => !p)}>
              {playing ? '⏸ Pause' : '▶ Play'}
            </button>
          )}
          <button className="btn" onClick={next} disabled={atEnd}>
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
