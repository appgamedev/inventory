// GET /api/activity?limit=100&itemId=...   recent scan / edit history
import { read, guard, fail } from './_store.js';

export default async function handler(req, res) {
  if (!(await guard(req, res))) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const data = await read();
    let list = data.activity;
    if (req.query.itemId) list = list.filter((a) => a.itemId === req.query.itemId);
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit) || 100));
    res.status(200).json(list.slice(0, limit));
  } catch (e) {
    fail(res, e);
  }
}
