import { cards } from '../../data/cards';
import { CATEGORIES } from '../../data/taxonomy';
import { useStore, useScenario } from '../../state/store';
import { nodeById } from '../../engine/graph/types';
import { explainNode, explainEdge } from '../../engine/explanations/explain';
import { EDGE_TYPES, EdgeType } from '../../data/edges';
import { Capabilities } from '../../data/cards/schema';
import { ScorePanel } from './ScorePanel';
import { levelLabel } from '../../lib/format';

/**
 * Right inspector (§47). Progressive disclosure: Purpose → the CONTEXTUAL
 * "In this architecture" paragraph → capability yes/no rows → Why is it here →
 * misconception → deep dive. Clicking an edge shows the edge inspector (§13).
 * With nothing selected, shows the architecture score + requirement tracing.
 */

const CAP_LABELS: Record<keyof Capabilities, string> = {
  stores: 'Stores data',
  processes: 'Processes data',
  moves: 'Moves data',
  queries: 'Queries data',
  governs: 'Governs data',
  serves: 'Serves data',
  transforms: 'Transforms data',
  orchestrates: 'Orchestrates',
};

function CapRow({ label, value }: { label: string; value: string }) {
  const cls = value === 'yes' ? 'v-yes' : value === 'sometimes' ? 'v-sometimes' : 'v-no';
  const glyph = value === 'yes' ? '✅ Yes' : value === 'sometimes' ? '◐ Sometimes' : '— No';
  return (
    <div className="cap">
      <span>{label}</span>
      <span className={cls}>{glyph}</span>
    </div>
  );
}

