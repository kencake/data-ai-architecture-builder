import { Card, CardRegistry } from './schema';
import { lakehouseCards } from './lakehouse-cards';
import { extraCards } from './extra-cards';
import { catalogCards } from './catalog';

/** Every card in the game. Add a new file's export here to register it (§56). */
export const allCards: Card[] = [...lakehouseCards, ...extraCards, ...catalogCards];

export const cards = new CardRegistry(allCards);

export { CardRegistry } from './schema';
export type { Card } from './schema';
