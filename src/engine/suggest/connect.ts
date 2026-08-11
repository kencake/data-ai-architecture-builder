import { ArchitectureGraph } from '../graph/types';
import { Card, CardRegistry } from '../../data/cards/schema';
import { CategoryId } from '../../data/taxonomy';
import { EdgeType, EDGE_TYPES } from '../../data/edges';
import { edgeIsLegal } from '../validation/validate';

/**
 * Connection suggestion (teaching aid): when a component is dropped, propose
 * where it belongs by finding the best legal upstream and downstream neighbours
 * already on the canvas. This answers the learner's "I don't know where this
 * goes" — the suggestions follow the canonical Source → Ingest → Transform →
 * Query → Serve flow, and only ever propose SEMANTICALLY LEGAL edges (§31).
 */

/** Canonical position of a category in the left→right data flow. Lower = earlier.
 *  Cross-cutting categories get a special rank and are handled separately. */
const FLOW_RANK: Record<CategoryId, number> = {
  source: 0,
  'operational-db': 0,
  ingestion: 1,
  'stream-transport': 1.5,
  storage: 2,
  'file-format': 2, // layer chip; not usually a flow node
  'table-format': 2, // layer chip
  processing: 3,
  transformation: 3,
  'query-warehouse': 4,
  ml: 5,
  genai: 5,
  'vector-retrieval': 5,
  agents: 5.5,
  bi: 6,
  application: 6,
  observability: 99,
  orchestration: 99,
  governance: 99,
  identity: 99,
};

/** Pick the most meaningful legal edge type between two cards (data over control). */
function bestEdgeType(from: Card, to: Card): EdgeType | null {
  const shared = from.can_emit.filter((t) => to.can_receive.includes(t));
  if (shared.length === 0) return null;
  // prefer data edges over control-flow, and more specific relations first
  const priority: EdgeType[] = [
    'CAPTURES_CHANGES_FROM', 'PRODUCES_EVENTS_TO', 'CONSUMES_EVENTS_FROM',
    'INGESTS_FROM', 'TRANSFORMS_TO', 'WRITES_TO', 'READS_FROM',
    'PROCESSES', 'QUERIES', 'SERVES_TO', 'EMBEDS', 'RETRIEVES_FROM', 'CALLS_MODEL',
  ];
  for (const p of priority) if (shared.includes(p)) return p;
  return shared.find((t) => !EDGE_TYPES[t].isControlFlow) ?? shared[0];
}

export interface ConnectionSuggestion {
  /** the other node involved */
  otherId: string;
  otherCard: Card;
  direction: 'incoming' | 'outgoing';
  from: string; // instanceId
  to: string; // instanceId
  type: EdgeType;
  rationale: string;
}

const rankOf = (card: Card): number => FLOW_RANK[card.primary_category] ?? 50;

const hasEdge = (g: ArchitectureGraph, from: string, to: string) =>
  g.edges.some((e) => e.from === from && e.to === to);

/**
 * Suggest connections for the node `newId` against the rest of the graph.
 * Returns at most one best incoming and one best outgoing data suggestion, plus
 * governance/orchestration coverage suggestions when the new node is a governor.
 */
export function suggestConnections(
  graph: ArchitectureGraph,
  cards: CardRegistry,
  newId: string,
): ConnectionSuggestion[] {
  const newNode = graph.nodes.find((n) => n.instanceId === newId);
  if (!newNode) return [];
  const newCard = cards.get(newNode.cardId);
  if (!newCard) return [];

  const others = graph.nodes.filter((n) => n.instanceId !== newId);
  const suggestions: ConnectionSuggestion[] = [];

  // --- cross-cutting: a governor should cover storage/query/table assets ---
  if (newCard.capabilities.governs === 'yes') {
    for (const o of others) {
      const oc = cards.get(o.cardId);
      if (!oc) continue;
      const governable =
        oc.persistence === 'durable' ||
        oc.primary_category === 'query-warehouse' ||
        oc.primary_category === 'storage';
      if (governable && !hasEdge(graph, newId, o.instanceId)) {
        suggestions.push({
          otherId: o.instanceId, otherCard: oc, direction: 'outgoing',
          from: newId, to: o.instanceId, type: 'GOVERNS',
          rationale: `Govern ${oc.name} — governance spans assets, it is not a step in the flow.`,
        });
      }
    }
    return suggestions.slice(0, 4);
  }

  const newRank = rankOf(newCard);

  // --- best upstream: highest-ranked node strictly before, with a legal edge in ---
  const upstreamCandidates = others
    .map((n) => ({ n, c: cards.get(n.cardId)! }))
    .filter(({ c }) => c && rankOf(c) < newRank)
    .sort((a, b) => rankOf(b.c) - rankOf(a.c));
  for (const { n, c } of upstreamCandidates) {
    const type = bestEdgeType(c, newCard);
    if (type && edgeIsLegal(c, newCard, type).legal && !hasEdge(graph, n.instanceId, newId)) {
      suggestions.push({
        otherId: n.instanceId, otherCard: c, direction: 'incoming',
        from: n.instanceId, to: newId, type,
        rationale: `${c.name} ${EDGE_TYPES[type].label} ${newCard.name}.`,
      });
      break;
    }
  }

  // --- best downstream: lowest-ranked node strictly after, with a legal edge out ---
  const downstreamCandidates = others
    .map((n) => ({ n, c: cards.get(n.cardId)! }))
    .filter(({ c }) => c && rankOf(c) > newRank)
    .sort((a, b) => rankOf(a.c) - rankOf(b.c));
  for (const { n, c } of downstreamCandidates) {
    const type = bestEdgeType(newCard, c);
    if (type && edgeIsLegal(newCard, c, type).legal && !hasEdge(graph, newId, n.instanceId)) {
      suggestions.push({
        otherId: n.instanceId, otherCard: c, direction: 'outgoing',
        from: newId, to: n.instanceId, type,
        rationale: `${newCard.name} ${EDGE_TYPES[type].label} ${c.name}.`,
      });
      break;
    }
  }

  return suggestions;
}

/** Is this card better modeled as a layer chip on a storage/table node? (§17) */
export function chipHostSuggestion(
  graph: ArchitectureGraph,
  cards: CardRegistry,
  newId: string,
): { hostId: string; hostCard: Card } | null {
  const newNode = graph.nodes.find((n) => n.instanceId === newId);
  const newCard = newNode && cards.get(newNode.cardId);
  if (!newNode || !newCard || !newCard.is_layer_chip) return null;
  // find a placed storage/table node that accepts this chip
  for (const n of graph.nodes) {
    if (n.instanceId === newId) continue;
    const host = cards.get(n.cardId);
    if (host?.layer_chips?.accepts.includes(newCard.id)) {
      return { hostId: n.instanceId, hostCard: host };
    }
  }
  return null;
}
