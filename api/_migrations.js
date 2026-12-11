// Ordered, run-once data changes. Never edit or remove an entry that has
// already been deployed: add a new one at the end instead.
import { SEED_VERSION, SEED_ITEMS } from './_seed_labels_2026-12-11.js';
import SHELF_A from './_data_shelf_2026-12-11a.js';
import POWER_ADAPTERS from './_data_power_adapters_2026-12-11.js';
import PROPELLERS from './_data_propellers_2026-12-11.js';
import BATCH2 from './_data_labels_batch2_2026-12-11.js';
import BATCH3 from './_data_labels_batch3_2026-12-11.js';
import GAHANNA from './_data_gahanna_2026-12-11.js';
import CASES from './_data_cases_2026-12-11.js';
import PARACHUTES from './_data_parachutes_2026-12-11.js';

export const MIGRATIONS = [
  { id: SEED_VERSION, mode: 'replace', label: 'Loaded items from box labels', items: SEED_ITEMS },
  { id: 'reset-2026-12-11', mode: 'replace', label: 'Inventory cleared to start over', items: [] },
  { id: 'shelf-2026-12-11a', mode: 'add', label: 'Spotlight, Speaker, Propellers, Power Adapters, Dual Chargers from shelf photos', items: SHELF_A },
  // Start over: shelf photos are used only for the category list; items come from serial-label photos.
  { id: 'reset-2026-12-11b', mode: 'replace', label: 'Inventory cleared - adding items from serial label photos', items: [] },
  { id: 'labels-power-adapters-2026-12-11', mode: 'add', label: 'Power Adapters from serial label photos', items: POWER_ADAPTERS },
  { id: 'labels-propellers-2026-12-11', mode: 'add', label: 'Propellers from serial label photos', items: PROPELLERS },
  { id: 'labels-batch2-2026-12-11', mode: 'add', label: 'Dual Chargers, Power Adapters, Speakers, Spotlights from serial label photos', items: BATCH2 },
  { id: 'labels-batch3-2026-12-11', mode: 'add', label: '5 Power Adapters, 1 Dual Charger from serial label photos', items: BATCH3 },
  { id: 'gahanna-csv-2026-12-11', mode: 'add', label: 'Gahanna office inventory (CSV)', items: GAHANNA },
  { id: 'location-gahanna-2026-12-11', mode: 'transform', label: 'Storage shelf renamed to Gahanna Office Storage Closet',
    apply: (items) => { let n = 0; const now = new Date().toISOString();
      for (const i of items) if ((i.location || '').trim().toLowerCase() === 'storage shelf' || !i.location) { i.location = 'Gahanna Office Storage Closet'; i.updatedAt = now; n++; }
      return n; } },
  { id: 'cases-2026-12-11', mode: 'add', label: 'RedEdge-MX and Sony ILX from case labels', items: CASES },
  { id: 'parachutes-2026-12-11', mode: 'add', label: 'X10 Parachutes from serial labels', items: PARACHUTES },
  { id: 'parachute-note-2026-12-11', mode: 'transform', label: 'Parachute S2138480B65B8034 serial confirmed by user',
    apply: (items) => { const it = items.find((x) => x.serialNumber === 'S2138480B65B8034'); if (!it) return 0; it.notes = 'Manufacturer code 86PV4. Serial confirmed.'; it.updatedAt = new Date().toISOString(); return 1; } },
];
