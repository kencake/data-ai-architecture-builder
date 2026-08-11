import { create } from 'zustand';
import { ArchitectureGraph, emptyGraph, GraphEdge, PlacedNode } from '../engine/graph/types';
import { cards } from '../data/cards';
import { EdgeType } from '../data/edges';
import { suggestEdgeType } from '../engine/validation/validate';
import { scenarioById } from '../data/scenarios';
import { ArchitectureTemplate } from '../data/scenarios/schema';

/**
 * The store bridges engine ↔ React (§56 state layer). It holds the live graph,
 * the current mode (§11), overlay toggles (§18–21), selection, an undo/redo
 * command stack, and Follow-Data stepper state (§16). Derived data (validation,
 * scoring, explanations) is computed by pure engine functions in the components,
 * NOT stored here — the store holds only source-of-truth state.
 */

export type Mode = 'build' | 'explain' | 'data-flow';
export type OverlayId = 'storage' | 'compute' | 'governance' | 'orchestration';
export type AbstractionMode = 'generic' | 'product' | 'expert';

export interface Selection {
  kind: 'node' | 'edge' | null;
  id: string | null;
}

interface HistoryEntry {
  graph: ArchitectureGraph;
}

interface AppState {
  scenarioId: string;
  graph: ArchitectureGraph;
  mode: Mode;
  overlays: Record<OverlayId, boolean>;
  abstraction: AbstractionMode;
  selection: Selection;

  // follow-data
  followObjectId: string | null;
  followStep: number;

  /** the instanceId most recently dropped, so the UI can offer to wire it up */
  justAddedId: string | null;

  // history
  past: HistoryEntry[];
  future: HistoryEntry[];

  // actions
  setScenario: (id: string) => void;
  setMode: (m: Mode) => void;
  toggleOverlay: (o: OverlayId) => void;
  setAbstraction: (a: AbstractionMode) => void;
  select: (sel: Selection) => void;

  addNode: (cardId: string, pos: { x: number; y: number }) => void;
  dismissSuggestions: () => void;
  moveNode: (instanceId: string, pos: { x: number; y: number }) => void;
  removeNode: (instanceId: string) => void;
  attachChip: (instanceId: string, chipCardId: string) => void;
  detachChip: (instanceId: string, chipCardId: string) => void;
  swapNode: (instanceId: string, newCardId: string) => void;
  connect: (from: string, to: string, type?: EdgeType) => void;
  setEdgeType: (edgeId: string, type: EdgeType) => void;
  removeEdge: (edgeId: string) => void;

  loadTemplate: (template: ArchitectureTemplate) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;

  startFollow: (objectId: string) => void;
  stopFollow: () => void;
  followNext: () => void;
  followPrev: () => void;
  gotoStep: (i: number) => void;
}

