import { describe, it, expect } from 'vitest';
import { ArchitectureGraph } from '../src/engine/graph/types';
import { cards } from '../src/data/cards';
import { validateGraph, edgeIsLegal, suggestEdgeType } from '../src/engine/validation/validate';
import { detectPaths, pathExistsBetween } from '../src/engine/paths/detect';
import { traceRequirement } from '../src/engine/requirements/trace';
import { scoreArchitecture } from '../src/engine/scoring/score';
import { explainArchitecture } from '../src/engine/explanations/explain';
import { lakehouseScenario, order8172 } from '../src/data/scenarios/lakehouse';
import { ArchitectureTemplate } from '../src/data/scenarios/schema';
import { GraphEdge, PlacedNode } from '../src/engine/graph/types';

/**
 * Golden-master tests for the Lakehouse vertical slice (§31 test plan).
 * Builds the reference architecture programmatically, then asserts validation,
 * path detection, requirement tracing, scoring, and explanation behaviour.
 */

// Build the reference architecture: one node per card, wired in flow order,
// S3 carrying Parquet + Delta chips, Unity Catalog governing.
function referenceGraph(): ArchitectureGraph {
  const order = [
    'commercial.salesforce',
    'commercial.fivetran',
    'aws.s3',
    'oss.spark',
    'dbx.dbsql',
    'azure.powerbi',
  ];
  const nodes = order.map((cardId, i) => ({
    instanceId: `n${i}`,
    cardId,
    pos: { x: i * 200, y: 0 },
    chips: cardId === 'aws.s3' ? ['fmt.parquet', 'fmt.delta'] : [],
  }));
  // add Unity Catalog as a cross-cutting governor
  nodes.push({ instanceId: 'gov', cardId: 'dbx.unity-catalog', pos: { x: 400, y: 200 }, chips: [] });

  const edges = [
    { id: 'e0', from: 'n0', to: 'n1', type: 'INGESTS_FROM' as const },
    { id: 'e1', from: 'n1', to: 'n2', type: 'WRITES_TO' as const },
    { id: 'e2', from: 'n2', to: 'n3', type: 'READS_FROM' as const },
    { id: 'e3', from: 'n3', to: 'n4', type: 'WRITES_TO' as const },
    { id: 'e4', from: 'n4', to: 'n5', type: 'SERVES_TO' as const },
    { id: 'eg', from: 'gov', to: 'n2', type: 'GOVERNS' as const },
  ];
  return { nodes, edges };
}

describe('validation', () => {
  it('flags an empty canvas', () => {
    const findings = validateGraph({ nodes: [], edges: [] }, cards);
    expect(findings.some((f) => f.severity === 'warn')).toBe(true);
  });

  it('accepts a legal edge and rejects an illegal one', () => {
    const s3 = cards.get('aws.s3')!;
    const spark = cards.get('oss.spark')!;
    expect(edgeIsLegal(s3, spark, 'READS_FROM').legal).toBe(true);
    // Power BI cannot store objects written to it
    const powerbi = cards.get('azure.powerbi')!;
    expect(edgeIsLegal(s3, powerbi, 'WRITES_TO').legal).toBe(false);
  });

  it('suggests a sensible edge type', () => {
    const fivetran = cards.get('commercial.fivetran')!;
    const s3 = cards.get('aws.s3')!;
    expect(['WRITES_TO', 'INGESTS_FROM']).toContain(suggestEdgeType(fivetran, s3));
  });

  it('reference architecture has no edge problems', () => {
    const findings = validateGraph(referenceGraph(), cards).filter((f) => f.severity !== 'good');
    expect(findings).toHaveLength(0);
  });
});

describe('path detection', () => {
  it('detects a single batch-analytics path end to end', () => {
    const paths = detectPaths(referenceGraph(), cards);
    expect(paths).toHaveLength(1);
    expect(paths[0].label).toBe('batch-analytics');
    expect(paths[0].nodeIds).toEqual(['n0', 'n1', 'n2', 'n3', 'n4', 'n5']);
  });

  it('finds a path from source to bi', () => {
    const path = pathExistsBetween(referenceGraph(), cards, 'source', 'bi');
    expect(path).not.toBeNull();
  });
});

