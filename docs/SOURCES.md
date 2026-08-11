# Sources & accuracy log

Accuracy is the top priority of this project (§59). Every claim the game makes carries a
`source_type`. This file records the source policy, what the provided PDFs are (and how each is
handled), and the facts flagged for live verification.

## Source-type policy

| Tag | Meaning |
|---|---|
| `NEUTRAL_SOURCE` | Verifiable against a primary neutral source (papers, standards, official neutral docs). |
| `OPEN_SOURCE_DOC` | Official open-source project docs (Apache, PostgreSQL, dbt…). |
| `CLOUD_VENDOR_DOC` | Official cloud-vendor docs (AWS, Microsoft Learn, Google Cloud). |
| `DATABRICKS_DOC` | Official Databricks documentation. |
| `DATABRICKS_INTERNAL` | Internal Databricks material (e.g. the Compete View). **Not** a neutral fact. |
| `VENDOR_CLAIM` | A vendor marketing/competitive claim. **Never** promoted to neutral. |
| `GAME_DESIGN` | A framing/analogy invented for this game. |
| `MODEL_INFERENCE` | Reasoning/synthesis; plausible but not directly sourced. |
| `NEEDS_VERIFICATION` | A gap not supported by provided sources — check before trusting. |

## Provided source material and how it is handled

- **`Databricks Intelligence Platform Overview.pdf`** (read) — the source of the **architectural
  grammar**: Source → Ingest → Transform → Query/Process → Serve → Analysis, with
  Orchestration / Storage / Governance / Identity as cross-cutting overlays. Used as *inspiration*
  for the vendor-neutral zones; **not copied**. Product placements tagged `DATABRICKS_DOC`.
- **`Kenza — Lethal Rookies_ DB Product Study Guide.pdf`** (digested) — Databricks product/sales
  guide (~2026). Confirms **current product naming** (Lakeflow Connect/Jobs, Spark Declarative
  Pipelines, Lakebase, Agent Bricks, AI/BI + Genie, Databricks One). Used for product↔concept
  mapping and misconception quotes; performance/cost claims tagged `VENDOR_CLAIM`.
- **`Databricks Compete View — Product by Product (Internal).pdf`** (read) — internal competitive
  matrix. Used **only** for product↔competitor alternative mappings. **Every** "why better" /
  perf / cost line is `DATABRICKS_INTERNAL` and never presented as neutral fact.
- **`eBook — The Evolution of the Data Warehouse.pdf`** (digested) — a **Panoply.io (2017)
  marketing eBook**, *not* Databricks and *not* neutral history; it predates the lakehouse era.
  Reserved for the future chronological "Tycoon" mode; its statistics ("70% keeping the lights
  on", "$3000/TB", "up to 5× compression") are `VENDOR_CLAIM`/illustrative only.
- **`Lethal Rookie — Technical Interview.pdf`** (digested) — interview prep. Source of the
  medallion pattern and Customer-360 / real-time-inventory example flows and misconception Q&A.
- **`Foundations_Modern_Data_AI_Architecture_Blueprint_v2.pdf`** — the stated primary spec —
  **was not present on the machine.** The written build brief was treated as authoritative. The
  standalone Azure/AWS/GCP diagram image files were also not present; those diagrams live inside
  the Platform Overview PDF, which was read.

## Neutral anchors used in the slice (standard references)

- Object storage semantics — AWS S3 concepts (`CLOUD_VENDOR_DOC`).
- Parquet columnar format — Apache Parquet spec (`OPEN_SOURCE_DOC`).
- Table formats — Delta Lake protocol / VLDB 2020; Apache Iceberg spec (`OPEN_SOURCE_DOC` /
  `NEUTRAL_SOURCE`). Delta and Iceberg are **two implementations of the same idea**.
- Distributed compute — MapReduce (Dean & Ghemawat, OSDI 2004); Spark RDD (NSDI 2012).
- OLTP vs OLAP — standard workload characterization.
- Storage/compute separation was **not invented by Snowflake** — popularised at scale (SIGMOD 2016).

## Facts flagged for live verification (browsing was erroring at build time)

- Exact current Databricks names: "Spark Declarative Pipelines" vs "Lakeflow Declarative
  Pipelines" vs legacy "DLT" — the 2026 study guide uses all three; cards use the current
  primary and note the alias.
- Lakebase GA status & storage caps; Databricks Apps HA status (study guide flagged as moving).
- S3 "eleven 9s" durability — an AWS **claim**, tagged `VENDOR_CLAIM`.
- Delta ↔ Iceberg interop via UniForm.

Cards touching these carry `confidence: 'medium'` and/or a `NEEDS_VERIFICATION`/`VENDOR_CLAIM`
source until confirmed against primary docs.
