import { useStore } from '../../state/store';
import { cards } from '../../data/cards';
import { EDGE_TYPES } from '../../data/edges';
import { suggestConnections, chipHostSuggestion } from '../../engine/suggest/connect';

/**
 * Post-drop connection helper (teaching aid). When a component is dropped, this
 * floating card proposes where it belongs — a legal upstream and/or downstream
 * neighbour already on the canvas — and wires it with one click. If the dropped
 * card is really a layer (Parquet/Delta), it offers to attach it to a storage
 * node instead (§17). Answers "I don't know where this goes".
 */
export function ConnectSuggestions() {
  const justAddedId = useStore((s) => s.justAddedId);
  const graph = useStore((s) => s.graph);
  const connect = useStore((s) => s.connect);
  const attachChip = useStore((s) => s.attachChip);
  const removeNode = useStore((s) => s.removeNode);
  const dismiss = useStore((s) => s.dismissSuggestions);
  const mode = useStore((s) => s.mode);

  if (mode !== 'build' || !justAddedId) return null;
  const node = graph.nodes.find((n) => n.instanceId === justAddedId);
  const card = node && cards.get(node.cardId);
  if (!node || !card) return null;

  // Case 1: this is a layer chip — offer to attach it to a storage/table host.
  const chipHost = chipHostSuggestion(graph, cards, justAddedId);
  if (card.is_layer_chip) {
    return (
      <div className="suggest">
        <div className="suggest-head">
          {card.emoji} {card.name} is a <b>layer</b>, not a flow box
        </div>
        {chipHost ? (
          <>
            <p className="suggest-body">
              {card.name} describes how data on storage is {card.primary_category === 'file-format' ? 'encoded' : 'managed'}.
              Attach it onto {chipHost.hostCard.name}?
            </p>
            <div className="suggest-actions">
              <button
                className="btn primary"
                onClick={() => {
                  attachChip(chipHost.hostId, card.id);
                  removeNode(justAddedId); // remove the loose box; it now lives as a chip
                  dismiss();
                }}
              >
                Attach to {chipHost.hostCard.name}
              </button>
              <button className="btn ghost" onClick={dismiss}>
                Keep as-is
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="suggest-body">
              Add a storage component (e.g. Amazon S3) first, then attach {card.name} to it from the inspector.
            </p>
            <div className="suggest-actions">
              <button className="btn ghost" onClick={dismiss}>
                Got it
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // Case 2: normal flow node — suggest upstream/downstream connections.
  const suggestions = suggestConnections(graph, cards, justAddedId);
  if (suggestions.length === 0) {
    return (
      <div className="suggest">
        <div className="suggest-head">
          {card.emoji} {card.name} added
        </div>
        <p className="suggest-body">
          No obvious neighbour on the canvas yet. Add the components around it, or drag from its handles to connect.
        </p>
        <div className="suggest-actions">
          <button className="btn ghost" onClick={dismiss}>
            Got it
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="suggest">
      <div className="suggest-head">
        Where does {card.emoji} {card.name} go?
      </div>
      <p className="suggest-body">Suggested connections (all valid):</p>
      <div className="suggest-list">
        {suggestions.map((s, i) => (
          <div key={i} className="suggest-item">
            <div className="suggest-rationale">
              {s.direction === 'incoming' ? '⬅ ' : '➡ '}
              {s.rationale}
              <span className="suggest-rel"> ({EDGE_TYPES[s.type].label})</span>
            </div>
            <button
              className="btn"
              onClick={() => connect(s.from, s.to, s.type)}
            >
              Connect
            </button>
          </div>
        ))}
      </div>
      <div className="suggest-actions">
        <button
          className="btn primary"
          onClick={() => {
            for (const s of suggestions) connect(s.from, s.to, s.type);
            dismiss();
          }}
        >
          Connect all
        </button>
        <button className="btn ghost" onClick={dismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
}
