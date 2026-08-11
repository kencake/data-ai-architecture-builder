import { Scenario } from './schema';
import { SampleDataObject } from '../dataflow/schema';

/**
 * Scenario 3 — LAKEHOUSE (§58). The first vertical slice. Teaches the brief's
 * headline distinction (§17): storage ≠ file format ≠ table format ≠ compute ≠
 * query engine ≠ catalog, by having the player build:
 *
 *   Salesforce → Fivetran (or Lakeflow Connect) → Amazon S3 [+Parquet +Delta]
 *     → Apache Spark → Databricks SQL → Power BI,   Unity Catalog governing.
 */
export const lakehouseScenario: Scenario = {
  id: 'lakehouse',
  company: 'NorthPeak Retail',
  tagline: 'Unify BI and data science on one governed copy of data',
  cloud: 'aws',
  facts: [
    { emoji: '☁️', label: 'AWS' },
    { emoji: '💾', label: '40 TB history' },
    { emoji: '📈', label: '+2 TB/day' },
    { emoji: '👥', label: '1,200 BI users' },
    { emoji: '🧠', label: '30 data scientists' },
    { emoji: '🛡️', label: 'PII governed' },
  ],
  description:
    'NorthPeak keeps customer and sales data in Salesforce and wants analytics without copying data into many disconnected systems. Business users need SQL and dashboards; data scientists need the same governed data in open formats. Finance can tolerate day-old (T+1) data.',
  requirements: [
    {
      id: 'persist-history',
      emoji: '💾',
      label: 'Retain 40 TB history',
      detail: 'A durable, low-cost place must hold large historical data.',
      check: { kind: 'category-present', category: 'storage' },
      dimensions: ['functional', 'cost', 'scalability'],
    },
    {
      id: 'ingest-source',
      emoji: '📥',
      label: 'Ingest from Salesforce',
      detail: 'Source data must be brought into the platform.',
      check: { kind: 'path-exists', fromCategory: 'source', toCategory: 'storage' },
      dimensions: ['functional'],
    },
    {
      id: 'sql-analytics',
      emoji: '🔎',
      label: 'Business users need SQL',
      detail: 'An analytical query engine must serve SQL to BI users.',
      check: { kind: 'category-present', category: 'query-warehouse' },
      dimensions: ['functional', 'scalability'],
    },
    {
      id: 'bi-consumption',
      emoji: '📊',
      label: 'Dashboards for 1,200 users',
      detail: 'A BI tool must present insights to business users.',
      check: { kind: 'path-exists', fromCategory: 'query-warehouse', toCategory: 'bi' },
      dimensions: ['functional'],
    },
    {
      id: 'governance-pii',
      emoji: '🛡️',
      label: 'PII must be governed',
      detail: 'A governance layer must cover the data assets (masking, access, lineage).',
      check: { kind: 'governs-covers', concept: 'data-catalog' },
      dimensions: ['governance'],
    },
    {
      id: 'open-formats',
      emoji: '🧱',
      label: 'Open formats for data science',
      detail: 'Data should live in open file/table formats so many engines can read it.',
      check: { kind: 'concept-present', concept: 'table-format' },
      dimensions: ['lock-in', 'ai-readiness'],
    },
  ],
  availableCards: [
    'commercial.salesforce',
    'oss.postgresql',
    'commercial.fivetran',
    'dbx.lakeflow-connect',
    'aws.dms',
    'aws.s3',
    'azure.adls',
    'gcp.gcs',
    'fmt.parquet',
    'fmt.delta',
    'fmt.iceberg',
    'oss.spark',
    'dbx.dbsql',
    'snowflake.warehouse',
    'gcp.bigquery',
    'aws.redshift',
    'azure.powerbi',
    'commercial.tableau',
    'dbx.aibi',
    'dbx.unity-catalog',
  ],
  referencePatterns: [
    {
      id: 'batch-bi',
      label: 'Batch enterprise BI path',
      path: [
        'commercial.salesforce',
        'commercial.fivetran',
        'aws.s3',
        'oss.spark',
        'dbx.dbsql',
        'azure.powerbi',
      ],
      acceptableAlternatives: {
        'commercial.fivetran': ['dbx.lakeflow-connect'],
        'aws.s3': ['azure.adls', 'gcp.gcs'],
        'dbx.dbsql': ['snowflake.warehouse', 'gcp.bigquery', 'aws.redshift'],
        'azure.powerbi': ['commercial.tableau', 'dbx.aibi'],
      },
      note:
        'Source → ingest → object storage (with Parquet + Delta) → distributed compute → analytical SQL → BI, governed by a catalog.',
    },
  ],
  sampleObjects: [{ id: 'order-8172', label: 'ORDER #8172' }],
  templates: [
    {
      id: 'lakehouse-complete',
      label: 'Complete reference',
      kind: 'complete',
      description:
        'The full governed lakehouse: Salesforce → Fivetran → S3 (Parquet + Delta) → Spark → Databricks SQL → Power BI, with Unity Catalog governing. Load it to explore, then click any node or run Explain / Follow Data.',
      nodes: [
        { key: 'src', cardId: 'commercial.salesforce', pos: { x: 0, y: 120 } },
        { key: 'ing', cardId: 'commercial.fivetran', pos: { x: 230, y: 120 } },
        { key: 'store', cardId: 'aws.s3', pos: { x: 460, y: 120 }, chips: ['fmt.parquet', 'fmt.delta'] },
        { key: 'proc', cardId: 'oss.spark', pos: { x: 690, y: 120 } },
        { key: 'query', cardId: 'dbx.dbsql', pos: { x: 920, y: 120 } },
        { key: 'bi', cardId: 'azure.powerbi', pos: { x: 1150, y: 120 } },
        { key: 'gov', cardId: 'dbx.unity-catalog', pos: { x: 575, y: 320 } },
      ],
      edges: [
        { from: 'src', to: 'ing', type: 'INGESTS_FROM' },
        { from: 'ing', to: 'store', type: 'WRITES_TO' },
        { from: 'store', to: 'proc', type: 'READS_FROM' },
        { from: 'proc', to: 'query', type: 'TRANSFORMS_TO' },
        { from: 'query', to: 'bi', type: 'SERVES_TO' },
        { from: 'gov', to: 'store', type: 'GOVERNS' },
        { from: 'gov', to: 'query', type: 'GOVERNS' },
      ],
    },
    {
      id: 'lakehouse-skeleton',
      label: 'Starter skeleton',
      kind: 'skeleton',
      description:
        'The source, ingestion, and storage are placed and wired for you. Finish it: add a processing engine, a query engine, and a BI tool — and attach the Parquet + Delta layers and a governance layer.',
      nodes: [
        { key: 'src', cardId: 'commercial.salesforce', pos: { x: 0, y: 120 } },
        { key: 'ing', cardId: 'commercial.fivetran', pos: { x: 230, y: 120 } },
        { key: 'store', cardId: 'aws.s3', pos: { x: 460, y: 120 } },
      ],
      edges: [
        { from: 'src', to: 'ing', type: 'INGESTS_FROM' },
        { from: 'ing', to: 'store', type: 'WRITES_TO' },
      ],
    },
  ],
  learningObjectives: [
    'Distinguish object storage from a file format from a table format.',
    'See that compute (Spark) and query (Databricks SQL) do not permanently store data.',
    'Understand governance as a cross-cutting overlay, not a sequential box.',
    'Follow one record from source to dashboard and name where the bytes live at each step.',
  ],
  commonMistakes: [
    'Treating Parquet or Delta as a standalone box with data flowing "into" it (they are layers on storage).',
    'Wiring Salesforce straight to Power BI, skipping persistence and a query engine.',
    'Placing Unity Catalog as a step between two engines instead of governing across them.',
    'Believing Spark stores the analytical data permanently.',
  ],
};

