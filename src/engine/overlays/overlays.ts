import { ArchitectureGraph } from '../graph/types';
import { Card, CardRegistry } from '../../data/cards/schema';

/**
 * View overlays (§18–21). Each overlay is a pure function that returns, for the
 * current graph, which nodes to HIGHLIGHT and a per-node caption. The UI dims the
 * rest. This keeps "storage ≠ compute" etc. as data-driven visual truths.
 */

export type OverlayId = 'storage' | 'compute' | 'governance' | 'orchestration';

export interface OverlayResult {
  /** instanceId → caption for highlighted nodes */
  highlights: Record<string, string>;
  /** edges to emphasise (e.g. control-flow edges for orchestration) */
  edgeIds: string[];
  legend: string;
}

export function computeOverlay(
  overlay: OverlayId,
  graph: ArchitectureGraph,
  cards: CardRegistry,
): OverlayResult {
  const highlights: Record<string, string> = {};
  const edgeIds: string[] = [];
  let legend = '';

  const withCard = (): { instanceId: string; card: Card }[] =>
    graph.nodes
      .map((n) => ({ instanceId: n.instanceId, card: cards.get(n.cardId) }))
      .filter((x): x is { instanceId: string; card: Card } => !!x.card);

  switch (overlay) {
    case 'storage':
      legend = 'Where the bytes physically live';
      for (const { instanceId, card } of withCard()) {
        if (card.persistence === 'durable') highlights[instanceId] = 'Durable storage — bytes persist here';
        else if (card.persistence === 'log') highlights[instanceId] = 'Event log — persists a stream, not an analytical store';
        else if (card.persistence === 'ephemeral') highlights[instanceId] = 'Transient — holds data only while running';
      }
      break;
    case 'compute':
      legend = 'Where computation actually happens';
      for (const { instanceId, card } of withCard()) {
        if (card.compute !== 'none') highlights[instanceId] = `Compute: ${card.compute}`;
      }
      break;
    case 'governance':
      legend = 'What governs the assets (cross-cutting)';
      for (const { instanceId, card } of withCard()) {
        if (card.capabilities.governs === 'yes') highlights[instanceId] = 'Governs assets across the architecture';
      }
      for (const e of graph.edges) if (e.type === 'GOVERNS') edgeIds.push(e.id);
      break;
    case 'orchestration':
      legend = 'Control flow: what coordinates tasks (not data)';
      for (const { instanceId, card } of withCard()) {
        if (card.capabilities.orchestrates === 'yes') highlights[instanceId] = 'Coordinates when tasks run';
      }
      for (const e of graph.edges) if (e.type === 'ORCHESTRATES') edgeIds.push(e.id);
      break;
  }

  return { highlights, edgeIds, legend };
}
