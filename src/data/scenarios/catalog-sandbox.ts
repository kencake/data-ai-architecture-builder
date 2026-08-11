import { Scenario, ArchitectureTemplate } from './schema';
import { allCards } from '../cards';

/**
 * A sandbox scenario that exposes EVERY card in the library, so the full product
 * catalog can be browsed, dragged, inspected, and swapped (no scoring pressure).
 *
 * It ships several complete REFERENCE ARCHITECTURES across clouds/vendors as
 * starting points (§63). Every node can then be swapped for an alternative from
 * the inspector, so you can explore "what if this were Snowflake / BigQuery / …".
 * All edges are chosen to be semantically legal so the diagrams read cleanly.
 */

const awsLakehouse: ArchitectureTemplate = {
  id: 'ref-aws-lakehouse',
  label: 'AWS Lakehouse (batch + streaming)',
  kind: 'complete',
  description:
    'A full AWS lakehouse: batch BI path plus a real-time streaming path, governed by Unity Catalog. Swap any box for an alternative from the inspector.',
  nodes: [
    { key: 'sf', cardId: 'commercial.salesforce', pos: { x: 0, y: 60 } },
    { key: 'fv', cardId: 'commercial.fivetran', pos: { x: 230, y: 60 } },
    { key: 's3', cardId: 'aws.s3', pos: { x: 470, y: 150 }, chips: ['fmt.parquet', 'fmt.delta'] },
    { key: 'spark', cardId: 'oss.spark', pos: { x: 710, y: 60 } },
    { key: 'dbsql', cardId: 'dbx.dbsql', pos: { x: 950, y: 60 } },
    { key: 'pbi', cardId: 'azure.powerbi', pos: { x: 1190, y: 60 } },
    // streaming path
    { key: 'pg', cardId: 'oss.postgresql', pos: { x: 0, y: 300 } },
    { key: 'dms', cardId: 'aws.dms', pos: { x: 230, y: 300 } },
    { key: 'msk', cardId: 'aws.msk', pos: { x: 470, y: 340 } },
    { key: 'flink', cardId: 'oss.flink', pos: { x: 710, y: 300 } },
    // governance overlay
    { key: 'uc', cardId: 'dbx.unity-catalog', pos: { x: 600, y: 470 } },
  ],
  edges: [
    { from: 'sf', to: 'fv', type: 'INGESTS_FROM' },
    { from: 'fv', to: 's3', type: 'WRITES_TO' },
    { from: 's3', to: 'spark', type: 'READS_FROM' },
    { from: 'spark', to: 'dbsql', type: 'TRANSFORMS_TO' },
    { from: 'dbsql', to: 'pbi', type: 'SERVES_TO' },
    { from: 'pg', to: 'dms', type: 'CAPTURES_CHANGES_FROM' },
    { from: 'dms', to: 'msk', type: 'PRODUCES_EVENTS_TO' },
    { from: 'msk', to: 'flink', type: 'PRODUCES_EVENTS_TO' },
    { from: 'flink', to: 's3', type: 'WRITES_TO' },
    { from: 'uc', to: 's3', type: 'GOVERNS' },
    { from: 'uc', to: 'dbsql', type: 'GOVERNS' },
  ],
};

const azureFabric: ArchitectureTemplate = {
  id: 'ref-azure-fabric',
  label: 'Azure / Fabric stack',
  kind: 'complete',
  description:
    'A Microsoft-centric stack: ADF ingests into ADLS, Fabric Spark transforms, a Fabric Warehouse serves Power BI, governed by Purview.',
  nodes: [
    { key: 'sf', cardId: 'commercial.salesforce', pos: { x: 0, y: 120 } },
    { key: 'adf', cardId: 'azure.adf', pos: { x: 230, y: 120 } },
    { key: 'adls', cardId: 'azure.adls', pos: { x: 470, y: 120 }, chips: ['fmt.parquet', 'fmt.delta'] },
    { key: 'spark', cardId: 'fabric.spark', pos: { x: 710, y: 120 } },
    { key: 'wh', cardId: 'fabric.warehouse', pos: { x: 950, y: 120 } },
    { key: 'pbi', cardId: 'azure.powerbi', pos: { x: 1190, y: 120 } },
    { key: 'pv', cardId: 'azure.purview', pos: { x: 600, y: 320 } },
  ],
  edges: [
    { from: 'sf', to: 'adf', type: 'INGESTS_FROM' },
    { from: 'adf', to: 'adls', type: 'WRITES_TO' },
    { from: 'adls', to: 'spark', type: 'READS_FROM' },
    { from: 'spark', to: 'wh', type: 'TRANSFORMS_TO' },
    { from: 'wh', to: 'pbi', type: 'SERVES_TO' },
    { from: 'pv', to: 'adls', type: 'GOVERNS' },
    { from: 'pv', to: 'wh', type: 'GOVERNS' },
  ],
};