let idCounter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${idCounter++}`;

const cloneGraph = (g: ArchitectureGraph): ArchitectureGraph => ({
  nodes: g.nodes.map((n) => ({ ...n, pos: { ...n.pos }, chips: [...n.chips] })),
  edges: g.edges.map((e) => ({ ...e })),
});

export const useStore = create<AppState>((set, get) => {
  /** push current graph onto the undo stack before a mutation */
  const commit = (mutate: (g: ArchitectureGraph) => ArchitectureGraph) => {
    const { graph, past } = get();
    const next = mutate(cloneGraph(graph));
    set({ graph: next, past: [...past, { graph: cloneGraph(graph) }], future: [] });
  };

  return {
    scenarioId: 'lakehouse',
    graph: emptyGraph(),
    mode: 'build',
    overlays: { storage: false, compute: false, governance: false, orchestration: false },
    abstraction: 'product',
    selection: { kind: null, id: null },
    followObjectId: null,
    followStep: 0,
    justAddedId: null,
    past: [],
    future: [],

    setScenario: (id) => set({ scenarioId: id, graph: emptyGraph(), past: [], future: [], selection: { kind: null, id: null }, justAddedId: null }),
    setMode: (m) => set({ mode: m, selection: { kind: null, id: null }, followObjectId: m === 'data-flow' ? get().followObjectId : null }),
    toggleOverlay: (o) => set((s) => ({ overlays: { ...s.overlays, [o]: !s.overlays[o] } })),
    setAbstraction: (a) => set({ abstraction: a }),
    select: (sel) => set({ selection: sel }),

    addNode: (cardId, pos) => {
      const instanceId = newId('n');
      commit((g) => {
        const node: PlacedNode = { instanceId, cardId, pos, chips: [] };
        g.nodes.push(node);
        return g;
      });
      set({ justAddedId: instanceId, selection: { kind: 'node', id: instanceId } });
    },

    dismissSuggestions: () => set({ justAddedId: null }),

    moveNode: (instanceId, pos) =>
      // movement is frequent; do NOT push history for every drag frame
      set((s) => ({
        graph: {
          ...s.graph,
          nodes: s.graph.nodes.map((n) => (n.instanceId === instanceId ? { ...n, pos } : n)),
        },
      })),

    removeNode: (instanceId) =>
      commit((g) => {
        g.nodes = g.nodes.filter((n) => n.instanceId !== instanceId);
        g.edges = g.edges.filter((e) => e.from !== instanceId && e.to !== instanceId);
        return g;
      }),

    attachChip: (instanceId, chipCardId) =>
      commit((g) => {
        const node = g.nodes.find((n) => n.instanceId === instanceId);
        if (node && !node.chips.includes(chipCardId)) node.chips.push(chipCardId);
        return g;
      }),

    detachChip: (instanceId, chipCardId) =>
      commit((g) => {
        const node = g.nodes.find((n) => n.instanceId === instanceId);
        if (node) node.chips = node.chips.filter((c) => c !== chipCardId);
        return g;
      }),

    swapNode: (instanceId, newCardId) =>
      commit((g) => {
        const node = g.nodes.find((n) => n.instanceId === instanceId);
        if (!node) return g;
        const newCard = cards.get(newCardId);
        if (!newCard) return g;
        node.cardId = newCardId;
        // keep only chips the new host still accepts (§17)
        const accepts = newCard.layer_chips?.accepts ?? [];
        node.chips = node.chips.filter((c) => accepts.includes(c));
        // edges are preserved by instanceId; illegal ones will simply surface as
        // warnings in validation, which is itself instructive.
        return g;
      }),

    connect: (from, to, type) =>
      commit((g) => {
        if (from === to) return g;
        const fromCard = cards.get(g.nodes.find((n) => n.instanceId === from)?.cardId ?? '');
        const toCard = cards.get(g.nodes.find((n) => n.instanceId === to)?.cardId ?? '');
        if (!fromCard || !toCard) return g;
        const edgeType = type ?? suggestEdgeType(fromCard, toCard);
        const edge: GraphEdge = { id: newId('e'), from, to, type: edgeType };
        g.edges.push(edge);
        return g;
      }),

    setEdgeType: (edgeId, type) =>
      commit((g) => {
        const e = g.edges.find((x) => x.id === edgeId);
        if (e) e.type = type;
        return g;
      }),

    removeEdge: (edgeId) =>
      commit((g) => {
        g.edges = g.edges.filter((e) => e.id !== edgeId);
        return g;
      }),

    undo: () => {
      const { past, graph, future } = get();
      if (!past.length) return;
      const prev = past[past.length - 1];
      set({
        graph: prev.graph,
        past: past.slice(0, -1),
        future: [{ graph: cloneGraph(graph) }, ...future],
      });
    },

    redo: () => {
      const { future, graph, past } = get();
      if (!future.length) return;
      const next = future[0];
      set({
        graph: next.graph,
        future: future.slice(1),
        past: [...past, { graph: cloneGraph(graph) }],
      });
    },

    loadTemplate: (template) =>
      commit(() => {
        // map each template node key → a fresh instance id, then build edges
        const keyToId = new Map<string, string>();
        const nodes: PlacedNode[] = template.nodes.map((tn) => {
          const instanceId = newId('n');
          keyToId.set(tn.key, instanceId);
          return { instanceId, cardId: tn.cardId, pos: { ...tn.pos }, chips: [...(tn.chips ?? [])] };
        });
        const edges: GraphEdge[] = template.edges
          .map((te) => {
            const from = keyToId.get(te.from);
            const to = keyToId.get(te.to);
            if (!from || !to) return null;
            return { id: newId('e'), from, to, type: te.type };
          })
          .filter((e): e is GraphEdge => e !== null);
        return { nodes, edges };
      }),

    reset: () => set({ graph: emptyGraph(), past: [], future: [], selection: { kind: null, id: null }, justAddedId: null }),

    startFollow: (objectId) => set({ mode: 'data-flow', followObjectId: objectId, followStep: 0 }),
    stopFollow: () => set({ followObjectId: null, followStep: 0 }),
    followNext: () => set((s) => ({ followStep: s.followStep + 1 })),
    followPrev: () => set((s) => ({ followStep: Math.max(0, s.followStep - 1) })),
    gotoStep: (i) => set({ followStep: i }),
  };
});

/** Non-reactive lookup (safe inside event handlers / actions). */
export const currentScenario = () => scenarioById(useStore.getState().scenarioId);

/** Reactive hook: re-renders the caller when the active scenario changes. */
export const useScenario = () => {
  const id = useStore((s) => s.scenarioId);
  return scenarioById(id);
};
