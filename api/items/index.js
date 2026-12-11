// GET  /api/items            list items (?q=search&category=Battery&lowStock=true)
// POST /api/items            create an item
import { read, update, clean, guard, fail, newId, newCode, log, findByCode, actor, ensureSeed } from '../_store.js';

export default async function handler(req, res) {
  if (!(await guard(req, res))) return;
  try {
    if (req.method === 'GET') {
      await ensureSeed();
      const data = await read();
      let items = data.items;
      const { q, category, status, lowStock } = req.query || {};
      if (category) items = items.filter((i) => i.category === category);
      if (status) items = items.filter((i) => i.status === status);
      if (String(lowStock) === 'true') items = items.filter((i) => i.quantity <= i.minQuantity);
      if (q) {
        const s = String(q).toLowerCase();
        items = items.filter((i) =>
          [i.name, i.code, i.serialNumber, i.deviceSerial, i.partNumber, i.location, i.notes, i.assignedTo, i.category]
            .some((f) => (f || '').toLowerCase().includes(s))
        );
      }
      return res.status(200).json(items);
    }

    if (req.method === 'POST' && Array.isArray(req.body)) {
      // Bulk create (CSV import). Rows whose code already exists are skipped.
      const rows = req.body.slice(0, 1000).map((b) => ({ fields: clean(b), by: actor(req, b) })).filter((r) => r.fields.name);
      const result = await update((data) => {
        const created = [], skipped = [];
        const now = new Date().toISOString();
        for (const { fields, by } of rows) {
          const f = { ...fields };
          if (!f.code) { do f.code = newCode(); while (findByCode(data, f.code)); }
          else if (findByCode(data, f.code)) { skipped.push(f.code); continue; }
          if (f.serialNumber && findByCode(data, f.serialNumber)) { skipped.push(f.serialNumber); continue; }
          const it = { id: newId(), ...f, createdAt: now, updatedAt: now };
          data.items.push(it);
          log(data, { itemId: it.id, itemName: it.name, code: it.code, action: 'create', delta: it.quantity, quantityAfter: it.quantity, by, note: 'CSV import' });
          created.push(it);
        }
        return { created, skipped };
      });
      return res.status(201).json(result);
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const fields = clean(body);
      if (!fields.name) return res.status(400).json({ error: 'name is required' });
      const item = await update((data) => {
        const f = { ...fields };
        if (!f.code) {
          do f.code = newCode();
          while (findByCode(data, f.code));
        } else if (findByCode(data, f.code)) {
          return { conflict: true };
        }
        const now = new Date().toISOString();
        const it = { id: newId(), ...f, createdAt: now, updatedAt: now };
        data.items.push(it);
        log(data, { itemId: it.id, itemName: it.name, code: it.code, action: 'create', delta: it.quantity, quantityAfter: it.quantity, by: actor(req, body) });
        return it;
      });
      if (item.conflict) return res.status(409).json({ error: 'An item with that code already exists' });
      return res.status(201).json(item);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    fail(res, e);
  }
}
