import { CategoryId, CATEGORIES, AbstractionLevel } from '../data/taxonomy';
import { Card } from '../data/cards/schema';
import { AbstractionMode } from '../state/store';

/** CSS custom-property value for a category's accent colour. */
export const catColor = (cat: CategoryId): string => `var(--${CATEGORIES[cat].colorToken})`;
export const catBg = (cat: CategoryId): string => `var(--${CATEGORIES[cat].colorToken}-bg)`;

/** The name a node shows given the abstraction mode (§35). In Generic mode we
 *  show the concept/category label instead of the product name. */
export function displayName(card: Card, mode: AbstractionMode): string {
  if (mode === 'generic') return CATEGORIES[card.primary_category].label;
  return card.name;
}

export const levelLabel = (l: AbstractionLevel): string =>
  l.charAt(0) + l.slice(1).toLowerCase();
