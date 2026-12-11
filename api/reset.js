// POST /api/reset  { confirm: "CLEAR" }
// Empties the inventory and activity log. A backup copy of the current data is
// saved first to inventory/backups/<timestamp>.json in the Blob store.
import { put } from '@vercel/blob';
import { read, update, guard, fail } from './_store.js';

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if ((req.body || {}).confirm !== 'CLEAR') return res.status(400).json({ error: 'Send {"confirm":"CLEAR"} to empty the inventory' });
  try {
    const current = await read();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backup = `inventory/backups/${stamp}.json`;
    await put(backup, JSON.stringify(current), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false,
    });
    await update((data) => {
      data.items = [];
      data.activity = [];
      return null;
    });
    res.status(200).json({ cleared: true, removedItems: current.items.length, backup });
  } catch (e) {
    fail(res, e);
  }
}
