# Data & AI Architecture Builder

An interactive educational game for learning modern **Data + AI architecture from first
principles**. You build architectures on a whiteboard-style canvas, inspect every component,
trace one record through the whole system, and get contextual explanations — so an unfamiliar
20–30-box diagram becomes something you can read and reason about.

It teaches **what a thing is and does before which vendor sells it**: every product card maps to
a vendor-neutral concept, and mastery is tracked at the concept level.

## The learning goal

Given any component, you should be able to say: what function it performs; whether it stores /
moves / transforms / queries / serves / governs data; where the bytes physically live; where
compute actually happens; how fresh the data is; what connects to it and why; and what could
replace it. The headline distinction the first scenario drills:

> object storage ≠ file format ≠ table format ≠ compute engine ≠ query engine ≠ catalog.

## Current status — vertical slice

This build is the **Lakehouse vertical slice** (one scenario, end to end) so the UX can be felt
before the full content set is written. It includes:

- Drag-and-drop canvas with typed **semantic edges** (React Flow)
- **Build / Explain / Data-Flow** modes
- **Show Storage / Compute / Governance / Orchestration** overlays
- Component inspector + **edge inspector** with contextual, deterministic explanations
- **✨ Explain Architecture** (organised by data path) and **▶ Follow Data** (ORDER #8172)
- Requirement-relative **scoring** with because-sentences, and requirement→path highlighting
- **Layer chips**: Parquet / Delta / Iceberg attach onto storage (they are not flow boxes)
- ~26 cards + 8 concepts, all with source-integrity tags

## Run it

```bash
npm install
npm run dev       # local dev server
npm run build     # static build into dist/ (deployable to GitHub Pages)
npm run preview
npm test          # engine unit + golden-master tests
```

> **Network note:** if `npm install` fails with `ECONNREFUSED`/`503` against
> `registry.npmjs.org`, this repo ships an `.npmrc` pointing at the Databricks jFrog mirror;
> you may need `npm login --registry=https://databricks.jfrog.io/artifactory/api/npm/npm/` once.

## How it is built (engine ↔ content are decoupled)

Adding card #151 or a new scenario is **data**, not an engine change.

```
src/
  data/        PURE DATA: taxonomy, edge ontology, cards/, concepts/, scenarios/, sources
  engine/      content-free: graph model, validation, paths, requirements, scoring,
               explanations (deterministic — no runtime LLM), overlays
  components/  canvas (React Flow), nodes, library, inspector, scenario header, stepper
  state/       Zustand store: graph, mode, overlays, selection, undo/redo, follow-data
  styles/      design tokens (clean SaaS, light + dark) + app CSS
tests/         golden-master engine tests
docs/          CARDS.md, SCENARIOS.md, SOURCES.md, CONCEPT_GRAPH.md, EXAMPLES.md
```

**Design invariants**
- Scores are **requirement-relative**, never absolute — the same architecture scores
  differently under a different scenario, and multiple graphs can score highly.
- Every claim carries a `source_type` — neutral facts, vendor claims, and game-design
  inventions are never conflated. Databricks internal/compete material is labelled, never
  promoted to neutral fact.
- Explanations are generated deterministically from metadata + graph facts (works static on
  GitHub Pages; no LLM required at runtime).

## Roadmap

The remaining MVP scenarios (Traditional Analytics, Modern Cloud Analytics, Real-Time
Streaming, RAG / AI) and the full 36-card set plug into the same engine as content files.
Later, this shares its knowledge graph with the sibling *Data Systems Tycoon* chronological
simulation.