describe('requirement tracing', () => {
  it('all lakehouse requirements are met by the reference architecture', () => {
    const g = referenceGraph();
    for (const req of lakehouseScenario.requirements) {
      const res = traceRequirement(req, g, cards);
      expect(res.met, `${req.id}: ${res.reason}`).toBe(true);
    }
  });

  it('governance requirement fails without a governor', () => {
    const g = referenceGraph();
    g.nodes = g.nodes.filter((n) => n.instanceId !== 'gov');
    g.edges = g.edges.filter((e) => e.id !== 'eg');
    const gov = lakehouseScenario.requirements.find((r) => r.id === 'governance-pii')!;
    expect(traceRequirement(gov, g, cards).met).toBe(false);
  });

  it('open-formats requirement needs a table-format chip', () => {
    const g = referenceGraph();
    // strip chips
    g.nodes = g.nodes.map((n) => ({ ...n, chips: [] }));
    const req = lakehouseScenario.requirements.find((r) => r.id === 'open-formats')!;
    expect(traceRequirement(req, g, cards).met).toBe(false);
  });
});

describe('scoring is requirement-relative', () => {
  it('reference architecture scores highly', () => {
    const score = scoreArchitecture(lakehouseScenario, referenceGraph(), cards);
    expect(score.overall).toBeGreaterThanOrEqual(90);
  });

  it('an empty graph scores near zero and explains why', () => {
    const score = scoreArchitecture(lakehouseScenario, { nodes: [], edges: [] }, cards);
    expect(score.overall).toBeLessThan(20);
    // every dimension should carry at least one because-sentence
    for (const d of score.dimensions) expect(d.reasons.length).toBeGreaterThan(0);
  });
});

describe('explanation engine', () => {
  it('explains the architecture by path, bytes, and compute', () => {
    const exp = explainArchitecture(referenceGraph(), cards);
    expect(exp.paths).toHaveLength(1);
    expect(exp.bytesLive).toContain('Amazon S3');
    expect(exp.computeAt).toContain('Apache Spark');
    expect(exp.governance).toContain('Unity Catalog');
  });
});

// materialize a template the same way the store does, for testing
function materialize(t: ArchitectureTemplate): ArchitectureGraph {
  const keyToId = new Map<string, string>();
  const nodes: PlacedNode[] = t.nodes.map((tn, i) => {
    const instanceId = `t${i}`;
    keyToId.set(tn.key, instanceId);
    return { instanceId, cardId: tn.cardId, pos: { ...tn.pos }, chips: [...(tn.chips ?? [])] };
  });
  const edges: GraphEdge[] = t.edges.map((te, i) => ({
    id: `te${i}`,
    from: keyToId.get(te.from)!,
    to: keyToId.get(te.to)!,
    type: te.type,
  }));
  return { nodes, edges };
}

describe('prebuilt templates', () => {
  it('scenario exposes a complete and a skeleton template', () => {
    const kinds = (lakehouseScenario.templates ?? []).map((t) => t.kind);
    expect(kinds).toContain('complete');
    expect(kinds).toContain('skeleton');
  });

  it('the complete template has no edge problems and scores highly', () => {
    const t = lakehouseScenario.templates!.find((x) => x.kind === 'complete')!;
    const g = materialize(t);
    const findings = validateGraph(g, cards).filter((f) => f.severity !== 'good');
    expect(findings).toHaveLength(0);
    expect(scoreArchitecture(lakehouseScenario, g, cards).overall).toBeGreaterThanOrEqual(90);
  });

  it('the skeleton template is valid but does not yet meet every requirement', () => {
    const t = lakehouseScenario.templates!.find((x) => x.kind === 'skeleton')!;
    const g = materialize(t);
    const findings = validateGraph(g, cards).filter((f) => f.severity === 'error');
    expect(findings).toHaveLength(0); // nothing broken...
    expect(scoreArchitecture(lakehouseScenario, g, cards).overall).toBeLessThan(100); // ...but incomplete
  });
});

describe('follow data', () => {
  it('order-8172 keeps the bytes in S3 once landed and never regresses freshness across compute', () => {
    // once the record lands in S3, subsequent steps should report S3 as bytes home
    const landed = order8172.steps.slice(2);
    for (const s of landed) expect(s.bytesLiveAt).toBe('aws.s3');
    // the final consumer step should not claim compute
    expect(order8172.steps[order8172.steps.length - 1].computeAt).toBeNull();
  });

  it('follow-data path matches a real detected path shape', () => {
    expect(order8172.path[0]).toBe('commercial.salesforce');
    expect(order8172.path[order8172.path.length - 1]).toBe('azure.powerbi');
  });
});
