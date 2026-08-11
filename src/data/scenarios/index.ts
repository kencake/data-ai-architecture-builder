import { Scenario } from './schema';
import { SampleDataObject } from '../dataflow/schema';
import { lakehouseScenario, order8172 } from './lakehouse';
import { catalogSandbox } from './catalog-sandbox';

export const allScenarios: Scenario[] = [lakehouseScenario, catalogSandbox];

/** Sample data objects keyed by scenario id → object id (§16). */
export const sampleObjects: Record<string, Record<string, SampleDataObject>> = {
  lakehouse: { 'order-8172': order8172 },
};

export const scenarioById = (id: string): Scenario | undefined =>
  allScenarios.find((s) => s.id === id);

export type { Scenario } from './schema';
