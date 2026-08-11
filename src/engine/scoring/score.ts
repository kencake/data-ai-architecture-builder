import { ArchitectureGraph } from '../graph/types';
import { CardRegistry } from '../../data/cards/schema';
import { Scenario, ScoreDimension } from '../../data/scenarios/schema';
import { RequirementResult, traceAll } from '../requirements/trace';

/**
 * Educational scoring (§30, §51). CRITICAL design rule: scores are
 * REQUIREMENT-RELATIVE, never absolute (§30, §11-critique). A dimension score is
 * driven by how well THIS scenario's requirements are satisfied by the graph the
 * player built — so the SAME architecture scores differently under a different
 * scenario, and multiple distinct graphs can score highly. Every delta carries a
 * because-sentence (§30 "explain WHY").
 *
 * These are explicitly labelled educational simulation scores, not real-world
 * benchmarks (§30).
 */

export interface DimensionScore {
  dimension: ScoreDimension;
  score: number; // 0..100
  reasons: string[]; // because-sentences
}

export interface ScoreResult {
  overall: number;
  dimensions: DimensionScore[];
  requirementResults: RequirementResult[];
}

const DIMENSION_LABELS: Record<ScoreDimension, string> = {
  functional: 'Functional correctness',
  freshness: 'Data freshness',
  cost: 'Cost efficiency',
  scalability: 'Scalability',
  reliability: 'Reliability',
  governance: 'Governance',
  complexity: 'Engineering simplicity',
  'lock-in': 'Openness (low lock-in)',
  'real-time': 'Real-time readiness',
  'ai-readiness': 'AI readiness',
};

export const dimensionLabel = (d: ScoreDimension): string => DIMENSION_LABELS[d];

export function scoreArchitecture(
  scenario: Scenario,
  graph: ArchitectureGraph,
  cards: CardRegistry,
): ScoreResult {
  const results = traceAll(scenario, graph, cards);

  // group requirement outcomes by the dimensions each contributes to
  const byDim = new Map<ScoreDimension, { met: number; total: number; reasons: string[] }>();
  for (const r of results) {
    for (const dim of r.requirement.dimensions) {
      const cur = byDim.get(dim) ?? { met: 0, total: 0, reasons: [] };
      cur.total += 1;
      if (r.met) {
        cur.met += 1;
        cur.reasons.push(`✅ ${r.requirement.label}: ${r.reason}`);
      } else {
        cur.reasons.push(`❌ ${r.requirement.label}: ${r.reason}`);
      }
      byDim.set(dim, cur);
    }
  }

  const dimensions: DimensionScore[] = [...byDim.entries()].map(([dimension, v]) => ({
    dimension,
    score: v.total === 0 ? 0 : Math.round((v.met / v.total) * 100),
    reasons: v.reasons,
  }));

  const overall = dimensions.length
    ? Math.round(dimensions.reduce((a, d) => a + d.score, 0) / dimensions.length)
    : 0;

  return { overall, dimensions, requirementResults: results };
}
