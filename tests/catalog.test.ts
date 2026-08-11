import { describe, it, expect } from 'vitest';
import { cards } from '../src/data/cards';
import { catalogSandbox } from '../src/data/scenarios/catalog-sandbox';
import { validateGraph, edgeIsLegal } from '../src/engine/validation/validate';
import { ArchitectureGraph, PlacedNode, GraphEdge } from '../src/engine/graph/types';
import { ArchitectureTemplate } from '../src/data/scenarios/schema';

function materialize(t: ArchitectureTemplate): ArchitectureGraph {
  const keyToId = new Map<string, string>();
  const nodes: PlacedNode[] = t.nodes.map((tn, i) => {
    const id = `${t.id}-n${i}`;
    keyToId.set(tn.key, id);
    return { instanceId: id, cardId: tn.cardId, pos: { ...tn.pos }, chips: [...(tn.chips ?? [])] };
  });
  const edges: GraphEdge[] = t.edges.map((te, i) => ({
    id: `${t.id}-e${i}`,
    from: keyToId.get(te.from)!,
    to: keyToId.get(te.to)!,
    type: te.type,
  }));
  return { nodes, edges };
}

describe('catalog reference templates', () => {
  const templates = catalogSandbox.templates ?? [];

  it('ships multiple reference architectures', () => {
    expect(templates.length).toBeGreaterThanOrEqual(5);
  });

  it('every template references only real cards and only accepted chips', () => {
    for (const t of templates) {
      for (const n of t.nodes) {
        const card = cards.get(n.cardId);
        expect(card, `${t.id}: missing card ${n.cardId}`).toBeTruthy();
        for (const chip of n.chips ?? []) {
          const accepts = card!.layer_chips?.accepts ?? [];
          expect(accepts, `${t.id}: ${n.cardId} cannot carry chip ${chip}`).toContain(chip);
        }
      }
    }
  });

  it('every template edge is semantically legal', () => {
    for (const t of templates) {
      const byKey = new Map(t.nodes.map((n) => [n.key, n.cardId]));
      for (const e of t.edges) {
        const from = cards.get(byKey.get(e.from)!)!;
        const to = cards.get(byKey.get(e.to)!)!;
        const { legal, reason } = edgeIsLegal(from, to, e.type);
        expect(legal, `${t.id}: ${from.name} -${e.type}-> ${to.name}: ${reason}`).toBe(true);
      }
    }
  });

  it('materialized templates produce no validation problems', () => {
    for (const t of templates) {
      const problems = validateGraph(materialize(t), cards).filter((f) => f.severity !== 'good');
      expect(problems, `${t.id}: ${problems.map((p) => p.message).join(' | ')}`).toHaveLength(0);
    }
  });
});
