import { Concept } from './schema';

/**
 * Architecture PATTERNS — recognizable shapes rather than single components.
 * Medallion (bronze/silver/gold) is the canonical lakehouse data-quality layering
 * and shows up in nearly every Databricks reference architecture, so learners
 * must recognize it. Framing follows Databricks documentation (tagged
 * DATABRICKS_DOC) with neutral data-modeling roots noted.
 */
export const patternConcepts: Concept[] = [
  {
    id: 'medallion',
    concept: 'Medallion architecture (bronze / silver / gold)',
    category: 'transformation',
    prerequisites: ['table-format', 'distributed-compute'],
    analogy:
      'A water-treatment plant with three tanks. Raw water arrives in the first tank exactly as it came in (bronze). The second tank filters and clarifies it (silver). The third bottles clean, labelled water ready to drink (gold). Nothing is thrown away — each tank has a clear job, and you can always go back to the raw source.',
    technical_definition:
      'A data-design pattern that organises lakehouse tables into three progressive quality layers — Bronze (raw ingested data), Silver (cleaned, conformed, deduplicated), and Gold (business-level aggregates ready for consumption) — each materialised as tables (usually Delta) in the same lakehouse.',
    mechanics:
      'Ingestion lands source data as-is into Bronze tables (an auditable raw copy). Transformations then read Bronze and write Silver: validating types, deduplicating, joining reference data, applying schema. A further step reads Silver and writes Gold: aggregating by business entity (e.g. customer_360, daily_sales) optimised for BI and ML. Each layer is a set of tables, and the same query engine and governance apply across all three.',
    why_it_exists:
      'Jumping straight from messy source data to business dashboards makes pipelines brittle and untrustworthy. Explicit layers separate "keep an exact raw copy", "make it clean and correct", and "shape it for the business" — so failures are isolated, logic is reusable, and you can always reprocess from the raw layer.',
    problem_solved:
      'Reliable, debuggable, incremental refinement of data on the lakehouse, with a durable raw copy and clear ownership of each transformation stage.',
    limitations:
      'The layers are a convention, not a product — nothing enforces them for you; teams still must design the transformations. Not every workload needs all three layers, and over-layering small pipelines adds needless hops and cost.',
    misconception:
      'That bronze/silver/gold are separate storage systems or products. They are just tables (typically Delta) in the SAME lakehouse on the SAME object storage — a naming/quality convention, not three different technologies. Also: gold is not "the only useful data" — data science often reads silver or even bronze.',
    example:
      'Bronze: raw Salesforce + clickstream landed hourly. Silver: deduplicated, PII-masked, conformed customer and event tables. Gold: a customer_360 table aggregating lifetime value and churn features for BI and ML.',
    one_level_deeper:
      'Because every layer is a governed table with lineage, you get end-to-end traceability (gold → silver → bronze → source) and can time-travel or reprocess any layer. The pattern pairs naturally with declarative pipelines that express each layer as a transformation of the previous one.',
    implemented_by: ['dbx.spark-declarative', 'oss.dbt', 'oss.spark'],
    sources: [
      { type: 'DATABRICKS_DOC', reference: 'Databricks medallion architecture (bronze/silver/gold) documentation', confidence: 'high' },
      { type: 'NEUTRAL_SOURCE', reference: 'Dimensional modeling / staging-layer lineage (Kimball) as conceptual roots', confidence: 'medium' },
    ],
  },
];
