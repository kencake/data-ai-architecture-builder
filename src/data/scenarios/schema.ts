import { CloudId, FreshnessBand } from '../taxonomy';
import { EdgeType } from '../edges';

/**
 * Scenario schema (§26, §45, §58). A scenario is DATA: a customer context, a set
 * of requirements, the cards available, and the hidden reference patterns +
 * scoring rules used to evaluate (without pretending there is one right answer —
 * §30). Adding a scenario is config, not engine work (§56).
 */

/** A requirement the player's architecture is judged against (§22). */
export interface Requirement {
  id: string;
  emoji: string;
  label: string; // short chip text, e.g. "Fraud < 2 min"
  detail: string; // expanded explanation
  /**
   * How this requirement is checked. The requirement engine (§22) resolves each
   * `kind` against the built graph and returns {met, path, reason}.
   */
  check:
    | { kind: 'category-present'; category: string }
    | { kind: 'concept-present'; concept: string }
    | { kind: 'capability-present'; capability: string }
    | { kind: 'path-exists'; fromCategory: string; toCategory: string }
    | { kind: 'freshness-at-least'; band: FreshnessBand; toCategory: string }
    | { kind: 'governs-covers'; concept: string };
  /** which scoring dimensions this requirement contributes to */
  dimensions: ScoreDimension[];
}

export type ScoreDimension =
  | 'functional'
  | 'freshness'
  | 'cost'
  | 'scalability'
  | 'reliability'
  | 'governance'
  | 'complexity'
  | 'lock-in'
  | 'real-time'
  | 'ai-readiness';

/** A recognizable "good" subgraph the scenario is teaching (§58 hidden patterns). */
export interface ReferencePattern {
  id: string;
  label: string;
  /** ordered card ids OR category ids describing an acceptable path */
  path: string[];
  /** cards that are acceptable substitutes at each position (§26 alternatives) */
  acceptableAlternatives?: Record<string, string[]>;
  note: string;
}

/** A sample record the player can trace with Follow Data (§16). */
export interface SampleObjectRef {
  id: string;
  label: string; // "ORDER #8172" | "employee_policy.pdf"
}

/**
 * A prebuilt architecture the player can load to start from something rather
 * than a blank canvas (§63 "understand in 5 seconds"). A template lays out nodes
 * with positions + layer chips, and the edges between them, using a stable local
 * key per node so edges can reference nodes before instance ids exist.
 */
export interface TemplateNode {
  key: string; // local key, unique within the template
  cardId: string;
  pos: { x: number; y: number };
  chips?: string[];
}

export interface TemplateEdge {
  from: string; // TemplateNode.key
  to: string; // TemplateNode.key
  type: EdgeType;
}

export interface ArchitectureTemplate {
  id: string;
  label: string; // "Complete reference" | "Starter skeleton"
  description: string;
  /** 'complete' = fully solved (to explore); 'skeleton' = partial (to finish) */
  kind: 'complete' | 'skeleton';
  nodes: TemplateNode[];
  edges: TemplateEdge[];
}

export interface Scenario {
  id: string;
  company: string;
  tagline: string;
  cloud: CloudId;
  /** scenario summary chips (§45) */
  facts: { emoji: string; label: string }[];
  description: string;

  requirements: Requirement[];
  /** card ids offered in the library for this scenario (§26 available cards) */
  availableCards: string[];
  referencePatterns: ReferencePattern[];
  sampleObjects: SampleObjectRef[];
  /** prebuilt architectures the player can load as a starting point (optional) */
  templates?: ArchitectureTemplate[];

  learningObjectives: string[];
  commonMistakes: string[];
}
