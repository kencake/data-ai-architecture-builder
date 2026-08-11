/**
 * Semantic edge ontology (§12, §13). The canvas draws a clean thin arrow, but
 * every edge carries a MEANING, revealed on hover/click (§13 edge inspector).
 *
 * Pruned from the brief's 20 to 14 relations. STORES_AS / MANAGES_TABLES_OVER
 * are deliberately NOT edges — a file format or table format is an attachable
 * "layer chip" on a storage/table node, not a flow participant (§2 critique,
 * §31: "S3 → Parquet is not a data flow").
 */

export type EdgeType =
  | 'READS_FROM'
  | 'WRITES_TO'
  | 'INGESTS_FROM'
  | 'CAPTURES_CHANGES_FROM' // CDC
  | 'PRODUCES_EVENTS_TO'
  | 'CONSUMES_EVENTS_FROM'
  | 'PROCESSES' // compute reads+acts on data
  | 'TRANSFORMS_TO' // produces a new modeled dataset
  | 'QUERIES'
  | 'SERVES_TO'
  | 'GOVERNS' // control/coverage, not data movement
  | 'ORCHESTRATES' // control flow, not data movement
  | 'EMBEDS' // text -> vectors
  | 'RETRIEVES_FROM' // vector similarity search / index lookup
  | 'CALLS_MODEL'; // app/agent -> LLM or model endpoint

export interface EdgeTypeMeta {
  type: EdgeType;
  label: string;
  /** what actually crosses this connection, in plain language */
  whatMoves: string;
  transport: 'push' | 'pull';
  defaultMode: 'batch' | 'stream' | 'micro-batch' | 'request';
  copiesData: boolean;
  transformsData: boolean;
  /** true = this is control/coverage information, not actual data (§21, §13) */
  isControlFlow: boolean;
}

export const EDGE_TYPES: Record<EdgeType, EdgeTypeMeta> = {
  READS_FROM: {
    type: 'READS_FROM',
    label: 'reads from',
    whatMoves: 'Data pulled from a store for use downstream',
    transport: 'pull',
    defaultMode: 'batch',
    copiesData: true,
    transformsData: false,
    isControlFlow: false,
  },
  WRITES_TO: {
    type: 'WRITES_TO',
    label: 'writes to',
    whatMoves: 'Data pushed into a store to persist it',
    transport: 'push',
    defaultMode: 'batch',
    copiesData: true,
    transformsData: false,
    isControlFlow: false,
  },
  INGESTS_FROM: {
    type: 'INGESTS_FROM',
    label: 'ingests from',
    whatMoves: 'Records copied out of a source system into the platform',
    transport: 'pull',
    defaultMode: 'batch',
    copiesData: true,
    transformsData: false,
    isControlFlow: false,
  },
  CAPTURES_CHANGES_FROM: {
    type: 'CAPTURES_CHANGES_FROM',
    label: 'captures changes from (CDC)',
    whatMoves: 'Only inserts/updates/deletes since the last known point',
    transport: 'pull',
    defaultMode: 'stream',
    copiesData: true,
    transformsData: false,
    isControlFlow: false,
  },
  PRODUCES_EVENTS_TO: {
    type: 'PRODUCES_EVENTS_TO',
    label: 'produces events to',
    whatMoves: 'Individual events appended to a log/topic',
    transport: 'push',
    defaultMode: 'stream',
    copiesData: true,
    transformsData: false,
    isControlFlow: false,
  },
  CONSUMES_EVENTS_FROM: {
    type: 'CONSUMES_EVENTS_FROM',
    label: 'consumes events from',
    whatMoves: 'Events read from a topic, tracked by offset',
    transport: 'pull',
    defaultMode: 'stream',
    copiesData: true,
    transformsData: false,
    isControlFlow: false,
  },
  PROCESSES: {
    type: 'PROCESSES',
    label: 'processes',
    whatMoves: 'Data read into compute and acted on',
    transport: 'pull',
    defaultMode: 'batch',
    copiesData: false,
    transformsData: true,
    isControlFlow: false,
  },
  TRANSFORMS_TO: {
    type: 'TRANSFORMS_TO',
    label: 'transforms into',
    whatMoves: 'A new, reshaped dataset written out',
    transport: 'push',
    defaultMode: 'batch',
    copiesData: true,
    transformsData: true,
    isControlFlow: false,
  },
  QUERIES: {
    type: 'QUERIES',
    label: 'queries',
    whatMoves: 'A SQL request in, a result set out',
    transport: 'pull',
    defaultMode: 'request',
    copiesData: false,
    transformsData: false,
    isControlFlow: false,
  },
  SERVES_TO: {
    type: 'SERVES_TO',
    label: 'serves to',
    whatMoves: 'Prepared results delivered to a consumer',
    transport: 'push',
    defaultMode: 'request',
    copiesData: false,
    transformsData: false,
    isControlFlow: false,
  },
  GOVERNS: {
    type: 'GOVERNS',
    label: 'governs',
    whatMoves: 'Permissions, lineage and policy — not data itself',
    transport: 'push',
    defaultMode: 'request',
    copiesData: false,
    transformsData: false,
    isControlFlow: true,
  },
  ORCHESTRATES: {
    type: 'ORCHESTRATES',
    label: 'orchestrates',
    whatMoves: 'Triggers and dependency signals — not data itself',
    transport: 'push',
    defaultMode: 'request',
    copiesData: false,
    transformsData: false,
    isControlFlow: true,
  },
  EMBEDS: {
    type: 'EMBEDS',
    label: 'embeds',
    whatMoves: 'Text turned into numeric vectors',
    transport: 'push',
    defaultMode: 'batch',
    copiesData: true,
    transformsData: true,
    isControlFlow: false,
  },
  RETRIEVES_FROM: {
    type: 'RETRIEVES_FROM',
    label: 'retrieves from',
    whatMoves: 'A query vector in, the most similar chunks out',
    transport: 'pull',
    defaultMode: 'request',
    copiesData: false,
    transformsData: false,
    isControlFlow: false,
  },
  CALLS_MODEL: {
    type: 'CALLS_MODEL',
    label: 'calls model',
    whatMoves: 'A prompt/features in, a prediction/generation out',
    transport: 'push',
    defaultMode: 'request',
    copiesData: false,
    transformsData: true,
    isControlFlow: false,
  },
};
