import { Card, Capabilities, ComputeKind, Persistence } from './schema';
import {
  AbstractionLevel,
  CardFamily,
  CategoryId,
  CloudId,
  FreshnessBand,
  VendorId,
} from '../taxonomy';
import { EdgeType } from '../edges';
import { SourceRef } from '../sources';

/**
 * Seed format for broad catalog coverage (§7, §56). Hand-authored "deep" cards
 * (lakehouse-cards.ts) carry full analogy/mechanics/misconception prose. Seed
 * cards carry the EDUCATIONAL CORE exactly — category, capabilities, where bytes
 * live, where compute happens, vendor, alternatives — which is what makes the
 * game teach classification. Narrative is concise and, where it comes from the
 * internal Compete View, tagged DATABRICKS_INTERNAL (never neutral fact, §59).
 *
 * expandSeed() fills category-appropriate defaults so a one-line seed becomes a
 * fully valid Card the engine can validate, score, explain, and overlay.
 */

export interface CardSeed {
  id: string;
  name: string;
  vendor: VendorId;
  family: CardFamily;
  level?: AbstractionLevel; // default PRODUCT
  category: CategoryId;
  secondary?: CategoryId[];
  concept: string; // generic_concept id
  purpose: string; // ≤6-word node subtitle
  /** one-line "what it is / how it competes"; tagged per `sourceType` */
  note: string;
  /** capability overrides on top of the category default */
  caps?: Partial<Capabilities>;
  persistence?: Persistence; // override category default
  compute?: ComputeKind; // override category default
  cloud?: CloudId[];
  openSource?: boolean;
  managed?: boolean;
  alternatives?: string[];
  freshness?: FreshnessBand;
  /** limitations / pains — compete talking points to sell against */
  cons?: string[];
  misconception?: { claim: string; why_false: string };
  /** how the `note`/positioning should be sourced */
  sourceType?: SourceRef['type'];
  sourceRef?: string;
  emoji?: string; // override category default emoji
}

// --- category defaults: capabilities, persistence, compute, edge endpoints ---

interface CatDefault {
  caps: Capabilities;
  persistence: Persistence;
  compute: ComputeKind;
  emit: EdgeType[];
  receive: EdgeType[];
}

const C = (over: Partial<Capabilities>): Capabilities => ({
  stores: 'no', processes: 'no', moves: 'no', queries: 'no',
  governs: 'no', serves: 'no', transforms: 'no', orchestrates: 'no',
  ...over,
});

const CATEGORY_DEFAULTS: Partial<Record<CategoryId, CatDefault>> = {
  source: {
    caps: C({ stores: 'yes', serves: 'yes' }), persistence: 'durable', compute: 'oltp',
    emit: ['INGESTS_FROM', 'CAPTURES_CHANGES_FROM'], receive: [],
  },
  'operational-db': {
    caps: C({ stores: 'yes', processes: 'yes', queries: 'yes', serves: 'yes' }),
    persistence: 'durable', compute: 'oltp',
    emit: ['INGESTS_FROM', 'CAPTURES_CHANGES_FROM', 'SERVES_TO', 'READS_FROM'],
    receive: ['WRITES_TO', 'SERVES_TO', 'CALLS_MODEL'],
  },
  ingestion: {
    caps: C({ moves: 'yes', transforms: 'sometimes' }), persistence: 'none', compute: 'batch',
    emit: ['WRITES_TO', 'INGESTS_FROM', 'CAPTURES_CHANGES_FROM', 'PRODUCES_EVENTS_TO'],
    receive: ['INGESTS_FROM', 'CAPTURES_CHANGES_FROM'],
  },
  'stream-transport': {
    caps: C({ moves: 'yes', stores: 'sometimes' }), persistence: 'log', compute: 'none',
    emit: ['PRODUCES_EVENTS_TO', 'CONSUMES_EVENTS_FROM'],
    receive: ['PRODUCES_EVENTS_TO', 'CONSUMES_EVENTS_FROM', 'WRITES_TO'],
  },
  storage: {
    caps: C({ stores: 'yes' }), persistence: 'durable', compute: 'none',
    emit: ['READS_FROM'], receive: ['WRITES_TO'],
  },
  processing: {
    caps: C({ processes: 'yes', moves: 'yes', transforms: 'yes' }), persistence: 'ephemeral', compute: 'batch',
    emit: ['WRITES_TO', 'TRANSFORMS_TO', 'READS_FROM'],
    receive: ['READS_FROM', 'PROCESSES', 'CONSUMES_EVENTS_FROM', 'PRODUCES_EVENTS_TO'],
  },
  transformation: {
    caps: C({ transforms: 'yes', processes: 'sometimes' }), persistence: 'none', compute: 'batch',
    emit: ['TRANSFORMS_TO', 'WRITES_TO'], receive: ['READS_FROM', 'TRANSFORMS_TO'],
  },
  orchestration: {
    caps: C({ orchestrates: 'yes' }), persistence: 'none', compute: 'none',
    emit: ['ORCHESTRATES'], receive: [],
  },
  'query-warehouse': {
    caps: C({ processes: 'yes', queries: 'yes', serves: 'yes', stores: 'sometimes' }),
    persistence: 'durable', compute: 'query',
    emit: ['SERVES_TO', 'READS_FROM', 'TRANSFORMS_TO'],
    receive: ['QUERIES', 'READS_FROM', 'TRANSFORMS_TO', 'WRITES_TO'],
  },
  governance: {
    caps: C({ governs: 'yes' }), persistence: 'none', compute: 'none',
    emit: ['GOVERNS'], receive: [],
  },
  'file-format': {
    caps: C({}), persistence: 'none', compute: 'none', emit: [], receive: [],
  },
  'table-format': {
    caps: C({ governs: 'sometimes' }), persistence: 'none', compute: 'none', emit: [], receive: [],
  },
  bi: {
    caps: C({ queries: 'yes', serves: 'yes', stores: 'sometimes' }), persistence: 'none', compute: 'none',
    emit: ['QUERIES'], receive: ['SERVES_TO'],
  },
  ml: {
    caps: C({ processes: 'yes', serves: 'yes', transforms: 'yes' }), persistence: 'ephemeral', compute: 'training',
    emit: ['CALLS_MODEL', 'SERVES_TO', 'WRITES_TO'], receive: ['READS_FROM', 'CALLS_MODEL', 'PROCESSES'],
  },
  genai: {
    caps: C({ processes: 'yes', serves: 'yes', transforms: 'yes' }), persistence: 'none', compute: 'inference',
    emit: ['SERVES_TO', 'CALLS_MODEL'], receive: ['CALLS_MODEL'],
  },
  'vector-retrieval': {
    caps: C({ stores: 'yes', queries: 'yes', serves: 'yes' }), persistence: 'durable', compute: 'query',
    emit: ['RETRIEVES_FROM', 'SERVES_TO'], receive: ['EMBEDS', 'RETRIEVES_FROM', 'WRITES_TO'],
  },
  agents: {
    caps: C({ processes: 'yes', serves: 'yes', orchestrates: 'sometimes' }), persistence: 'none', compute: 'inference',
    emit: ['CALLS_MODEL', 'RETRIEVES_FROM', 'SERVES_TO'], receive: ['CALLS_MODEL', 'SERVES_TO'],
  },
  application: {
    caps: C({ serves: 'yes' }), persistence: 'none', compute: 'none',
    emit: ['CALLS_MODEL', 'QUERIES', 'RETRIEVES_FROM'], receive: ['SERVES_TO'],
  },
  observability: {
    caps: C({ governs: 'sometimes' }), persistence: 'none', compute: 'none',
    emit: [], receive: [],
  },
  identity: {
    caps: C({ governs: 'sometimes' }), persistence: 'none', compute: 'none',
    emit: ['GOVERNS'], receive: [],
  },
};