function NodeInspector({ instanceId }: { instanceId: string }) {
  const graph = useStore((s) => s.graph);
  const scenario = useScenario();
  const node = nodeById(graph, instanceId);
  const removeNode = useStore((s) => s.removeNode);
  const attachChip = useStore((s) => s.attachChip);
  const detachChip = useStore((s) => s.detachChip);
  const swapNode = useStore((s) => s.swapNode);
  if (!node) return null;
  const card = cards.get(node.cardId);
  if (!card) return null;

  const exp = explainNode(node, graph, cards, scenario);
  const cat = CATEGORIES[card.primary_category];
  const attachable = card.layer_chips?.accepts ?? [];

  // swap candidates: declared alternatives first, then other cards in the same
  // primary category (deduped), excluding this card and layer chips.
  const sameCategory = cards
    .byCategory(card.primary_category)
    .filter((c) => c.id !== card.id && !c.is_layer_chip)
    .map((c) => c.id);
  const swapCandidates = [...new Set([...card.alternatives, ...sameCategory])]
    .map((id) => cards.get(id))
    .filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <div>
      <div className="insp-title">
        <span aria-hidden>{card.emoji}</span> {card.name}
      </div>
      <div className="insp-sub">
        {cat.emoji} {cat.label} · {levelLabel(card.abstraction_level)}
      </div>
      <div className="insp-tags">
        <span className="tag">{card.vendor}</span>
        <span className="tag">{card.open_source ? 'Open source' : 'Proprietary'}</span>
        <span className="tag">{card.managed_service ? 'Managed' : 'Self-managed'}</span>
      </div>

      <div className="insp-section">
        <h4>In this architecture</h4>
        <p>{exp.inThisArchitecture}</p>
        {exp.chips.length > 0 && <p style={{ color: 'var(--text-2)' }}>Layers: {exp.chips.join('; ')}.</p>}
      </div>

      <div className="insp-section">
        <h4>What it actually does</h4>
        <p>{card.mechanics}</p>
      </div>

      <div className="insp-section">
        <h4>Capabilities</h4>
        <div className="cap-grid">
          {(Object.keys(CAP_LABELS) as (keyof Capabilities)[]).map((k) => (
            <CapRow key={k} label={CAP_LABELS[k]} value={card.capabilities[k]} />
          ))}
        </div>
        <p className="source-line" style={{ marginTop: 8 }}>
          Bytes: <b>{card.persistence}</b> · Compute: <b>{card.compute}</b>
        </p>
      </div>

      <div className="insp-section">
        <h4>💡 Why is it here?</h4>
        <div className="callout why">{exp.whyHere}</div>
      </div>

      {attachable.length > 0 && (
        <div className="insp-section">
          <h4>Layers (format / table format)</h4>
          <p className="source-line">Attach how data is encoded and managed on this storage.</p>
          <div className="pills" style={{ marginTop: 6 }}>
            {attachable.map((chipId) => {
              const chip = cards.get(chipId);
              const on = node.chips.includes(chipId);
              return (
                <button
                  key={chipId}
                  className={`pill ${on ? 'active' : ''}`}
                  onClick={() => (on ? detachChip(instanceId, chipId) : attachChip(instanceId, chipId))}
                >
                  {chip?.emoji} {chip?.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {card.cons.length > 0 && (
        <div className="insp-section">
          <h4>{card.vendor === 'databricks' ? '⚠️ Watch-outs' : '⚔️ Cons — how to sell against it'}</h4>
          <ul className="cons-list">
            {card.cons.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
          {card.vendor !== 'databricks' && card.vendor !== 'oss' && (
            <p className="source-line" style={{ marginTop: 6 }}>
              [DATABRICKS_INTERNAL] Competitive positioning — talking points, not neutral fact.
            </p>
          )}
        </div>
      )}

      {card.misconceptions.length > 0 && (
        <div className="insp-section">
          <h4>⚠️ Common misconception</h4>
          <div className="callout warn">
            <b>“{card.misconceptions[0].claim}”</b>
            <div style={{ marginTop: 4 }}>{card.misconceptions[0].why_false}</div>
          </div>
        </div>
      )}

      <div className="insp-section">
        <details className="disclosure">
          <summary>Deep dive ↓</summary>
          <p style={{ marginTop: 8 }}>
            <b>What it is:</b> {card.technical_definition}
          </p>
          <p>
            <b>Analogy:</b> {card.analogy}
          </p>
          {card.cannot_do.length > 0 && (
            <p>
              <b>What it does not do:</b> {card.cannot_do.join('; ')}.
            </p>
          )}
          {card.alternatives.length > 0 && (
            <p>
              <b>Possible alternatives:</b>{' '}
              {card.alternatives.map((a) => cards.get(a)?.name ?? a).join(', ')}.
            </p>
          )}
          <div style={{ marginTop: 6 }}>
            {card.sources.map((s, i) => (
              <div key={i} className="source-line">
                <span className="stype">[{s.type}]</span> {s.reference} · {s.confidence}
              </div>
            ))}
          </div>
        </details>
      </div>

      {swapCandidates.length > 0 && (
        <div className="insp-section">
          <h4>🔁 Swap for…</h4>
          <p className="source-line">Replace this component in place — connections are kept.</p>
          <select
            className="search"
            value=""
            onChange={(e) => {
              if (e.target.value) swapNode(instanceId, e.target.value);
            }}
          >
            <option value="">Choose an alternative…</option>
            {card.alternatives.length > 0 && (
              <optgroup label="Common alternatives">
                {card.alternatives
                  .map((id) => cards.get(id))
                  .filter((c): c is NonNullable<typeof c> => !!c)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.name} ({c.vendor})
                    </option>
                  ))}
              </optgroup>
            )}
            <optgroup label={`Other ${cat.label}`}>
              {swapCandidates
                .filter((c) => !card.alternatives.includes(c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.name} ({c.vendor})
                  </option>
                ))}
            </optgroup>
          </select>
        </div>
      )}

      <div className="insp-section">
        <button className="btn ghost" onClick={() => removeNode(instanceId)}>
          Remove component
        </button>
      </div>
    </div>
  );
}

function EdgeInspector({ edgeId }: { edgeId: string }) {
  const graph = useStore((s) => s.graph);
  const setEdgeType = useStore((s) => s.setEdgeType);
  const removeEdge = useStore((s) => s.removeEdge);
  const edge = graph.edges.find((e) => e.id === edgeId);
  if (!edge) return null;
  const fromCard = cards.get(nodeById(graph, edge.from)?.cardId ?? '');
  const toCard = cards.get(nodeById(graph, edge.to)?.cardId ?? '');
  if (!fromCard || !toCard) return null;

  const meta = EDGE_TYPES[edge.type];
  // legal edge types between these endpoints, for the dropdown
  const options = fromCard.can_emit.filter((t) => toCard.can_receive.includes(t));

  return (
    <div>
      <div className="insp-title">Connection</div>
      <div className="insp-sub">
        {fromCard.emoji} {fromCard.name} → {toCard.emoji} {toCard.name}
      </div>

      <div className="insp-section">
        <h4>Relationship</h4>
        <select
          className="search"
          value={edge.type}
          onChange={(e) => setEdgeType(edgeId, e.target.value as EdgeType)}
        >
          {(options.length ? options : ([edge.type] as EdgeType[])).map((t) => (
            <option key={t} value={t}>
              {EDGE_TYPES[t].label}
            </option>
          ))}
        </select>
      </div>

      <div className="insp-section">
        <h4>What happens across this connection</h4>
        <p>{explainEdge(fromCard, toCard, edge.type)}</p>
      </div>

      <div className="insp-section">
        <div className="cap-grid">
          <div className="cap"><span>Transport</span><span className="v-yes">{meta.transport}</span></div>
          <div className="cap"><span>Mode</span><span className="v-yes">{meta.defaultMode}</span></div>
          <div className="cap"><span>Copies data</span><span className={meta.copiesData ? 'v-yes' : 'v-no'}>{meta.copiesData ? 'Yes' : 'No'}</span></div>
          <div className="cap"><span>Transforms</span><span className={meta.transformsData ? 'v-yes' : 'v-no'}>{meta.transformsData ? 'Yes' : 'No'}</span></div>
          <div className="cap"><span>Kind</span><span className={meta.isControlFlow ? 'v-sometimes' : 'v-yes'}>{meta.isControlFlow ? 'Control' : 'Data'}</span></div>
        </div>
      </div>

      <div className="insp-section">
        <button className="btn ghost" onClick={() => removeEdge(edgeId)}>
          Remove connection
        </button>
      </div>
    </div>
  );
}

export function Inspector() {
  const selection = useStore((s) => s.selection);

  if (selection.kind === 'node' && selection.id) {
    return (
      <aside className="inspector">
        <NodeInspector instanceId={selection.id} />
      </aside>
    );
  }
  if (selection.kind === 'edge' && selection.id) {
    return (
      <aside className="inspector">
        <EdgeInspector edgeId={selection.id} />
      </aside>
    );
  }
  return (
    <aside className="inspector">
      <ScorePanel />
    </aside>
  );
}
