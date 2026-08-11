import { ArchitectureGraph, GraphEdge, nodeById } from '../graph/types';
import { Card, CardRegistry } from '../../data/cards/schema';
import { EDGE_TYPES, EdgeType } from '../../data/edges';

/**
 * Validation engine (§31). Validation considers BOTH node placement AND
 * connections. Illegal edges are flagged with a reason but NOT blocked — the
 * player learns by seeing WHY something is wrong (§28, §50). Everything here is
 * a pure function of (graph, cards).
 */

export type Severity = 'good' | 'warn' | 'error';

export interface Finding {
  severity: Severity;
  message: string;
  /** optional node/edge this finding is about, for UI highlighting */
  nodeId?: string;
  edgeId?: string;
}

/** Is this edge type semantically legal between these two cards? */
export function edgeIsLegal(
  from: Card,
  to: Card,
  type: EdgeType,
): { legal: boolean; reason: string } {
  // Control-flow relations (governance, orchestration) are cross-cutting (§6, §20):
  // a governor/orchestrator may point at ANY component, so long as the SOURCE is
  // capable of emitting that relation. They are not part of the data flow.
  if (EDGE_TYPES[type].isControlFlow) {
    if (from.can_emit.includes(type)) {
      return { legal: true, reason: `${from.name} ${EDGE_TYPES[type].label} ${to.name} (cross-cutting).` };
    }
    return {
      legal: false,
      reason: `${from.name} does not "${EDGE_TYPES[type].label}" — that is not one of its capabilities.`,
    };
  }

  const canEmit = from.can_emit.includes(type);
  const canReceive = to.can_receive.includes(type);
  if (canEmit && canReceive) {
    return { legal: true, reason: `${from.name} ${EDGE_TYPES[type].label} ${to.name}.` };
  }
  if (!canEmit) {
    return {
      legal: false,
      reason: `${from.name} does not normally "${EDGE_TYPES[type].label}" anything — that is not one of its capabilities.`,
    };
  }
  return {
    legal: false,
    reason: `${to.name} cannot be the target of "${EDGE_TYPES[type].label}".`,
  };
}

/** Suggest the most likely edge type for a new connection between two cards. */
export function suggestEdgeType(from: Card, to: Card): EdgeType {
  const shared = from.can_emit.filter((t) => to.can_receive.includes(t));
  if (shared.length > 0) return shared[0];
  // fall back to a generic reads/writes guess based on capabilities
  if (to.capabilities.stores === 'yes') return 'WRITES_TO';
  if (from.capabilities.stores === 'yes') return 'READS_FROM';
  return 'READS_FROM';
}

export function validateGraph(graph: ArchitectureGraph, cards: CardRegistry): Finding[] {
  const findings: Finding[] = [];

  // --- node-level checks ---
  if (graph.nodes.length === 0) {
    findings.push({ severity: 'warn', message: 'Empty canvas — drag components from the library to start building.' });
    return findings;
  }

  // --- edge-level checks ---
  for (const edge of graph.edges) {
    const fromNode = nodeById(graph, edge.from);
    const toNode = nodeById(graph, edge.to);
    if (!fromNode || !toNode) continue;
    const fromCard = cards.get(fromNode.cardId);
    const toCard = cards.get(toNode.cardId);
    if (!fromCard || !toCard) continue;

    const { legal, reason } = edgeIsLegal(fromCard, toCard, edge.type);
    if (!legal) {
      findings.push({ severity: 'warn', message: reason, edgeId: edge.id });
    }
  }

  // --- chip sanity: a chip must be attachable to its host ---
  for (const node of graph.nodes) {
    const hostCard = cards.get(node.cardId);
    if (!hostCard) continue;
    for (const chipId of node.chips) {
      const accepts = hostCard.layer_chips?.accepts ?? [];
      if (!accepts.includes(chipId)) {
        const chipCard = cards.get(chipId);
        findings.push({
          severity: 'warn',
          message: `${chipCard?.name ?? chipId} is not a layer that attaches to ${hostCard.name}.`,
          nodeId: node.instanceId,
        });
      }
    }
  }

  return findings;
}

/** Convenience: only the problems (warn/error). */
export const problems = (findings: Finding[]): Finding[] =>
  findings.filter((f) => f.severity !== 'good');

export type { GraphEdge };