const gcpStack: ArchitectureTemplate = {
  id: 'ref-gcp',
  label: 'GCP stack',
  kind: 'complete',
  description:
    'A Google Cloud stack: land data in GCS, transform on Dataproc, serve analytics from BigQuery to Looker, governed by Dataplex.',
  nodes: [
    { key: 'sf', cardId: 'commercial.salesforce', pos: { x: 0, y: 120 } },
    { key: 'fv', cardId: 'commercial.fivetran', pos: { x: 230, y: 120 } },
    { key: 'gcs', cardId: 'gcp.gcs', pos: { x: 470, y: 120 }, chips: ['fmt.parquet'] },
    { key: 'dp', cardId: 'gcp.dataproc', pos: { x: 710, y: 120 } },
    { key: 'bq', cardId: 'gcp.bigquery', pos: { x: 950, y: 120 } },
    { key: 'lk', cardId: 'gcp.looker', pos: { x: 1190, y: 120 } },
    { key: 'dx', cardId: 'gcp.dataplex', pos: { x: 600, y: 320 } },
  ],
  edges: [
    { from: 'sf', to: 'fv', type: 'INGESTS_FROM' },
    { from: 'fv', to: 'gcs', type: 'WRITES_TO' },
    { from: 'gcs', to: 'dp', type: 'READS_FROM' },
    { from: 'dp', to: 'bq', type: 'TRANSFORMS_TO' },
    { from: 'bq', to: 'lk', type: 'SERVES_TO' },
    { from: 'dx', to: 'gcs', type: 'GOVERNS' },
    { from: 'dx', to: 'bq', type: 'GOVERNS' },
  ],
};

const snowflakeStack: ArchitectureTemplate = {
  id: 'ref-snowflake',
  label: 'Snowflake stack',
  kind: 'complete',
  description:
    'A Snowflake-centric stack: native connectors load the warehouse, dbt transforms in-warehouse, Snowsight dashboards on top, governed by Horizon.',
  nodes: [
    { key: 'sf', cardId: 'commercial.salesforce', pos: { x: 0, y: 120 } },
    { key: 'conn', cardId: 'snowflake.connectors', pos: { x: 240, y: 120 } },
    { key: 'wh', cardId: 'snowflake.gen2', pos: { x: 520, y: 120 } },
    { key: 'dbt', cardId: 'oss.dbt', pos: { x: 520, y: 300 } },
    { key: 'snow', cardId: 'snowflake.snowsight', pos: { x: 800, y: 120 } },
    { key: 'hz', cardId: 'snowflake.horizon', pos: { x: 660, y: 320 } },
  ],
  edges: [
    { from: 'sf', to: 'conn', type: 'INGESTS_FROM' },
    { from: 'conn', to: 'wh', type: 'WRITES_TO' },
    { from: 'dbt', to: 'wh', type: 'TRANSFORMS_TO' },
    { from: 'wh', to: 'snow', type: 'SERVES_TO' },
    { from: 'hz', to: 'wh', type: 'GOVERNS' },
  ],
};

