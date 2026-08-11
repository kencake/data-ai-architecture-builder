import { SourceRef, Confidence } from '../sources';
import {
  AbstractionLevel,
  CardFamily,
  CategoryId,
  CloudId,
  FreshnessBand,
  VendorId,
} from '../taxonomy';
import { EdgeType } from '../edges';

/**
 * Card knowledge model (§9). Every draggable component is one of these records.
 * A card may have MANY capabilities — the brief is explicit that we must not
 * force "one product = one function" (§9, §34). The engine reads these flags to
 * drive Explain mode, the overlays, edge validation, and the deterministic
 * explanation engine (§24) — so adding card #151 is pure data (§56).
 */

export type Ternary = 'yes' | 'no' | 'sometimes';

/** The seven data-verbs from the brief's classification goal (§1, §10). */
export interface Capabilities {
  stores: Ternary;
  processes: Ternary;
  moves: Ternary;
  queries: Ternary;
  governs: Ternary;
  serves: Ternary;
  transforms: Ternary;
  orchestrates: Ternary;
}

/** Where the bytes physically live — drives the Show Storage overlay (§18). */
export type Persistence =
  | 'durable' // object storage, warehouse-managed storage: bytes live here long-term
  | 'log' // an event log (Kafka): persistent but a different purpose
  | 'ephemeral' // compute memory/spill: transient
  | 'none'; // pure control/serving; persists nothing of its own

/** What kind of computation happens here — drives the Show Compute overlay (§19). */
export type ComputeKind =
  | 'none'
  | 'query' // executes SQL
  | 'batch' // batch data processing
  | 'stream' // continuous stream processing
  | 'training' // ML training
  | 'inference' // model/LLM inference
  | 'oltp'; // transactional engine

export interface Misconception {
  claim: string; // the false belief, e.g. "S3 is a database"
  why_false: string;
  source: SourceRef;
}

/**
 * A layer chip is a FORMAT or TABLE-FORMAT card attached onto a storage/table
 * node rather than wired with an arrow (§2 critique, §17, §31). e.g. an S3 node
 * can carry [parquet, delta] chips: "files in S3 are encoded as Parquet; Delta
 * manages tables over them". This is the mechanism that teaches the
 * storage / file-format / table-format distinction.
 */
export interface LayerChipRule {
  /** card ids that may be attached as chips onto this node */
  accepts: string[];
}

export interface Card {
  id: string; // "aws.s3"
  name: string; // "Amazon S3"
  vendor: VendorId;
  family: CardFamily;
  abstraction_level: AbstractionLevel;
  primary_category: CategoryId;
  secondary_categories: CategoryId[];
  /** the vendor-neutral concept this card implements (mastery + Generic mode) */
  generic_concept: string;

  emoji: string;
  /** node subtitle — short functional purpose, ≤6 words (§41) */
  short_purpose: string;
  analogy: string;
  technical_definition: string;
  mechanics: string; // "what it actually does"

  capabilities: Capabilities;
  persistence: Persistence;
  compute: ComputeKind;

  typical_inputs: string[];
  typical_outputs: string[];
  common_upstream: string[]; // card ids
  common_downstream: string[]; // card ids

  /** semantic relations this card can be the SOURCE endpoint of (edge validation) */
  can_emit: EdgeType[];
  /** semantic relations this card can be the TARGET endpoint of */
  can_receive: EdgeType[];

  common_use_cases: string[];
  cannot_do: string[]; // "what it does NOT do" (§10)
  /**
   * Limitations / pains — the compete talking points. For competitor products
   * these are the weaknesses to sell against (sourced from the internal Compete
   * View → competitive positioning, NOT neutral fact). For Databricks/OSS cards
   * these are honest watch-outs.
   */
  cons: string[];
  misconceptions: Misconception[];
  alternatives: string[]; // card ids (§10)

  cloud: CloudId[];
  open_source: boolean;
  managed_service: boolean;

  prerequisites: string[]; // concept ids
  related_concepts: string[]; // concept ids

  /** if present, this node accepts layer chips (formats/table-formats) */
  layer_chips?: LayerChipRule;
  /** true if this card is itself only meaningful as a chip (Parquet, Delta, Iceberg) */
  is_layer_chip?: boolean;

  /** default freshness a consumer sees when data arrives through this node */
  freshness?: FreshnessBand;

  sources: SourceRef[];
  confidence: Confidence;
  last_verified: string; // ISO date
}

/** Registry keyed by id with light integrity checks. */
export class CardRegistry {
  private byId = new Map<string, Card>();

  constructor(cards: Card[]) {
    for (const c of cards) this.byId.set(c.id, c);
    this.validate();
  }

  get(id: string): Card | undefined {
    return this.byId.get(id);
  }

  all(): Card[] {
    return [...this.byId.values()];
  }

  byCategory(cat: CategoryId): Card[] {
    return this.all().filter(
      (c) => c.primary_category === cat || c.secondary_categories.includes(cat),
    );
  }

  byVendor(v: VendorId): Card[] {
    return this.all().filter((c) => c.vendor === v);
  }

  private validate() {
    for (const c of this.byId.values()) {
      const refs = [...c.common_upstream, ...c.common_downstream, ...c.alternatives];
      for (const r of refs) {
        if (!this.byId.has(r)) {
          // eslint-disable-next-line no-console
          console.warn(`[cards] "${c.id}" references missing card "${r}"`);
        }
      }
    }
  }
}
