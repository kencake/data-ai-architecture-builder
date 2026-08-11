import { useStore } from '../state/store';
import { cards } from '../data/cards';
import { explainArchitecture } from '../engine/explanations/explain';

/** "✨ Explain Architecture" (§14, §15): whole-architecture explanation organised
 *  by data path, plus governance, where bytes live, and where compute happens. */
export function ExplainModal({ onClose }: { onClose: () => void }) {
  const graph = useStore((s) => s.graph);
  const exp = explainArchitecture(graph, cards);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>✨ Explain this architecture</h2>
        <p style={{ color: 'var(--text-2)' }}>{exp.overview}</p>

        {exp.paths.map((p, i) => (
          <div key={i} className="path-block">
            <b>{p.title}</b>
            {p.steps.map((s, j) => (
              <div key={j} className="path-step">
                {j > 0 && <span style={{ color: 'var(--text-3)' }}>↓ </span>}
                {s}
              </div>
            ))}
          </div>
        ))}

        <h3>🛡️ Governance</h3>
        <p>{exp.governance}</p>
        <h3>🗄️ Where do the bytes live?</h3>
        <p>{exp.bytesLive}</p>
        <h3>⚙️ Where does compute happen?</h3>
        <p>{exp.computeAt}</p>

        <div style={{ marginTop: 18, textAlign: 'right' }}>
          <button className="btn primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
