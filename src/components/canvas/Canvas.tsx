import { useCallback, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  Connection,
  Edge,
  Node,
  ReactFlowProvider,
  useReactFlow,
  MarkerType,
} from '@xyflow/react';
import { useStore } from '../../state/store';
import { cards } from '../../data/cards';
import { ArchNode, ArchNodeData } from '../nodes/ArchNode';
import { EDGE_TYPES } from '../../data/edges';
import { computeOverlay, OverlayId } from '../../engine/overlays/overlays';
import { sampleObjects } from '../../data/scenarios';

const nodeTypes = { arch: ArchNode };

/** Maps the engine graph + view state into React Flow nodes/edges. */
function useFlowElements() {
  const graph = useStore((s) => s.graph);
  const mode = useStore((s) => s.mode);
  const overlays = useStore((s) => s.overlays);
  const selection = useStore((s) => s.selection);
  const scenarioId = useStore((s) => s.scenarioId);
  const followObjectId = useStore((s) => s.followObjectId);
  const followStep = useStore((s) => s.followStep);

  // overlay highlights (first active overlay wins for captions)
  const activeOverlay = (Object.keys(overlays) as OverlayId[]).find((o) => overlays[o]);
  const overlayResult = activeOverlay ? computeOverlay(activeOverlay, graph, cards) : null;

  // follow-data path (instanceIds on the highlighted path) — derived from the
  // STEP sequence, not the path array, so multiple steps at one node (e.g. Spark
  // producing both Silver and Gold) all highlight the same node correctly.
  const { followPathIds, currentFollowId } = useMemo(() => {
    if (mode !== 'data-flow' || !followObjectId) {
      return { followPathIds: null as Set<string> | null, currentFollowId: null as string | null };
    }
    const obj = sampleObjects[scenarioId]?.[followObjectId];
    if (!obj) return { followPathIds: null, currentFollowId: null };
    const clamped = Math.min(followStep, obj.steps.length - 1);
    const upto = obj.steps.slice(0, clamped + 1).map((s) => s.card);
    const ids = new Set<string>();
    for (const cardId of upto) {
      const n = graph.nodes.find((x) => x.cardId === cardId);
      if (n) ids.add(n.instanceId);
    }
    const currentCard = obj.steps[clamped]?.card;
    const currentNode = graph.nodes.find((x) => x.cardId === currentCard);
    return { followPathIds: ids, currentFollowId: currentNode?.instanceId ?? null };
  }, [mode, followObjectId, followStep, scenarioId, graph]);

  const nodes: Node[] = graph.nodes.map((n) => {
    const dimmed =
      (!!overlayResult && !overlayResult.highlights[n.instanceId]) ||
      (!!followPathIds && !followPathIds.has(n.instanceId));
    const data: ArchNodeData = {
      cardId: n.cardId,
      chips: n.chips,
      dimmed,
      explain: mode === 'explain',
      overlayCaption: overlayResult?.highlights[n.instanceId],
      current: currentFollowId === n.instanceId,
    };
    return {
      id: n.instanceId,
      type: 'arch',
      position: n.pos,
      data,
      selected: selection.kind === 'node' && selection.id === n.instanceId,
      draggable: mode === 'build',
    };
  });

  const edges: Edge[] = graph.edges.map((e) => {
    const meta = EDGE_TYPES[e.type];
    const emphasised = overlayResult?.edgeIds.includes(e.id);
    const onFollow =
      !!followPathIds && followPathIds.has(e.from) && followPathIds.has(e.to);
    const dim = (!!overlayResult && !emphasised) || (!!followPathIds && !onFollow);
    return {
      id: e.id,
      source: e.from,
      target: e.to,
      label: mode === 'build' ? meta.label : undefined,
      animated: onFollow || meta.defaultMode === 'stream',
      selected: selection.kind === 'edge' && selection.id === e.id,
      markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      style: {
        stroke: meta.isControlFlow ? 'var(--text-3)' : 'var(--border-strong)',
        strokeDasharray: meta.isControlFlow ? '4 4' : undefined,
        opacity: dim ? 0.15 : 1,
      },
      labelStyle: { fontSize: 10, fill: 'var(--text-3)' },
    };
  });

  return { nodes, edges };
}

function CanvasInner() {
  const { nodes, edges } = useFlowElements();
  const addNode = useStore((s) => s.addNode);
  const moveNode = useStore((s) => s.moveNode);
  const connect = useStore((s) => s.connect);
  const select = useStore((s) => s.select);
  const mode = useStore((s) => s.mode);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();

  const onDrop = useCallback(
    (evt: React.DragEvent) => {
      evt.preventDefault();
      const cardId = evt.dataTransfer?.getData('application/card-id');
      if (!cardId) return;
      const pos = screenToFlowPosition({ x: evt.clientX, y: evt.clientY });
      addNode(cardId, pos);
    },
    [addNode, screenToFlowPosition],
  );

  const onConnect = useCallback(
    (c: Connection) => {
      if (c.source && c.target) connect(c.source, c.target);
    },
    [connect],
  );

  return (
    <div
      ref={wrapRef}
      style={{ width: '100%', height: '100%' }}
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      }}
      onDrop={onDrop}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onConnect={onConnect}
        nodesConnectable={mode === 'build'}
        elementsSelectable
        onNodeClick={(_, n) => select({ kind: 'node', id: n.id })}
        onEdgeClick={(_, e) => select({ kind: 'edge', id: e.id })}
        onPaneClick={() => select({ kind: null, id: null })}
        onNodeDragStop={(_, n) => moveNode(n.id, n.position)}
        fitView
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: 'smoothstep' }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--border)" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
