import { ArchitectureGraph, PlacedNode, incoming, outgoing } from '../graph/types';
import { Card, CardRegistry } from '../../data/cards/schema';
import { Scenario } from '../../data/scenarios/schema';
import { EDGE_TYPES } from '../../data/edges';
import { CATEGORIES } from '../../data/taxonomy';
import { detectPaths } from '../paths/detect';

/**
 * Deterministic explanation engine (§24). NO LLM at runtime — the app must work
 * statically on GitHub Pages. Every explanation is generated from structured
 * metadata + graph facts via templates. This module produces:
 *   - contextual per-node text ("In THIS architecture, S3 is...")  (§10, §47)
 *   - per-edge text                                                 (§13)
 *   - the whole "Explain Architecture" report organised by path     (§14, §15)
 */

// --- helpers ---------------------------------------------------------------

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function upstreamNames(graph: ArchitectureGraph, cards: CardRegistry, node: PlacedNode): string[] {
  return incoming(graph, node.instanceId)
    .map((e) => graph.nodes.find((n) => n.instanceId === e.from))
    .map((n) => (n ? cards.get(n.cardId)?.name : undefined))
    .filter((x): x is string => !!x);
}

function downstreamNames(graph: ArchitectureGraph, cards: CardRegistry, node: PlacedNode): string[] {
  return outgoing(graph, node.instanceId)
    .map((e) => graph.nodes.find((n) => n.instanceId === e.to))
    .map((n) => (n ? cards.get(n.cardId)?.name : undefined))
    .filter((x): x is string => !!x);
}

// --- contextual node explanation (§10, §47) --------------------------------

export interface NodeExplanation {
  purpose: string; // Explain-mode headline
  inThisArchitecture: string; // the CONTEXTUAL paragraph
  whyHere: string;
  chips: string[]; // human phrases for attached layer chips
}

export function explainNode(
  node: PlacedNode,
  graph: ArchitectureGraph,
  cards: CardRegistry,
  scenario?: Scenario,
): NodeExplanation {
  const card = cards.get(node.cardId)!;
  const ups = upstreamNames(graph, cards, node);
  const downs = downstreamNames(graph, cards, node);

  // contextual sentence built from actual neighbours + capability role
  const roleVerb = card.capabilities.stores === 'yes'
    ? 'persists the data'
    : card.capabilities.queries === 'yes'
      ? 'runs analytical queries over the data'
      : card.capabilities.processes === 'yes'
        ? 'processes and transforms the data'
        : card.capabilities.governs === 'yes'
          ? 'governs the assets'
          : card.capabilities.serves === 'yes'
            ? 'serves results to consumers'
            : card.capabilities.moves === 'yes'
              ? 'moves the data'
              : 'plays its role';

  const parts: string[] = [];
  parts.push(`In this architecture, ${card.name} ${roleVerb}.`);
  if (ups.length) parts.push(`It receives from ${ups.join(', ')}.`);
  if (downs.length) parts.push(`It feeds ${downs.join(', ')}.`);
  if (card.persistence === 'none' && card.capabilities.stores !== 'yes') {
    parts.push(`The bytes do not come to rest here — ${card.name} is not a storage layer.`);
  }

  const chipPhrases = node.chips
    .map((cid) => cards.get(cid))
    .filter((c): c is Card => !!c)
    .map((c) =>
      c.primary_category === 'file-format'
        ? `files here are encoded as ${c.name}`
        : `${c.name} manages tables over those files`,
    );

  const req = scenario?.requirements.find((r) =>
    r.check.kind === 'category-present' ? r.check.category === card.primary_category : false,
  );

  return {
    purpose: `${CATEGORIES[card.primary_category].emoji} ${card.short_purpose.toUpperCase()}`,
    inThisArchitecture: parts.join(' '),
    whyHere: req
      ? `Present to satisfy: ${req.label} — ${req.detail}`
      : `Provides ${CATEGORIES[card.primary_category].purpose.toLowerCase()}.`,
    chips: chipPhrases,
  };
}

// --- edge explanation (§13) ------------------------------------------------

export function explainEdge(
  fromCard: Card,
  toCard: Card,
  type: keyof typeof EDGE_TYPES,
): string {
  const meta = EDGE_TYPES[type];
  const flow = meta.isControlFlow ? 'This is control information, not data' : 'This carries data';
  const mode = meta.defaultMode;
  const pushPull = meta.transport;
  return [
    `${fromCard.name} ${meta.label} ${toCard.name}.`,
    `What moves: ${meta.whatMoves}.`,
    `${flow}; ${pushPull}, ${mode}.`,
    meta.copiesData ? 'Data is copied across this connection.' : 'No copy is made here.',
    meta.transformsData ? 'Data is transformed in the process.' : 'Data is not reshaped here.',
  ].join(' ');
}

// --- whole-architecture explanation, organised by path (§14, §15) ----------

export interface ArchitectureExplanation {
  overview: string;
  paths: { title: string; steps: string[] }[];
  governance: string;
  bytesLive: string;
  computeAt: string;
}

export function explainArchitecture(
  graph: ArchitectureGraph,
  cards: CardRegistry,
): ArchitectureExplanation {
  const paths = detectPaths(graph, cards);

  const pathSummaries = paths.map((p) => {
    const steps = p.nodeIds.map((id) => {
      const n = graph.nodes.find((x) => x.instanceId === id)!;
      const c = cards.get(n.cardId)!;
      return `${c.emoji} ${c.name} — ${c.short_purpose}`;
    });
    return { title: p.title, steps };
  });

  const overview =
    paths.length === 0
      ? 'No connected data paths yet. Connect components to form a path from source to consumption.'
      : `This architecture contains ${paths.length} data ${paths.length === 1 ? 'path' : 'paths'}: ${paths
          .map((p) => p.title.toLowerCase())
          .join('; ')}.`;

  const governors = graph.nodes
    .map((n) => cards.get(n.cardId))
    .filter((c): c is Card => !!c && c.capabilities.governs === 'yes');
  const governance = governors.length
    ? `${governors.map((c) => c.name).join(', ')} govern assets across the whole architecture — a cross-cutting layer, not a step data flows through.`
    : 'No governance layer is present. PII and access rules would be inconsistent across components.';

  const stores = graph.nodes
    .map((n) => cards.get(n.cardId))
    .filter((c): c is Card => !!c && (c.persistence === 'durable' || c.persistence === 'log'));
  const bytesLive = stores.length
    ? `The bytes physically live in: ${stores.map((c) => `${c.name} (${c.persistence})`).join(', ')}.`
    : 'No durable storage yet — nothing persists the bytes.';

  const compute = graph.nodes
    .map((n) => cards.get(n.cardId))
    .filter((c): c is Card => !!c && c.compute !== 'none');
  const computeAt = compute.length
    ? `Computation happens in: ${compute.map((c) => `${c.name} (${c.compute})`).join(', ')}. Note these do not permanently store your analytical data.`
    : 'No compute components yet.';

  return { overview, paths: pathSummaries, governance, bytesLive, computeAt };
}

export { cap };
