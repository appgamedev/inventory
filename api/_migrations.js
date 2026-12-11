// Ordered, run-once data changes. Never edit or remove an entry that has
// already been deployed: add a new one at the end instead.
import { SEED_VERSION, SEED_ITEMS } from './_seed_labels_2026-12-11.js';

export const MIGRATIONS = [
  { id: SEED_VERSION, mode: 'replace', label: 'Loaded items from box labels', items: SEED_ITEMS },
  { id: 'reset-2026-12-11', mode: 'replace', label: 'Inventory cleared to start over', items: [] },
];
