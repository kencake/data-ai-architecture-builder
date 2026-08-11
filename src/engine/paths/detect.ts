import { ArchitectureGraph, PlacedNode } from '../graph/types';
import { CardRegistry } from '../../data/cards/schema';
import { CATEGORIES, CategoryId, CROSS_CUTTING } from '../../data/taxonomy';
import { EDGE_TYPES } from '../../data/edges';

/**
 * Data-path detection (§13, §14). Finds the linear data-flow paths through the
 * architecture (ignoring control-flow edges like GOVERNS/ORCHESTRATES) and
 * labels each by matching its shape against known patterns (batch analytics,
 * streaming, RAG, ML). Drives "Explain Architecture" organised by path and
 * requirement highlighting.
 */

export type PathLabel = 'batch-analytics' | 'streaming' | 'rag' | 'ml' | 'generic';

export interface DetectedPath {
  nodeIds: string[]; // instanceIds in flow order
  label: PathLabel;
  title: string;
}

const isDataEdge = (type: string) => !EDGE_TYPES[type as keyof typeof EDGE_TYPES]?.isControlFlow;

/** Categories that start a data path (no meaningful data-edge predecessor). */
function sourceNodes(graph: ArchitectureGraph): PlacedNode[] {
  const hasDataIncoming = new Set(
    graph.edges.filter((e) => isDataEdge(e.type)).map((e) => e.to),
  );
  return graph.nodes.filter((n) => !hasDataIncoming.has(n.instanceId));
}

/** Depth-first enumeration of maximal data-flow paths from each source. */
export function detectPaths(graph: ArchitectureGraph, cards: CardRegistry): DetectedPath[] {
  const dataEdges = graph.edges.filter((e) => isDataEdge(e.type));
  const outMap = new Map<string, string[]>();
  for (const e of dataEdges) {
    outMap.set(e.from, [...(outMap.get(e.from) ?? []), e.to]);
  }

  const paths: string[][] = [];
  const walk = (nodeId: string, acc: string[]) => {
    const next = outMap.get(nodeId) ?? [];
    if (next.length === 0) {
      if (acc.length > 1) paths.push(acc);
      return;
    }
    for (const n of next) {
      if (acc.includes(n)) {
        paths.push(acc); // avoid cycles
        continue;
      }
      walk(n, [...acc, n]);
    }
  };
  for (const s of sourceNodes(graph)) walk(s.instanceId, [s.instanceId]);

  return paths.map((nodeIds) => labelPath(nodeIds, graph, cards));
}

function categoriesOf(nodeIds: string[], graph: ArchitectureGraph, cards: CardRegistry): CategoryId[] {
  return nodeIds
    .map((id) => graph.nodes.find((n) => n.instanceId === id))
    .map((n) => (n ? cards.get(n.cardId)?.primary_category : undefined))
    .filter((c): c is CategoryId => !!c && !CROSS_CUTTING.includes(c));
}

function labelPath(nodeIds: string[], graph: ArchitectureGraph, cards: CardRegistry): DetectedPath {
  const catList = categoriesOf(nodeIds, graph, cards);
  const cats = new Set(catList);
  let label: PathLabel = 'generic';
  if (cats.has('vector-retrieval') || cats.has('genai') || cats.has('agents')) label = 'rag';
  else if (cats.has('stream-transport')) label = 'streaming';
  else if (cats.has('ml')) label = 'ml';
  else if (cats.has('bi') || cats.has('query-warehouse')) label = 'batch-analytics';

  const titles: Record<PathLabel, string> = {
    'batch-analytics': 'Batch analytics path',
    streaming: 'Real-time streaming path',
    rag: 'RAG / AI path',
    ml: 'Machine-learning path',
    generic: 'Data path',
  };
  return { nodeIds, label, title: titles[label] };
}

/** Does any data path connect a node in `fromCat` to a node in `toCat`? (§22) */
export function pathExistsBetween(
  graph: ArchitectureGraph,
  cards: CardRegistry,
  fromCat: CategoryId,
  toCat: CategoryId,
): string[] | null {
  for (const p of detectPaths(graph, cards)) {
    const cats = p.nodeIds.map((id) => {
      const n = graph.nodes.find((x) => x.instanceId === id);
      return n ? cards.get(n.cardId)?.primary_category : undefined;
    });
    const fi = cats.indexOf(fromCat);
    const ti = cats.indexOf(toCat);
    if (fi !== -1 && ti !== -1 && fi < ti) return p.nodeIds;
  }
  return null;
}

export const categoryLabel = (c: CategoryId): string => CATEGORIES[c].label;