const medallion: ArchitectureTemplate = {
  id: 'ref-medallion',
  label: 'Medallion (bronze → silver → gold)',
  kind: 'complete',
  description:
    'The medallion pattern made concrete: raw data lands in Bronze on S3, Spark refines it to Silver, then aggregates to Gold, served to BI. All three layers are Delta tables on the same storage — a quality convention, not three products. Unity Catalog governs across them.',
  nodes: [
    { key: 'src', cardId: 'commercial.salesforce', pos: { x: 0, y: 140 } },
    { key: 'ing', cardId: 'dbx.lakeflow-connect', pos: { x: 210, y: 140 } },
    // bronze / silver / gold all live on object storage as Delta tables,
    // each produced by a declarative-pipeline transform from the previous layer.
    { key: 'bronze', cardId: 'aws.s3', pos: { x: 420, y: 40 }, chips: ['fmt.parquet', 'fmt.delta'] },
    { key: 'toSilver', cardId: 'dbx.spark-declarative', pos: { x: 640, y: 140 } },
    { key: 'silver', cardId: 'aws.s3', pos: { x: 860, y: 40 }, chips: ['fmt.delta'] },
    { key: 'toGold', cardId: 'oss.spark', pos: { x: 1060, y: 140 } },
    { key: 'gold', cardId: 'aws.s3', pos: { x: 1280, y: 40 }, chips: ['fmt.delta'] },
    { key: 'sql', cardId: 'dbx.dbsql', pos: { x: 1280, y: 240 } },
    { key: 'bi', cardId: 'dbx.aibi', pos: { x: 1280, y: 400 } },
    { key: 'uc', cardId: 'dbx.unity-catalog', pos: { x: 640, y: 340 } },
  ],
  edges: [
    { from: 'src', to: 'ing', type: 'INGESTS_FROM' },
    { from: 'ing', to: 'bronze', type: 'WRITES_TO' },
    { from: 'bronze', to: 'toSilver', type: 'READS_FROM' }, // bronze → refine
    { from: 'toSilver', to: 'silver', type: 'WRITES_TO' }, // → silver
    { from: 'silver', to: 'toGold', type: 'READS_FROM' }, // silver → aggregate
    { from: 'toGold', to: 'gold', type: 'WRITES_TO' }, // → gold
    { from: 'gold', to: 'sql', type: 'READS_FROM' }, // query the gold layer
    { from: 'sql', to: 'bi', type: 'SERVES_TO' },
    { from: 'uc', to: 'bronze', type: 'GOVERNS' },
    { from: 'uc', to: 'silver', type: 'GOVERNS' },
    { from: 'uc', to: 'gold', type: 'GOVERNS' },
  ],
};

const ragApp: ArchitectureTemplate = {
  id: 'ref-rag',
  label: 'RAG / AI application',
  kind: 'complete',
  description:
    'A retrieval-augmented app: documents in storage are embedded into a vector index; the app retrieves relevant chunks and calls an LLM to answer. Governed by Unity Catalog.',
  nodes: [
    { key: 'docs', cardId: 'aws.s3', pos: { x: 0, y: 120 } },
    { key: 'embed', cardId: 'dbx.model-serving', pos: { x: 250, y: 120 } },
    { key: 'vec', cardId: 'dbx.vector-search', pos: { x: 500, y: 120 } },
    { key: 'app', cardId: 'dbx.apps', pos: { x: 500, y: 320 } },
    { key: 'llm', cardId: 'aws.bedrock', pos: { x: 780, y: 320 } },
    { key: 'uc', cardId: 'dbx.unity-catalog', pos: { x: 250, y: 480 } },
  ],
  edges: [
    { from: 'docs', to: 'embed', type: 'READS_FROM' },
    { from: 'embed', to: 'vec', type: 'WRITES_TO' },
    { from: 'app', to: 'vec', type: 'RETRIEVES_FROM' },
    { from: 'app', to: 'llm', type: 'CALLS_MODEL' },
    { from: 'uc', to: 'vec', type: 'GOVERNS' },
  ],
};

export const catalogSandbox: Scenario = {
  id: 'catalog',
  company: 'Product Catalog',
  tagline: 'Browse, build from a reference, and swap any component',
  cloud: 'any',
  facts: [
    { emoji: '🧭', label: 'Free explore' },
    { emoji: '📚', label: `${allCards.length} components` },
    { emoji: '🔁', label: 'Swap any node' },
  ],
  description:
    'A free-play sandbox with the complete component library. Start from one of several reference architectures across AWS, Azure/Fabric, GCP, Snowflake, or a RAG app — then click any component to swap it for an alternative and compare.',
  requirements: [],
  availableCards: allCards.map((c) => c.id),
  referencePatterns: [],
  sampleObjects: [],
  templates: [awsLakehouse, medallion, azureFabric, gcpStack, snowflakeStack, ragApp],
  learningObjectives: [
    'Classify any component by its function, not its logo.',
    'See which products are alternatives to each other, and swap between them.',
    'Compare how the same shape is built on AWS, Azure, GCP, and Snowflake.',
  ],
  commonMistakes: [],
};
