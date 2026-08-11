import { Concept, ConceptRegistry } from './schema';
import { lakehouseConcepts } from './lakehouse';
import { patternConcepts } from './patterns';

/** All concepts in the game. Add a new file's export here to register it. */
export const allConcepts: Concept[] = [...lakehouseConcepts, ...patternConcepts];

export const concepts = new ConceptRegistry(allConcepts);

export { ConceptRegistry } from './schema';
export type { Concept } from './schema';
