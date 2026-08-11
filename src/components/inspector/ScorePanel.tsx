import { useStore, useScenario } from '../../state/store';
import { cards } from '../../data/cards';
import { scoreArchitecture, dimensionLabel } from '../../engine/scoring/score';
import { traceAll } from '../../engine/requirements/trace';

/**
 * Default inspector panel (§51, §22): the educational architecture score and
 * requirement tracing. Scores are requirement-relative (§30); each requirement
 * row shows met/unmet with the reason, and reasons roll up into dimension bars.
 * These are explicitly labelled educational scores, not real-world benchmarks.
 */
export function ScorePanel() {
  const scenario = useScenario();
  const graph = useStore((s) => s.graph);
  if (!scenario) return null;

  const score = scoreArchitecture(scenario, graph, cards);
  const reqResults = traceAll(scenario, graph, cards);

  return (
    <div>
      <div className="insp-title">Architecture score</div>
      <div className="insp-sub">Educational simulation — not a real-world benchmark.</div>

      <div className="insp-section">
        <div className="score-head">
          <span className="score-big">{score.overall}</span>
          <span style={{ color: 'var(--text-3)' }}>/ 100</span>
        </div>
        {score.dimensions.map((d) => (
          <div key={d.dimension} className="dim-row" title={d.reasons.join('\n')}>
            <span className="dim-label">{dimensionLabel(d.dimension)}</span>
            <span className="dim-bar">
              <span style={{ width: `${d.score}%` }} />
            </span>
            <span className="dim-val">{d.score}</span>
          </div>
        ))}
      </div>

      <div className="insp-section">
        <h4>Requirements</h4>
        <p className="source-line">Click a requirement to highlight the responsible path.</p>
        {reqResults.map((r) => (
          <RequirementRow key={r.requirement.id} id={r.requirement.id} />
        ))}
      </div>

      <div className="insp-section">
        <h4>Learning objectives</h4>
        <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-2)' }}>
          {scenario.learningObjectives.map((o, i) => (
            <li key={i} style={{ marginBottom: 4 }}>
              {o}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function RequirementRow({ id }: { id: string }) {
  const scenario = useScenario();
  const graph = useStore((s) => s.graph);
  const select = useStore((s) => s.select);
  const req = scenario?.requirements.find((r) => r.id === id);
  if (!req || !scenario) return null;
  const result = traceAll(scenario, graph, cards).find((r) => r.requirement.id === id)!;

  return (
    <div
      className={`req ${result.met ? 'met' : ''}`}
      onClick={() => {
        if (result.path.length) {
          select({ kind: 'node', id: result.path[0] });
        }
      }}
      title={result.reason}
    >
      <span className="st">{result.met ? '✅' : '❌'}</span>
      <span>
        <div className="r-label">
          {req.emoji} {req.label}
        </div>
        <div className="r-detail">{result.reason}</div>
      </span>
    </div>
  );
}