/**
 * Follow-Data trace for a BATCH OF ORDERS through the reference architecture,
 * told as the medallion lifecycle (§16, §64): raw at source → Bronze (landed
 * as-is) → Silver (cleaned & typed by Spark) → Gold (aggregated by Spark) →
 * Serving (Databricks SQL result-set) → Consumption (Power BI tile).
 *
 * The same rows appear at every step so the learner SEES them get refined:
 * messy source values → deduped/typed silver → business-level gold rollup.
 */
export const order8172: SampleDataObject = {
  id: 'order-8172',
  label: 'Orders batch (incl. #8172)',
  path: [
    'commercial.salesforce',
    'commercial.fivetran',
    'aws.s3',
    'oss.spark',
    'dbx.dbsql',
    'azure.powerbi',
  ],
  steps: [
    {
      card: 'commercial.salesforce',
      title: 'Orders are created in Salesforce',
      whatExistsNow: 'Live operational records — the source of truth, entered by sales reps, with all the messiness of hand-keyed data.',
      representationNow: 'db-row',
      bytesLiveAt: 'commercial.salesforce',
      computeAt: 'commercial.salesforce',
      copied: false,
      transformed: false,
      freshness: 'source-of-truth',
      nextComponentDoes: 'Fivetran will copy these rows out of Salesforce into the platform, exactly as-is.',
      data: {
        layer: 'source',
        caption: 'Operational rows — the system of record',
        columns: ['order_id', 'customer', 'amount', 'ccy', 'created_at', 'region'],
        rows: [
          ['8172', 'acme corp ', '1,240.00', 'usd', '2026/08/10 14:22', 'EMEA'],
          ['8173', 'Globex', '890', 'USD', '08-10-2026', 'AMER'],
          ['8174', 'initech', null, 'usd', '2026/08/10 15:03', 'emea'],
        ],
        note: 'Inconsistent casing, mixed date formats, a null amount, whitespace — raw human input.',
      },
    },
    {
      card: 'commercial.fivetran',
      title: 'Fivetran ingests the batch',
      whatExistsNow: 'The same rows, in transit, being replicated to the destination. No cleaning happens here — Fivetran moves bytes, it does not transform them.',
      representationNow: 'db-row',
      bytesLiveAt: 'commercial.salesforce',
      computeAt: 'commercial.fivetran',
      copied: true,
      transformed: false,
      freshness: 'hourly',
      nextComponentDoes: 'The rows land as Parquet files in Amazon S3 — the Bronze layer.',
      data: {
        layer: 'source',
        caption: 'In transit — byte-for-byte copy, still raw',
        columns: ['order_id', 'customer', 'amount', 'ccy', 'created_at', 'region'],
        rows: [
          ['8172', 'acme corp ', '1,240.00', 'usd', '2026/08/10 14:22', 'EMEA'],
          ['8173', 'Globex', '890', 'USD', '08-10-2026', 'AMER'],
          ['8174', 'initech', null, 'usd', '2026/08/10 15:03', 'emea'],
        ],
        note: 'Fivetran is a pipe, not a processor — the data is unchanged.',
      },
    },
    {
      card: 'aws.s3',
      title: 'Bronze — raw data lands in S3',
      whatExistsNow: 'The rows are now inside Parquet files, tracked as a Delta table. Bronze keeps the data exactly as it arrived — an immutable, replayable landing zone.',
      representationNow: 'parquet-file',
      bytesLiveAt: 'aws.s3',
      computeAt: null,
      copied: true,
      transformed: false,
      freshness: 'hourly',
      nextComponentDoes: 'Spark will read Bronze and clean it into the Silver layer.',
      data: {
        layer: 'bronze',
        caption: 'Bronze table — raw, as-ingested (nothing fixed yet)',
        columns: ['order_id', 'customer', 'amount', 'ccy', 'created_at', 'region', '_ingested_at'],
        rows: [
          ['8172', 'acme corp ', '1,240.00', 'usd', '2026/08/10 14:22', 'EMEA', '2026-08-10T15:10Z'],
          ['8173', 'Globex', '890', 'USD', '08-10-2026', 'AMER', '2026-08-10T15:10Z'],
          ['8174', 'initech', null, 'usd', '2026/08/10 15:03', 'emea', '2026-08-10T15:10Z'],
        ],
        highlightCols: [6],
        note: 'Only an ingestion timestamp is added — Bronze is a faithful copy you can always re-process.',
      },
    },
    {
      card: 'oss.spark',
      title: 'Silver — Spark cleans & standardises',
      whatExistsNow: 'Spark reads Bronze into memory, fixes the mess, and writes a clean, typed, deduplicated Silver table back to S3. This is where quality is enforced.',
      representationNow: 'delta-table-row',
      bytesLiveAt: 'aws.s3',
      computeAt: 'oss.spark',
      copied: false,
      transformed: true,
      freshness: 'hourly',
      nextComponentDoes: 'Spark aggregates Silver into business-level Gold tables.',
      data: {
        layer: 'silver',
        caption: 'Silver table — cleaned, typed, deduplicated',
        columns: ['order_id', 'customer', 'amount_usd', 'created_at', 'region'],
        rows: [
          [8172, 'Acme Corp', 1240.0, '2026-08-10T14:22:00Z', 'EMEA'],
          [8173, 'Globex', 890.0, '2026-08-10T00:00:00Z', 'AMER'],
          [8174, 'Initech', 0.0, '2026-08-10T15:03:00Z', 'EMEA'],
        ],
        highlightCols: [0, 1, 2, 3, 4],
        note: 'Names title-cased, amounts cast to numbers, dates to ISO-8601, region normalised, null repaired to 0.',
      },
    },
    {
      card: 'oss.spark',
      title: 'Gold — Spark aggregates for the business',
      whatExistsNow: 'Spark rolls Silver up into the metrics the business actually asks for — here, revenue and order counts per region and day. Gold is small, curated, and query-ready.',
      representationNow: 'delta-table-row',
      bytesLiveAt: 'aws.s3',
      computeAt: 'oss.spark',
      copied: false,
      transformed: true,
      freshness: 'hourly',
      nextComponentDoes: 'Databricks SQL will query the Gold table to power a dashboard.',
      data: {
        layer: 'gold',
        caption: 'Gold table — business-level aggregate (daily sales by region)',
        columns: ['order_date', 'region', 'orders', 'revenue_usd'],
        rows: [
          ['2026-08-10', 'EMEA', 2, 1240.0],
          ['2026-08-10', 'AMER', 1, 890.0],
        ],
        highlightCols: [0, 1, 2, 3],
        note: 'Three cleaned rows collapse into two aggregated rows — grouped by region, summed and counted.',
      },
    },
    {
      card: 'dbx.dbsql',
      title: 'Serving — Databricks SQL queries Gold',
      whatExistsNow: 'A SQL query scans the governed Gold table and returns a result-set for the dashboard. The warehouse computes on demand; it does not permanently store the data — the bytes still live in S3.',
      representationNow: 'result-set',
      bytesLiveAt: 'aws.s3',
      computeAt: 'dbx.dbsql',
      copied: false,
      transformed: false,
      freshness: 'minutes',
      nextComponentDoes: 'Power BI receives this result-set and renders it as a tile.',
      data: {
        layer: 'serving',
        caption: 'Query result-set — SELECT region, SUM(revenue_usd) … GROUP BY region',
        columns: ['region', 'revenue_usd'],
        rows: [
          ['EMEA', 1240.0],
          ['AMER', 890.0],
        ],
        highlightCols: [0, 1],
        note: 'A transient result computed at query time — nothing new is persisted.',
      },
    },
    {
      card: 'azure.powerbi',
      title: 'Consumption — Power BI presents the insight',
      whatExistsNow: 'The result-set becomes a chart tile a business user reads. This is the end of the journey: from a messy hand-keyed row to a governed number on a dashboard.',
      representationNow: 'chart',
      bytesLiveAt: 'aws.s3',
      computeAt: null,
      copied: false,
      transformed: false,
      freshness: 'minutes',
      nextComponentDoes: '',
      data: {
        layer: 'consumption',
        caption: 'Dashboard tile — “Revenue by region (today)”',
        columns: ['region', 'revenue', 'share'],
        rows: [
          ['EMEA', '$1,240', '58%'],
          ['AMER', '$890', '42%'],
        ],
        highlightCols: [2],
        note: 'Rendered for humans — currency-formatted, with a computed share of total.',
      },
    },
  ],
};
