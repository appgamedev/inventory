// GET /api/health  storage check (no key needed, returns counts only)
import { read, cors } from './_store.js';

export default async function handler(req, res) {
  cors(res);
  try {
    const data = await read();
    res.status(200).json({ ok: true, items: data.items.length, keyRequired: Boolean(process.env.API_KEY) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
}
