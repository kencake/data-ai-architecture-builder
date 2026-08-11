import { SourceRef } from '../sources';
import { CategoryId } from '../taxonomy';

/**
 * Concept schema (§7). A concept is a vendor-neutral idea (object storage, OLTP,
 * columnar...). Cards point to a concept via `generic_concept`, which is how the
 * game teaches WHAT a thing is before WHICH vendor sells it (§4), tracks mastery
 * at the concept level (§36), and drives Generic mode (§35).
 *
 * This shape is intentionally compatible with the sibling `data-systems-tycoon`
 * Concept record so the two games can share one knowledge graph (§60, §64).
 */
export interface Concept {
  id: string;
  concept: string;
  category: CategoryId | 'foundations';
  /** concept ids that should be understood first — drives the dependency graph (§23) */
  prerequisites: string[];

  analogy: string;
  technical_definition: string;
  mechanics: string; // "what actually happens"
  why_it_exists: string;
  problem_solved: string;
  limitations: string;
  misconception: string;
  example: string;
  one_level_deeper: string;

  /** product/tech ids that implement this concept (§24 concept→product mapping) */
  implemented_by: string[];

  sources: SourceRef[];
}

/** Registry with prerequisite-graph helpers and a dev-time integrity check. */
export class ConceptRegistry {
  private byId = new Map<string, Concept>();

  constructor(concepts: Concept[]) {
    for (const c of concepts) this.byId.set(c.id, c);
    this.validate();
  }

  get(id: string): Concept | undefined {
    return this.byId.get(id);
  }

  all(): Concept[] {
    return [...this.byId.values()];
  }

  prerequisitesOf(id: string): Concept[] {
    const c = this.byId.get(id);
    if (!c) return [];
    return c.prerequisites
      .map((p) => this.byId.get(p))
      .filter((x): x is Concept => x !== undefined);
  }

  dependentsOf(id: string): Concept[] {
    return this.all().filter((c) => c.prerequisites.includes(id));
  }

  private validate() {
    for (const c of this.byId.values()) {
      for (const p of c.prerequisites) {
        if (!this.byId.has(p)) {
          // eslint-disable-next-line no-console
          console.warn(`[concepts] "${c.id}" references missing prerequisite "${p}"`);
        }
      }
    }
  }
}
