import { Concept } from './schema';

/**
 * Concepts taught by the Lakehouse scenario (the first vertical slice). These
 * carry the storage / file-format / table-format / compute / query / catalog
 * distinctions that are the brief's single most important learning goal (§17).
 *
 * Framings that trace to a neutral primary source are tagged NEUTRAL_SOURCE;
 * anything vendor-flavoured is tagged accordingly and never promoted (§59).
 */
export const lakehouseConcepts: Concept[] = [
  {
    id: 'object-storage',
    concept: 'Object storage',
    category: 'storage',
    prerequisites: [],
    analogy:
      'A near-infinite coat check. You hand over any bag (an object) and get a ticket (a key). Later you present the key and get the exact bag back. The coat check does not open your bag, cook with it, or answer questions about what is inside — it just stores and returns it.',
    technical_definition:
      'A storage system that keeps arbitrary blobs (objects) addressed by a unique key within a bucket, accessed over the network via an HTTP API, designed for massive scale and high durability.',
    mechanics:
      'You PUT an object under a key and GET it back by key. There are no rows, no SQL, and no in-place edits of part of a file — you replace whole objects. Data is replicated across hardware for durability. Because it is reached over the network, a single request has higher latency than a local disk, but you can run enormous numbers of them in parallel.',
    why_it_exists:
      'Analytics and AI need to keep huge volumes of raw and processed data cheaply and durably, separately from whatever compute happens to be reading it that day.',
    problem_solved:
      'Cheap, durable, effectively unlimited persistence that many independent compute engines can read from and write to.',
    limitations:
      'It does not execute queries, enforce table schemas, or give you transactions on its own. Point lookups by content require something else on top. Listing millions of objects can be slow.',
    misconception:
      'That object storage is a database. It stores and returns bytes by key; it does not run SQL, join tables, or guarantee ACID transactions by itself.',
    example:
      'Amazon S3, Azure Data Lake Storage Gen2, and Google Cloud Storage all store objects like s3://retailco/bronze/orders/part-0001.parquet.',
    one_level_deeper:
      'Because storage is decoupled from compute, ten different engines (Spark, a SQL warehouse, a Python job) can all read the same objects. That separation is the architectural foundation of the data lake and the lakehouse.',
    implemented_by: ['aws.s3', 'azure.adls', 'gcp.gcs', 'concept.object-storage'],
    sources: [
      { type: 'CLOUD_VENDOR_DOC', reference: 'AWS S3 concepts (buckets, keys, objects, durability)', confidence: 'high' },
      { type: 'GAME_DESIGN', reference: 'Coat-check analogy', confidence: 'high' },
    ],
  },
  {
    id: 'file-format',
    concept: 'File format',
    category: 'file-format',
    prerequisites: ['object-storage'],
    analogy:
      'The difference between writing a list on a shopping receipt (one item per line, top to bottom) versus a spreadsheet column (all the prices stacked together). Same facts, different physical arrangement on the page — and one arrangement is far faster to total up.',
    technical_definition:
      'A specification for how data is encoded as bytes inside a single file: the layout, the types, and any compression.',
    mechanics:
      'Row formats (CSV, JSON) store each record together, which suits reading whole rows. Columnar formats (Parquet) store each column together and compress it, so a query that needs 2 of 30 columns reads only those two — far less I/O for analytics.',
    why_it_exists:
      'How bytes are arranged inside a file dramatically changes how much a query engine must read, and therefore how fast and cheap analytics is.',
    problem_solved:
      'Efficient encoding and, for columnar formats, dramatically cheaper analytical scans and better compression.',
    limitations:
      'A file format on its own gives you no notion of a "table", no transactions, and no way to safely handle many writers at once. It is just the encoding of one file.',
    misconception:
      'That Parquet is object storage, a database, or the same thing as Delta Lake. Parquet only defines how one file is encoded; it does not store the file (object storage does) or manage a table over many files (a table format does).',
    example:
      'orders.csv (row-oriented, human-readable) vs orders.parquet (columnar, compressed) holding the identical rows.',
    one_level_deeper:
      'Parquet stores data in row groups, each split into column chunks with statistics (min/max). Engines skip chunks that cannot match a filter — reading less is the whole point.',
    implemented_by: ['fmt.parquet', 'concept.file-format'],
    sources: [
      { type: 'OPEN_SOURCE_DOC', reference: 'Apache Parquet format documentation', confidence: 'high' },
    ],
  },
  {
    id: 'table-format',
    concept: 'Table format',
    category: 'table-format',
    prerequisites: ['file-format'],
    analogy:
      'A librarian who keeps a master ledger over a room full of boxes (the files). The ledger records which boxes make up "the orders table" right now, what the columns are, and every change over time — so readers see one consistent table even while someone is adding new boxes.',
    technical_definition:
      'A metadata and transaction layer over data files in storage that turns a folder of files into a reliable table with a schema, ACID transactions, and a version history.',
    mechanics:
      'A transaction log records which files belong to the table at each version and every add/remove. Readers get a consistent snapshot; concurrent writers coordinate through the log instead of corrupting each other. Because every version is recorded, you can query the table as of an earlier point ("time travel").',
    why_it_exists:
      'Raw files on a data lake had no transactions, so concurrent writes and failed jobs left tables half-written and untrustworthy — the "data swamp". Table formats bring database-grade reliability to files on cheap storage.',
    problem_solved:
      'ACID transactions, schema enforcement, and consistent reads over files in object storage — the reliability of a warehouse on the openness of a lake.',
    limitations:
      'A table format is not a compute engine and not storage. It manages metadata; an engine (Spark, a SQL warehouse) still does the actual reading and computing, and object storage still holds the bytes.',
    misconception:
      'That Delta Lake and Databricks are the same thing, or that a table format stores the data. Delta Lake is an open table format (Apache Iceberg and Hudi are alternatives); the bytes still live in object storage as Parquet files.',
    example:
      'Delta Lake keeps a _delta_log/ transaction log beside the Parquet files in S3, so the "orders" table reads consistently even mid-write.',
    one_level_deeper:
      'Delta and Iceberg are two implementations of the same idea. Neither "invented" transactional tables on a lake; both give a log-backed snapshot over immutable data files.',
    implemented_by: ['fmt.delta', 'fmt.iceberg', 'concept.table-format'],
    sources: [
      { type: 'OPEN_SOURCE_DOC', reference: 'Delta Lake protocol; Apache Iceberg spec', confidence: 'high' },
      { type: 'NEUTRAL_SOURCE', reference: 'Delta Lake (VLDB 2020); Iceberg (Apache, Netflix origin)', confidence: 'high' },
    ],
  },
  {
    id: 'distributed-compute',
    concept: 'Distributed compute',
    category: 'processing',
    prerequisites: ['object-storage'],
    analogy:
      'One person counting every ballot in a warehouse would take days. Split the ballots across a hundred counters, each tallies their pile, then combine the subtotals. The work finishes in a fraction of the time — but now you must coordinate the counters and move piles between them.',
    technical_definition:
      'A processing model that splits a large dataset into partitions and runs the same computation in parallel across many worker machines, combining partial results.',
    mechanics:
      'A driver plans the work; workers each read a partition from storage, compute on it in memory, and produce partial results. Operations that need data from other partitions (joins, group-by) trigger a shuffle — moving data across the network between workers, which is the expensive step.',
    why_it_exists:
      'Datasets outgrew what a single machine could hold or process in acceptable time; scaling out across commodity machines is cheaper and more elastic than one ever-bigger machine.',
    problem_solved:
      'Processing datasets far larger than one machine, by scaling horizontally and running in parallel.',
    limitations:
      'Compute is transient: it holds data in memory only while running and persists nothing by itself. Shuffles and coordination add overhead, so it is overkill for small data.',
    misconception:
      'That the compute engine stores your analytical data permanently. Spark processes data and writes results out to storage; when the cluster stops, its memory is gone. Storage and compute are different layers.',
    example:
      'Apache Spark reads Parquet files from S3 across many executors, transforms them in parallel, and writes the result back to a Delta table.',
    one_level_deeper:
      'Because compute is separate from storage, you spin up compute to do work and shut it down after — paying for compute and storage independently. That elasticity is a core lakehouse economic argument.',
    implemented_by: ['oss.spark', 'oss.flink', 'concept.distributed-compute'],
    sources: [
      { type: 'NEUTRAL_SOURCE', reference: 'Dean & Ghemawat, MapReduce (OSDI 2004); Spark RDD paper (NSDI 2012)', confidence: 'high' },
    ],
  },
  {
    id: 'olap',
    concept: 'OLAP (analytical query)',
    category: 'query-warehouse',
    prerequisites: ['table-format'],
    analogy:
      'Asking "what were total sales by country last quarter?" — you must sweep across a huge number of records and summarise, rather than fetch one specific order. It is reading the whole library to write a summary, not grabbing one book.',
    technical_definition:
      'Online Analytical Processing: workloads of large scans, aggregations, and joins over historical data, measured by how fast big questions are answered.',
    mechanics:
      'An analytical query engine scans many rows (ideally only the needed columns, thanks to columnar formats), aggregates and joins them, and returns a summarised result. It is optimised for throughput over huge datasets, not for tiny point lookups.',
    why_it_exists:
      'Analytics asks broad questions over lots of data — the opposite of an application fetching one record — so it needs a system designed for big scans.',
    problem_solved:
      'Fast answers to broad, historical, aggregate questions over large datasets.',
    limitations:
      'Analytical engines are poor at many tiny low-latency writes/reads (that is OLTP). Running heavy analytics on an operational database starves the application.',
    misconception:
      'That PostgreSQL and Snowflake are interchangeable because both speak SQL. They target opposite workloads: OLTP (small, fast, transactional) versus OLAP (big scans, aggregation). Same language, different physical design.',
    example:
      'SELECT country, SUM(amount) FROM orders GROUP BY country — a full scan and aggregation, ideal for a warehouse, painful for an operational DB.',
    one_level_deeper:
      'OLAP favours columnar storage and denormalised models; OLTP favours row storage and normalised schemas and indexes. The workload dictates the physical design.',
    implemented_by: ['dbx.dbsql', 'snowflake.warehouse', 'gcp.bigquery', 'aws.redshift', 'concept.data-warehouse'],
    sources: [
      { type: 'NEUTRAL_SOURCE', reference: 'Standard OLTP vs OLAP workload characterization', confidence: 'high' },
    ],
  },
  {
    id: 'data-catalog',
    concept: 'Data catalog & governance',
    category: 'governance',
    prerequisites: [],
    analogy:
      'The front desk and rulebook of a large building: a directory of every room and asset, who is allowed into each, a visitor log of who went where, and a map of how rooms connect. It does not manufacture anything inside the rooms — it governs access and keeps the record.',
    technical_definition:
      'A central system that records metadata about data and AI assets — schemas, ownership, permissions, lineage, audit — and enforces who can access what.',
    mechanics:
      'Assets (tables, files, models, dashboards) are registered once. The catalog holds their definitions and access policies (including row- and column-level rules and masking), records lineage as data flows between assets, and logs access for audit. Engines check the catalog to decide what a user may read.',
    why_it_exists:
      'When many engines and teams share the same data, you need one consistent place to define permissions, prove compliance, and trace where data came from — instead of separate, drifting rules per system.',
    problem_solved:
      'Consistent access control, auditability, discovery, and lineage across all data and AI assets, independent of which engine touches them.',
    limitations:
      'A catalog governs and describes; it does not store your table data or transform it. It is a cross-cutting layer, not a step in the data flow.',
    misconception:
      'That a catalog like Unity Catalog transforms data or is just another processing box between two engines. It governs assets across the whole platform; it neither moves nor reshapes the data.',
    example:
      'Unity Catalog masks the email column for non-privileged roles and records that the gold "customer_360" table was derived from silver "orders" and "web_events".',
    one_level_deeper:
      'Because governance is cross-cutting, it is drawn as an overlay spanning many components (§6, §20), not as a sequential node with data flowing through it.',
    implemented_by: ['dbx.unity-catalog', 'concept.data-catalog'],
    sources: [
      { type: 'DATABRICKS_DOC', reference: 'Unity Catalog: access control, lineage, audit', confidence: 'high' },
    ],
  },
  {
    id: 'ingestion-cdc',
    concept: 'Ingestion & CDC',
    category: 'ingestion',
    prerequisites: [],
    analogy:
      'Instead of re-photocopying an entire ledger every night to see what changed, a clerk notes only the lines that were added, edited, or crossed out since yesterday, and forwards just those.',
    technical_definition:
      'Ingestion brings data from source systems into the platform. Change Data Capture (CDC) is an ingestion strategy that moves only inserts, updates, and deletes that occurred since the last known point, rather than copying everything.',
    mechanics:
      'A full load copies an entire source once. Incremental ingestion copies new/changed rows on a schedule. CDC reads the source database transaction log to detect row-level changes as they happen and forwards them, so downstream systems stay close to current without full recopies.',
    why_it_exists:
      'Re-copying large sources repeatedly is slow and expensive; systems need an efficient way to stay in sync and, for CDC, to stay nearly current.',
    problem_solved:
      'Getting source data into the platform efficiently, and (with CDC) keeping it fresh without full reloads.',
    limitations:
      'A managed connector or CDC tool moves data; it does not itself model, clean, or permanently store the analytical dataset — those are separate layers.',
    misconception:
      'That ingestion tools transform data into business models. They mostly move/replicate; transformation is a downstream concern.',
    example:
      'Fivetran ingests Salesforce objects into the platform; AWS DMS captures row changes from PostgreSQL via CDC.',
    one_level_deeper:
      'Batch ingestion sets a freshness floor: if you ingest once every 24h, no downstream speed can make data fresher than a day old — which is why real-time needs streaming ingestion or CDC.',
    implemented_by: ['dbx.lakeflow-connect', 'commercial.fivetran', 'aws.dms', 'concept.ingestion'],
    sources: [
      { type: 'MODEL_INFERENCE', reference: 'Standard ingestion / CDC characterization', confidence: 'high' },
    ],
  },
  {
    id: 'bi',
    concept: 'Business intelligence (BI)',
    category: 'bi',
    prerequisites: ['olap'],
    analogy:
      'The dashboard of a car: it does not drive or hold fuel, it presents the numbers a person needs to make decisions, in a form they can read at a glance.',
    technical_definition:
      'Tools that present analytical results to people as dashboards, reports, and metrics, usually by querying an analytical engine.',
    mechanics:
      'A BI tool connects to a query engine, sends SQL for each visual, and renders the results as charts and dashboards. Some cache/extract data for speed; the heavy computation happens in the engine it queries, not in the BI tool itself.',
    why_it_exists:
      'Decision-makers need trustworthy, digestible views of data without writing queries themselves.',
    problem_solved:
      'Turning query results into human-consumable insight and self-service analytics.',
    limitations:
      'BI presents; it does not persist the analytical dataset or do the large-scale computation. It depends on an upstream query engine and governed data.',
    misconception:
      'That the dashboard "contains" the data. It renders results computed elsewhere; the numbers live in and are computed by the warehouse/lakehouse it queries.',
    example:
      'Power BI and Tableau query Databricks SQL, then render revenue-by-region dashboards for business users.',
    one_level_deeper:
      'A semantic layer sits between BI and the engine to define metrics once (e.g. what "active customer" means) so every dashboard agrees.',
    implemented_by: ['azure.powerbi', 'commercial.tableau', 'dbx.aibi', 'concept.bi'],
    sources: [
      { type: 'MODEL_INFERENCE', reference: 'Standard BI tool characterization', confidence: 'high' },
    ],
  },
];
