import { FreshnessBand } from '../taxonomy';

/**
 * Follow Data schema (§16). A sample data object carries an authored, ordered
 * list of steps. Each step answers the brief's mandatory questions at every hop:
 * where the bytes live now, where compute happens, whether data was copied or
 * transformed, how fresh it is, and what the next component does (§16, §49, §64).
 *
 * The representation is POLYMORPHIC so the same mechanic works for a row
 * (ORDER #8172) and a document lifecycle (employee_policy.pdf → chunks →
 * embeddings → retrieval → answer) — the §2 fix to the row-centric brief schema.
 */

export type Representation =
  | 'db-row'
  | 'event'
  | 'file'
  | 'parquet-file'
  | 'delta-table-row'
  | 'result-set'
  | 'chart'
  | 'document'
  | 'chunk'
  | 'embedding'
  | 'prompt-context'
  | 'answer';

export interface DataFlowStep {
  /** card id this step happens at (must be a node placed on the canvas) */
  card: string;
  /** headline of what happens here, e.g. "Order #8172 is inserted" */
  title: string;
  whatExistsNow: string;
  representationNow: Representation;
  /** card id where the bytes physically persist right now, or null */
  bytesLiveAt: string | null;
  /** card id where computation happens right now, or null */
  computeAt: string | null;
  copied: boolean;
  transformed: boolean;
  freshness: FreshnessBand;
  /** what the NEXT component will do (empty on final step) */
  nextComponentDoes: string;
}

export interface SampleDataObject {
  id: string;
  label: string;
  /** ordered card ids the object passes through (the highlighted path) */
  path: string[];
  steps: DataFlowStep[];
}