const CATEGORY_EMOJI: Record<CategoryId, string> = {
  source: '🗃️', ingestion: '📥', 'stream-transport': '🌊', storage: '🗄️',
  'file-format': '📄', 'table-format': '🧱', processing: '⚙️', transformation: '🔄',
  orchestration: '🕐', 'query-warehouse': '🔎', 'operational-db': '🗃️', governance: '🛡️',
  identity: '🔐', bi: '📊', ml: '🧠', genai: '✨', 'vector-retrieval': '🔢',
  agents: '🤖', application: '🖥️', observability: '❤️‍🩹',
};

const TODAY = '2026-08-10';

const overrideCaps = (base: Capabilities, over?: Partial<Capabilities>): Capabilities =>
  over ? { ...base, ...over } : base;

export function expandSeed(s: CardSeed): Card {
  const def = CATEGORY_DEFAULTS[s.category] ?? CATEGORY_DEFAULTS.storage!;
  const st = s.sourceType ?? 'MODEL_INFERENCE';
  const isInternal = st === 'DATABRICKS_INTERNAL' || st === 'VENDOR_CLAIM';

  return {
    id: s.id,
    name: s.name,
    vendor: s.vendor,
    family: s.family,
    abstraction_level: s.level ?? 'PRODUCT',
    primary_category: s.category,
    secondary_categories: s.secondary ?? [],
    generic_concept: s.concept,
    emoji: s.emoji ?? CATEGORY_EMOJI[s.category],
    short_purpose: s.purpose,
    // seed cards reuse `note` as the plain-language definition; deeper prose is
    // reserved for hand-authored cards.
    analogy: s.note,
    technical_definition: s.note,
    mechanics: s.note,
    capabilities: overrideCaps(def.caps, s.caps),
    persistence: s.persistence ?? def.persistence,
    compute: s.compute ?? def.compute,
    typical_inputs: [],
    typical_outputs: [],
    common_upstream: [],
    common_downstream: [],
    can_emit: def.emit,
    can_receive: def.receive,
    common_use_cases: [],
    cannot_do: [],
    cons: s.cons ?? [],
    misconceptions: s.misconception
      ? [{
          claim: s.misconception.claim,
          why_false: s.misconception.why_false,
          source: { type: st, reference: s.sourceRef ?? 'Compete View / positioning', confidence: 'medium' },
        }]
      : [],
    alternatives: s.alternatives ?? [],
    cloud: s.cloud ?? ['any'],
    open_source: s.openSource ?? false,
    managed_service: s.managed ?? true,
    prerequisites: [],
    related_concepts: [s.concept],
    freshness: s.freshness,
    sources: [
      {
        type: st,
        reference: s.sourceRef ?? (isInternal ? 'Databricks Compete View (Internal)' : 'Product positioning'),
        confidence: 'medium',
      },
    ],
    confidence: 'medium',
    last_verified: TODAY,
  };
}
