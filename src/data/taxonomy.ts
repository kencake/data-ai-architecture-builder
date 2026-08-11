/**
 * The shared vocabulary of the game: functional categories (§5), the abstraction
 * ladder (§4), card families (§8), vendors, and the emoji system (§40).
 *
 * This module is PURE DATA. The engine and UI both read from it, so adding a
 * category or vendor never requires touching engine logic (§56).
 */

// ---------------------------------------------------------------------------
// Functional architecture domains (§5). These are the zones data flows through.
// ---------------------------------------------------------------------------

export type CategoryId =
  | 'source'
  | 'ingestion'
  | 'stream-transport'
  | 'storage'
  | 'file-format'
  | 'table-format'
  | 'processing'
  | 'transformation'
  | 'orchestration'
  | 'query-warehouse'
  | 'operational-db'
  | 'governance'
  | 'identity'
  | 'bi'
  | 'ml'
  | 'genai'
  | 'vector-retrieval'
  | 'agents'
  | 'application'
  | 'observability';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  emoji: string;
  /** one-line functional purpose used in Explain mode and tooltips */
  purpose: string;
  /** the token name (see styles/tokens.css) that tints nodes in this category */
  colorToken: string;
  /**
   * Where this category sits in the canonical left→right data-flow grammar
   * (Source → Ingest → Transform → Query/Process → Serve → Analyse). Cross-cutting
   * categories (governance, identity, orchestration, observability) use `cross`.
   */
  lane: 'source' | 'ingest' | 'transform' | 'query' | 'serve' | 'analyse' | 'cross';
}

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  source: {
    id: 'source',
    label: 'Source',
    emoji: '🗃️',
    purpose: 'Where original data is created',
    colorToken: 'cat-source',
    lane: 'source',
  },
  ingestion: {
    id: 'ingestion',
    label: 'Ingestion',
    emoji: '📥',
    purpose: 'Brings data into the platform',
    colorToken: 'cat-ingestion',
    lane: 'ingest',
  },
  'stream-transport': {
    id: 'stream-transport',
    label: 'Event / Stream Transport',
    emoji: '🌊',
    purpose: 'Transports continuous events',
    colorToken: 'cat-stream',
    lane: 'ingest',
  },
  storage: {
    id: 'storage',
    label: 'Storage',
    emoji: '🗄️',
    purpose: 'Persists bytes',
    colorToken: 'cat-storage',
    lane: 'query',
  },
  'file-format': {
    id: 'file-format',
    label: 'File Format',
    emoji: '📄',
    purpose: 'Encodes data inside files',
    colorToken: 'cat-file-format',
    lane: 'query',
  },
  'table-format': {
    id: 'table-format',
    label: 'Table Format',
    emoji: '🧱',
    purpose: 'Manages tables over files',
    colorToken: 'cat-table-format',
    lane: 'query',
  },
  processing: {
    id: 'processing',
    label: 'Processing / Compute',
    emoji: '⚙️',
    purpose: 'Executes computation',
    colorToken: 'cat-processing',
    lane: 'transform',
  },
  transformation: {
    id: 'transformation',
    label: 'Transformation',
    emoji: '🔄',
    purpose: 'Reshapes raw data into models',
    colorToken: 'cat-transformation',
    lane: 'transform',
  },
  orchestration: {
    id: 'orchestration',
    label: 'Orchestration',
    emoji: '🕐',
    purpose: 'Coordinates when tasks run',
    colorToken: 'cat-orchestration',
    lane: 'cross',
  },
  'query-warehouse': {
    id: 'query-warehouse',
    label: 'Query / Warehousing',
    emoji: '🔎',
    purpose: 'Runs analytical SQL',
    colorToken: 'cat-query',
    lane: 'query',
  },
  'operational-db': {
    id: 'operational-db',
    label: 'Operational Database',
    emoji: '🗃️',
    purpose: 'Fast small reads/writes (OLTP)',
    colorToken: 'cat-operational-db',
    lane: 'source',
  },
  governance: {
    id: 'governance',
    label: 'Governance / Catalog',
    emoji: '🛡️',
    purpose: 'Governs data & AI assets',
    colorToken: 'cat-governance',
    lane: 'cross',
  },
  identity: {
    id: 'identity',
    label: 'Identity / Security',
    emoji: '🔐',
    purpose: 'Authenticates & authorizes',
    colorToken: 'cat-identity',
    lane: 'cross',
  },
  bi: {
    id: 'bi',
    label: 'BI / Analytics',
    emoji: '📊',
    purpose: 'Presents insights to people',
    colorToken: 'cat-bi',
    lane: 'analyse',
  },
  ml: {
    id: 'ml',
    label: 'Machine Learning',
    emoji: '🧠',
    purpose: 'Trains & serves models',
    colorToken: 'cat-ml',
    lane: 'serve',
  },
  genai: {
    id: 'genai',
    label: 'Generative AI',
    emoji: '✨',
    purpose: 'Generates from prompts (LLMs)',
    colorToken: 'cat-genai',
    lane: 'serve',
  },
  'vector-retrieval': {
    id: 'vector-retrieval',
    label: 'Vector / Retrieval',
    emoji: '🔢',
    purpose: 'Finds similar content by meaning',
    colorToken: 'cat-vector',
    lane: 'serve',
  },
  agents: {
    id: 'agents',
    label: 'Agents',
    emoji: '🤖',
    purpose: 'Plans & calls tools/models',
    colorToken: 'cat-agents',
    lane: 'serve',
  },
  application: {
    id: 'application',
    label: 'Application / Serving',
    emoji: '🖥️',
    purpose: 'Exposes data & AI to users',
    colorToken: 'cat-application',
    lane: 'analyse',
  },
  observability: {
    id: 'observability',
    label: 'Observability / Quality',
    emoji: '❤️‍🩹',
    purpose: 'Watches freshness, quality, cost',
    colorToken: 'cat-observability',
    lane: 'cross',
  },
};

