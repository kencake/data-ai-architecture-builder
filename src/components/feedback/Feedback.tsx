import { useStore } from '../../state/store';
import { cards } from '../../data/cards';
import { validateGraph, problems } from '../../engine/validation/validate';

/** Lightweight feedback (§50): surfaces validation findings as small toasts.
 *  Only shown in Build mode to keep Explain/Data-Flow calm. */
export function Feedback() {
  const graph = useStore((s) => s.graph);
  const mode = useStore((s) => s.mode);
  if (mode !== 'build') return null;

  const findings = problems(validateGraph(graph, cards)).slice(0, 4);
  if (findings.length === 0) return null;

  return (
    <div className="feedback">
      {findings.map((f, i) => (
        <div key={i} className={`toast ${f.severity}`}>
          {f.severity === 'warn' ? '⚠️ ' : f.severity === 'error' ? '❌ ' : '✅ '}
          {f.message}
        </div>
      ))}
    </div>
  );
}
