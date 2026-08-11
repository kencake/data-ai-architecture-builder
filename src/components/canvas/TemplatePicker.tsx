import { useStore, useScenario } from '../../state/store';
import { cards } from '../../data/cards';
import { ArchitectureTemplate } from '../../data/scenarios/schema';

/**
 * Prebuilt-architecture picker. Lowers the blank-canvas barrier (§63): a
 * "Complete reference" to explore and learn from, and a "Starter skeleton" to
 * finish. Renders as a centred empty-state card when the canvas is empty, so it
 * never gets in the way once building has started.
 */
export function TemplatePicker() {
  const scenario = useScenario();
  const graph = useStore((s) => s.graph);
  const loadTemplate = useStore((s) => s.loadTemplate);
  const templates = scenario?.templates ?? [];

  // only show on an empty canvas
  if (graph.nodes.length > 0 || templates.length === 0) return null;

  return (
    <div className="template-picker">
      <div className="tp-head">
        <div className="tp-title">Start building</div>
        <div className="tp-sub">
          Drag components from the left to build from scratch — or load a prebuilt architecture:
        </div>
      </div>
      <div className="tp-grid">
        {templates.map((t) => (
          <TemplateCard key={t.id} template={t} onLoad={() => loadTemplate(t)} />
        ))}
      </div>
    </div>
  );
}

function TemplateCard({ template, onLoad }: { template: ArchitectureTemplate; onLoad: () => void }) {
  // a compact glyph preview of the node chain
  const glyphs = template.nodes
    .filter((n) => {
      const c = cards.get(n.cardId);
      return c && !c.is_layer_chip && c.primary_category !== 'governance';
    })
    .map((n) => cards.get(n.cardId)?.emoji ?? '·');

  return (
    <button className={`tp-card ${template.kind}`} onClick={onLoad}>
      <div className="tp-card-label">
        {template.kind === 'complete' ? '✅ ' : '🧩 '}
        {template.label}
      </div>
      <div className="tp-preview">{glyphs.join('  →  ')}</div>
      <div className="tp-desc">{template.description}</div>
      <span className="tp-cta">Load →</span>
    </button>
  );
}