/** Categories that are drawn as cross-cutting overlays, not sequential boxes (§6). */
export const CROSS_CUTTING: CategoryId[] = [
  'governance',
  'identity',
  'orchestration',
  'observability',
];

// ---------------------------------------------------------------------------
// The abstraction ladder (§4). Every card declares where it sits.
// ---------------------------------------------------------------------------

export type AbstractionLevel =
  | 'PRIMITIVE'
  | 'CONCEPT'
  | 'CAPABILITY'
  | 'CATEGORY'
  | 'STANDARD'
  | 'TECHNOLOGY'
  | 'PRODUCT'
  | 'PLATFORM';

export const ABSTRACTION_ORDER: AbstractionLevel[] = [
  'PRIMITIVE',
  'CONCEPT',
  'CAPABILITY',
  'CATEGORY',
  'STANDARD',
  'TECHNOLOGY',
  'PRODUCT',
  'PLATFORM',
];

// ---------------------------------------------------------------------------
// Card families (§8) — the visual "what kind of thing is this" grouping.
// ---------------------------------------------------------------------------

export type CardFamily =
  | 'CONCEPT' // Object Storage, Distributed Compute
  | 'FORMAT' // SQL, Parquet, Iceberg (open standards/formats)
  | 'OSS' // Spark, Kafka, Airflow, PostgreSQL
  | 'CLOUD_SERVICE' // S3, BigQuery, Bedrock
  | 'COMMERCIAL' // Snowflake, Fivetran, Confluent
  | 'DATABRICKS'; // Unity Catalog, Lakeflow Connect, Lakebase

// ---------------------------------------------------------------------------
// Vendors (§44 filter pills).
// ---------------------------------------------------------------------------

export type VendorId =
  | 'generic'
  | 'oss'
  | 'aws'
  | 'azure'
  | 'gcp'
  | 'databricks'
  | 'snowflake'
  | 'other';

export interface VendorMeta {
  id: VendorId;
  label: string;
}

export const VENDORS: Record<VendorId, VendorMeta> = {
  generic: { id: 'generic', label: 'Generic' },
  oss: { id: 'oss', label: 'Open Source' },
  aws: { id: 'aws', label: 'AWS' },
  azure: { id: 'azure', label: 'Azure' },
  gcp: { id: 'gcp', label: 'GCP' },
  databricks: { id: 'databricks', label: 'Databricks' },
  snowflake: { id: 'snowflake', label: 'Snowflake' },
  other: { id: 'other', label: 'Other' },
};

export type CloudId = 'aws' | 'azure' | 'gcp' | 'any' | 'on-prem';

/** Freshness bands used by Follow Data and overlays (§16, §22). */
export type FreshnessBand =
  | 'real-time' // sub-second to seconds
  | 'near-real-time' // seconds to a couple of minutes
  | 'minutes'
  | 'hourly'
  | 'daily' // T+1 batch
  | 'source-of-truth'; // it IS the live state (operational DB)
