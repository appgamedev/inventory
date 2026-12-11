// POST /api/scan  { code, action, quantity, status, by, note }
//   action: "lookup" (default) | "in" (add stock) | "out" (remove stock)
//           | "set" (set quantity) | "status" (change status only)
// Returns { found, item }. 404 with found:false when the code is unknown.
import { read, update, guard, fail, log, findByCode, actor, STATUSES } from './_store.js';

export default async function handler(req, res) {
  if (!(await guard(req, res))) return;
  if (req.method !== 'POST' && req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const body = req.method === 'GET' ? req.query : req.body || {};
    const code = String(body.code || '').trim();
    const action = String(body.action || 'lookup').toLowerCase();
    if (!code) return res.status(400).json({ error: 'code is required' });

    if (action === 'lookup' || req.method === 'GET') {
      const item = findByCode(await read(), code);
      return item ? res.status(200).json({ found: true, item }) : res.status(404).json({ found: false, code });
    }

    if (!['in', 'out', 'set', 'status'].includes(action)) {
      return res.status(400).json({ error: 'action must be lookup, in, out, set or status' });
    }
    const qty = Math.max(0, Math.round(Number(body.quantity ?? 1) || 0));
    const status = STATUSES.includes(body.status) ? body.status : null;

    const result = await update((data) => {
      const item = findByCode(data, code);
      if (!item) return null;
      const before = item.quantity;
      if (action === 'in') item.quantity = before + qty;
      if (action === 'out') item.quantity = Math.max(0, before - qty);
      if (action === 'set') item.quantity = qty;
      if (status) item.status = status;
      if (action === 'out' && body.by && !status) item.assignedTo = String(body.by).slice(0, 120);
      item.updatedAt = new Date().toISOString();
      log(data, {
        itemId: item.id, itemName: item.name, code: item.code, action,
        delta: item.quantity - before, quantityAfter: item.quantity,
        status: item.status, by: actor(req, body), note: String(body.note || '').slice(0, 300) || null,
      });
      return item;
    });
    if (!result) return res.status(404).json({ found: false, code });
    res.status(200).json({ found: true, item: result });
  } catch (e) {
    fail(res, e);
  }
}
