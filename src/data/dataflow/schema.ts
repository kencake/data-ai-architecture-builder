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

/**
 * Where the batch sits in the medallion refinement lifecycle. `source` is the
 * operational system of record; bronze/silver/gold are the classic medallion
 * layers (raw → cleaned → aggregated); `serving` is a query result-set; and
 * `consumption` is the final rendered insight. This lets Follow-Data show the
 * SAME set of rows getting progressively refined, not just a single record hop.
 */
export type MedallionLayer =
  | 'source'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'serving'
  | 'consumption';

/**
 * A tiny sample table shown at a step so the learner can SEE the data as it
 * exists right now — and how it changed from the previous step. Rows are a
 * handful of illustrative records; `highlightCols` marks columns that just
 * changed (added, cleaned, typed, aggregated) so the transformation is visible.
 */
export interface DataSample {
  layer: MedallionLayer;
  /** short caption describing this representation, e.g. "Raw landed — exact copy" */
  caption: string;
  columns: string[];
  rows: (string | number | null)[][];
  /** indices of columns that changed vs. the previous step (for emphasis) */
  highlightCols?: number[];
  /** optional note under the table, e.g. "1 duplicate dropped, 1 null repaired" */
  note?: string;
}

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
  /** the sample data as it exists at this step (drives the visual data preview) */
  data?: DataSample;
}

export interface SampleDataObject {
  id: string;
  label: string;
  /** ordered card ids the object passes through (the highlighted path) */
  path: string[];
  steps: DataFlowStep[];
}
