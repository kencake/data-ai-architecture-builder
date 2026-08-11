import { EdgeType } from '../../data/edges';

/**
 * Engine graph model (§9 graph, §31 validation). This is the live architecture
 * the player builds: placed cards (nodes) and semantic edges. It is CONTENT-FREE
 * — it references cards by id and never imports card data — so the engine stays
 * decoupled from content (§56).
 */

export interface PlacedNode {
  /** unique instance id (a card can be placed more than once) */
  instanceId: string;
  cardId: string;
  pos: { x: number; y: number };
  /** attached layer chips (format / table-format card ids) — see §17 */
  chips: string[];
}

export interface GraphEdge {
  id: string;
  from: string; // instanceId
  to: string; // instanceId
  type: EdgeType;
}

export interface ArchitectureGraph {
  nodes: PlacedNode[];
  edges: GraphEdge[];
}

export const emptyGraph = (): ArchitectureGraph => ({ nodes: [], edges: [] });

// --- small pure helpers used across the engine -----------------------------

export const nodeById = (g: ArchitectureGraph, instanceId: string): PlacedNode | undefined =>
  g.nodes.find((n) => n.instanceId === instanceId);

export const outgoing = (g: ArchitectureGraph, instanceId: string): GraphEdge[] =>
  g.edges.filter((e) => e.from === instanceId);

export const incoming = (g: ArchitectureGraph, instanceId: string): GraphEdge[] =>
  g.edges.filter((e) => e.to === instanceId);

/** adjacency in the direction of data flow, ignoring control-flow edges if asked */
export const neighborsOut = (g: ArchitectureGraph, instanceId: string): string[] =>
  outgoing(g, instanceId).map((e) => e.to);
