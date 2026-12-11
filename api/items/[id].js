// GET    /api/items/{id}   one item (id, code or serial number)
// PATCH  /api/items/{id}   update some fields
// PUT    /api/items/{id}   same as PATCH (Power Apps friendly)
// DELETE /api/items/{id}   remove item
import { read, update, clean, guard, fail, log, findByCode, actor } from '../_store.js';

export default async function handler(req, res) {
  if (!(await guard(req, res))) return;
  const id = String(req.query.id || '');
  try {
    if (req.method === 'GET') {
      const item = findByCode(await read(), id);
      return item ? res.status(200).json(item) : res.status(404).json({ error: 'Not found' });
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const body = req.body || {};
      const fields = clean(body, { partial: true });
      const result = await update((data) => {
        const item = findByCode(data, id);
        if (!item) return { notFound: true };
        if (fields.code && fields.code !== item.code) {
          const other = findByCode(data, fields.code);
          if (other && other.id !== item.id) return { conflict: true };
        }
        if (fields.name === '') delete fields.name;
        if (fields.code === '') delete fields.code;
        const before = item.quantity;
        Object.assign(item, fields, { updatedAt: new Date().toISOString() });
        log(data, {
          itemId: item.id, itemName: item.name, code: item.code, action: 'edit',
          delta: item.quantity - before, quantityAfter: item.quantity, by: actor(req, body),
        });
        return item;
      });
      if (result.notFound) return res.status(404).json({ error: 'Not found' });
      if (result.conflict) return res.status(409).json({ error: 'Another item already uses that code' });
      return res.status(200).json(result);
    }

    if (req.method === 'DELETE') {
      const result = await update((data) => {
        const item = findByCode(data, id);
        if (!item) return { notFound: true };
        data.items = data.items.filter((i) => i.id !== item.id);
        log(data, { itemId: item.id, itemName: item.name, code: item.code, action: 'delete', delta: -item.quantity, quantityAfter: 0, by: actor(req, req.body) });
        return { deleted: true, id: item.id };
      });
      if (result.notFound) return res.status(404).json({ error: 'Not found' });
      return res.status(200).json(result);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    fail(res, e);
  }
}
