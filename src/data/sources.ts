/**
 * Source-integrity types. The brief (§59) requires that neutral facts, vendor
 * claims, and game-design inventions are NEVER conflated. Every claim the game
 * makes carries a `SourceType`. This mirrors the sibling `data-systems-tycoon`
 * project so the two games can eventually share one knowledge graph (§60).
 */

export type SourceType =
  /** Verifiable against a primary neutral source (papers, standards, official neutral docs). */
  | 'NEUTRAL_SOURCE'
  /** From official open-source project documentation (Apache, PostgreSQL, dbt...). */
  | 'OPEN_SOURCE_DOC'
  /** From a cloud vendor's official docs (AWS, Microsoft Learn, Google Cloud). */
  | 'CLOUD_VENDOR_DOC'
  /** From official Databricks documentation. */
  | 'DATABRICKS_DOC'
  /** From an internal Databricks document (e.g. the Compete View). NOT a neutral fact. */
  | 'DATABRICKS_INTERNAL'
  /** A vendor marketing/competitive claim. Never promoted to NEUTRAL_SOURCE. */
  | 'VENDOR_CLAIM'
  /** A framing invented for this game (analogy, simulation mechanic). */
  | 'GAME_DESIGN'
  /** The model's own reasoning/synthesis; reasonable but not directly sourced. */
  | 'MODEL_INFERENCE'
  /** A gap: not supported by provided sources; must be checked before trusting. */
  | 'NEEDS_VERIFICATION';

export type Confidence = 'high' | 'medium' | 'low';

export interface SourceRef {
  type: SourceType;
  /** e.g. "Codd, CACM 1970" or "AWS S3 docs (durability)" */
  reference: string;
  confidence: Confidence;
}
