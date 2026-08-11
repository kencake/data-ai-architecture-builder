import { useScenario } from '../../state/store';

/** Scenario summary chips (§45): understandable within ~5 seconds. */
export function ScenarioHeader() {
  const scenario = useScenario();
  if (!scenario) return null;
  return (
    <div className="scenario-header">
      <div>
        <div className="company">{scenario.company}</div>
        <div className="tagline">{scenario.tagline}</div>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {scenario.facts.map((f, i) => (
          <span className="chip" key={i}>
            <span aria-hidden>{f.emoji}</span> {f.label}
          </span>
        ))}
      </div>
    </div>
  );
}
