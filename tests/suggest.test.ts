import { describe, it, expect } from 'vitest';
import { cards } from '../src/data/cards';
import { ArchitectureGraph } from '../src/engine/graph/types';
import { suggestConnections, chipHostSuggestion } from '../src/engine/suggest/connect';
import { edgeIsLegal } from '../src/engine/validation/validate';

const node = (instanceId: string, cardId: string, chips: string[] = []) => ({
  instanceId, cardId, pos: { x: 0, y: 0 }, chips,
});

describe('connection suggestions', () => {
  it('suggests placing a compute engine between storage and a warehouse', () => {
    // canvas already has S3 and Databricks SQL; drop Spark in the middle
    const graph: ArchitectureGraph = {
      nodes: [node('s3', 'aws.s3'), node('sql', 'dbx.dbsql'), node('spark', 'oss.spark')],
      edges: [],
    };
    const suggestions = suggestConnections(graph, cards, 'spark');
    const incoming = suggestions.find((s) => s.direction === 'incoming');
    const outgoing = suggestions.find((s) => s.direction === 'outgoing');
    expect(incoming?.otherCard.id).toBe('aws.s3'); // S3 -> Spark
    expect(outgoing?.otherCard.id).toBe('dbx.dbsql'); // Spark -> DBSQL
    // and both suggested edges must be legal
    for (const s of suggestions) {
      const from = cards.get(graph.nodes.find((n) => n.instanceId === s.from)!.cardId)!;
      const to = cards.get(graph.nodes.find((n) => n.instanceId === s.to)!.cardId)!;
      expect(edgeIsLegal(from, to, s.type).legal).toBe(true);
    }
  });

  it('suggests a governor covers storage and query assets', () => {
    const graph: ArchitectureGraph = {
      nodes: [node('s3', 'aws.s3'), node('sql', 'dbx.dbsql'), node('uc', 'dbx.unity-catalog')],
      edges: [],
    };
    const suggestions = suggestConnections(graph, cards, 'uc');
    expect(suggestions.length).toBeGreaterThanOrEqual(2);
    expect(suggestions.every((s) => s.type === 'GOVERNS')).toBe(true);
  });

  it('detects that a layer chip (Parquet) belongs on a storage host', () => {
    const graph: ArchitectureGraph = {
      nodes: [node('s3', 'aws.s3'), node('pq', 'fmt.parquet')],
      edges: [],
    };
    const host = chipHostSuggestion(graph, cards, 'pq');
    expect(host?.hostCard.id).toBe('aws.s3');
  });

  it('does not suggest a duplicate edge that already exists', () => {
    const graph: ArchitectureGraph = {
      nodes: [node('s3', 'aws.s3'), node('spark', 'oss.spark')],
      edges: [{ id: 'e1', from: 's3', to: 'spark', type: 'READS_FROM' }],
    };
    const suggestions = suggestConnections(graph, cards, 'spark');
    // the S3->Spark incoming edge already exists, so no incoming suggestion for it
    expect(suggestions.find((s) => s.from === 's3' && s.to === 'spark')).toBeUndefined();
  });
});
