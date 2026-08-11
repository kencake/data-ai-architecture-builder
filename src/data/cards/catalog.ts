import { Card } from './schema';
import { expandSeed, CardSeed } from './seed';
import { warehousesIngestionSeeds } from './catalog-warehouses-ingestion';
import { transformOrchGovSeeds } from './catalog-transform-orch-gov';
import { tablesDbBiSeeds } from './catalog-tables-db-bi';
import { aiAppsPlatformsSeeds } from './catalog-ai-apps-platforms';
import { dais2026Seeds } from './catalog-dais2026';

/**
 * The broad competitor catalog (§7 V1 coverage), assembled from seed lists and
 * expanded into full Card records. Add a new batch file's export to this array.
 */
const catalogSeeds: CardSeed[] = [
  ...warehousesIngestionSeeds,
  ...transformOrchGovSeeds,
  ...tablesDbBiSeeds,
  ...aiAppsPlatformsSeeds,
  ...dais2026Seeds,
];

export const catalogCards: Card[] = catalogSeeds.map(expandSeed);
