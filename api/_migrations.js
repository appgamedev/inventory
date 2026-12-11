// Ordered, run-once data changes. Never edit or remove an entry that has
// already been deployed: add a new one at the end instead.
import { SEED_VERSION, SEED_ITEMS } from './_seed_labels_2026-12-11.js';
import SHELF_A from './_data_shelf_2026-12-11a.js';

export const MIGRATIONS = [
  { id: SEED_VERSION, mode: 'replace', label: 'Loaded items from box labels', items: SEED_ITEMS },
  { id: 'reset-2026-12-11', mode: 'replace', label: 'Inventory cleared to start over', items: [] },
  { id: 'shelf-2026-12-11a', mode: 'add', label: 'Spotlight, Speaker, Propellers, Power Adapters, Dual Chargers from shelf photos', items: SHELF_A },
];
