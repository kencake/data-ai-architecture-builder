import { ArchitectureGraph } from '../graph/types';
import { CardRegistry } from '../../data/cards/schema';
import { Requirement, Scenario } from '../../data/scenarios/schema';
import { CategoryId, FreshnessBand } from '../../data/taxonomy';
import { pathExistsBetween } from '../paths/detect';

/**
 * Requirement traceability (§22). Each requirement resolves against the built
 * graph to {met, path, reason}. Clicking a requirement highlights the responsible
 * path; when unmet, the reason explains the break (§22 fraud-freshness example).
 */

export interface RequirementResult {
  requirement: Requirement;
  met: boolean;
  /** instanceIds forming the responsible path, for highlighting */
  path: string[];
  reason: string;
}

const FRESHNESS_ORDER: FreshnessBand[] = [
  'daily',
  'hourly',
  'minutes',
  'near-real-time',
  'real-time',
  'source-of-truth',
];

const freshnessAtLeast = (have: FreshnessBand, need: FreshnessBand) =>
  FRESHNESS_ORDER.indexOf(have) >= FRESHNESS_ORDER.indexOf(need);

function nodesInCategory(
  graph: ArchitectureGraph,
  cards: CardRegistry,
  cat: CategoryId,
): string[] {
  return graph.nodes
    .filter((n) => {
      const c = cards.get(n.cardId);
      return c && (c.primary_category === cat || c.secondary_categories.includes(cat));
    })
    .map((n) => n.instanceId);
}

function hasConcept(graph: ArchitectureGraph, cards: CardRegistry, concept: string): string[] {
  // a concept is "present" if any placed node — or any attached chip — maps to it
  const hits: string[] = [];
  for (const n of graph.nodes) {
    const c = cards.get(n.cardId);
    if (c?.generic_concept === concept) hits.push(n.instanceId);
    for (const chipId of n.chips) {
      if (cards.get(chipId)?.generic_concept === concept) hits.push(n.instanceId);
    }
  }
  return hits;
}

export function traceRequirement(
  req: Requirement,
  graph: ArchitectureGraph,
  cards: CardRegistry,
): RequirementResult {
  const ok = (path: string[], reason: string): RequirementResult => ({
    requirement: req,
    met: true,
    path,
    reason,
  });
  const fail = (reason: string): RequirementResult => ({
    requirement: req,
    met: false,
    path: [],
    reason,
  });

  switch (req.check.kind) {
    case 'category-present': {
      const nodes = nodesInCategory(graph, cards, req.check.category as CategoryId);
      return nodes.length
        ? ok(nodes, `A ${req.check.category} component is present.`)
        : fail(`No ${req.check.category} component is present yet.`);
    }
    case 'concept-present': {
      const nodes = hasConcept(graph, cards, req.check.concept);
      return nodes.length
        ? ok(nodes, `The concept "${req.check.concept}" is represented.`)
        : fail(`Nothing in the architecture provides "${req.check.concept}" yet.`);
    }
    case 'capability-present': {
      const cap = req.check.capability as keyof import('../../data/cards/schema').Capabilities;
      const nodes = graph.nodes
        .filter((n) => cards.get(n.cardId)?.capabilities[cap] === 'yes')
        .map((n) => n.instanceId);
      return nodes.length
        ? ok(nodes, `A component that "${cap}" is present.`)
        : fail(`No component provides the "${cap}" capability yet.`);
    }
    case 'path-exists': {
      const path = pathExistsBetween(
        graph,
        cards,
        req.check.fromCategory as CategoryId,
        req.check.toCategory as CategoryId,
      );
      return path
        ? ok(path, `Data flows from ${req.check.fromCategory} to ${req.check.toCategory}.`)
        : fail(
            `No connected path from ${req.check.fromCategory} to ${req.check.toCategory}. Connect the components in between.`,
          );
    }
    case 'freshness-at-least': {
      const toNodes = nodesInCategory(graph, cards, req.check.toCategory as CategoryId);
      if (!toNodes.length) return fail(`No ${req.check.toCategory} component to deliver to yet.`);
      // freshness of a consumer is bounded by the slowest upstream freshness band
      const bands = graph.nodes
        .map((n) => cards.get(n.cardId)?.freshness)
        .filter((b): b is FreshnessBand => !!b);
      const slowest = bands.reduce<FreshnessBand>(
        (acc, b) => (FRESHNESS_ORDER.indexOf(b) < FRESHNESS_ORDER.indexOf(acc) ? b : acc),
        'source-of-truth',
      );
      return freshnessAtLeast(slowest, req.check.band)
        ? ok(toNodes, `Freshness reaches at least "${req.check.band}".`)
        : fail(
            `The slowest stage delivers "${slowest}" data — below the required "${req.check.band}". A batch stage upstream sets a freshness floor no downstream speed can beat.`,
          );
    }
    case 'governs-covers': {
      const governors = graph.nodes
        .filter((n) => cards.get(n.cardId)?.capabilities.governs === 'yes')
        .map((n) => n.instanceId);
      return governors.length
        ? ok(governors, `A governance layer is present to cover the assets.`)
        : fail(`No governance/catalog component is present to govern PII and access.`);
    }
    default:
      return fail('Unknown requirement check.');
  }
}

export function traceAll(
  scenario: Scenario,
  graph: ArchitectureGraph,
  cards: CardRegistry,
): RequirementResult[] {
  return scenario.requirements.map((r) => traceRequirement(r, graph, cards));
}
