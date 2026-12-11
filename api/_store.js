// Shared data layer: the whole inventory lives in one private JSON blob.
// Writes use ETag-based optimistic concurrency (ifMatch) with retries, so two
// people scanning at the same time don't overwrite each other.
import { get, head, put, BlobPreconditionFailedError, BlobNotFoundError } from '@vercel/blob';
import crypto from 'node:crypto';

const PATH = 'inventory/data.json';
const MAX_ACTIVITY = 1000;

export const CATEGORIES = ['Skydio Drone', 'Battery', 'Dual Charger', 'Power Adapter', 'Propeller', 'Gimbal', 'NightSense', 'Spotlight', 'Speaker', 'Starlink Router Kit', 'Controller', 'Other'];
export const STATUSES = ['Available', 'In Use', 'Charging', 'Maintenance', 'Damaged', 'Retired'];

async function load() {
  // The ETag used for conditional writes must come from the Blob API (head),
  // not from the HTTP download headers, which use a different format.
  // head() runs first: if the blob changes in between, the write's ifMatch
  // fails and update() simply retries.
  let meta, res;
  try {
    meta = await head(PATH);
    res = await get(PATH, { access: 'private', useCache: false });
  } catch (e) {
    if (e instanceof BlobNotFoundError) return { data: { items: [], activity: [] }, etag: null };
    throw e;
  }
  if (!meta || !res || res.statusCode !== 200) return { data: { items: [], activity: [] }, etag: null };
  const text = await new Response(res.stream).text();
  const data = JSON.parse(text || '{}');
  data.items ||= [];
  data.activity ||= [];
  return { data, etag: meta.etag };
}

export async function read() {
  return (await load()).data;
}

// Data migrations shipped with the code (see _migrations.js). Each runs once,
// in order, and is recorded in data.migrations. A backup of the stored data is
// saved before any migration runs.
//   mode 'replace' -> inventory becomes exactly `items` (activity log reset)
//   mode 'add'     -> `items` are added; rows whose code already exists are skipped
import { MIGRATIONS } from './_migrations.js';
let migrationsChecked = false;
export async function ensureSeed() {
  if (migrationsChecked) return;
  const { data } = await load();
  const done = new Set(data.migrations || []);
  if (data.seedVersion) done.add(data.seedVersion);
  const pending = MIGRATIONS.filter((m) => !done.has(m.id));
  if (!pending.length) { migrationsChecked = true; return; }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  await put(`inventory/backups/before-${pending[0].id}-${stamp}.json`, JSON.stringify(data), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false,
  });
  await update((d) => {
    d.migrations ||= [];
    if (d.seedVersion && !d.migrations.includes(d.seedVersion)) d.migrations.push(d.seedVersion);
    for (const m of MIGRATIONS) {
      if (d.migrations.includes(m.id)) continue;
      const now = new Date().toISOString();
      const make = (it) => ({ id: newId(), minQuantity: 0, status: 'Available', chargeCycles: 0, assignedTo: '', notes: '', location: '', serialNumber: '', partNumber: '', ...it, code: it.code || newCode(), createdAt: now, updatedAt: now });
      if (m.mode === 'replace') {
        d.items = m.items.map(make);
        d.activity = [];
        log(d, { action: m.items.length ? 'create' : 'delete', itemName: m.label, delta: 0, quantityAfter: d.items.length, by: 'Setup', note: m.id });
      } else {
        let added = 0;
        for (const it of m.items) {
          if (it.code && findByCode(d, it.code)) continue;
          d.items.push(make(it)); added++;
        }
        log(d, { action: 'create', itemName: `${m.label} (${added} added)`, delta: added, quantityAfter: d.items.length, by: 'Setup', note: m.id });
      }
      d.migrations.push(m.id);
    }
  });
  migrationsChecked = true;
}

// mutate(data) may change data in place and return a result value.
export async function update(mutate) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, etag } = await load();
    const result = await mutate(data);
    if (data.activity.length > MAX_ACTIVITY) data.activity = data.activity.slice(0, MAX_ACTIVITY);
    try {
      await put(PATH, JSON.stringify(data), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag } : {}),
      });
      return result;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) {
        await new Promise((r) => setTimeout(r, 50 + Math.random() * 150 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  throw new Error('Too many concurrent updates, please retry');
}

export function newId() {
  return crypto.randomUUID();
}

export function newCode() {
  return 'DRN-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

export function log(data, entry) {
  data.activity.unshift({ id: newId(), at: new Date().toISOString(), ...entry });
}

const num = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const str = (v, max = 500) => (v == null ? '' : String(v).trim().slice(0, max));

// Accepts a partial payload and returns sanitized fields only for keys present.
export function clean(body, { partial = false } = {}) {
  const out = {};
  const has = (k) => body && Object.prototype.hasOwnProperty.call(body, k);
  if (!partial || has('name')) out.name = str(body.name, 120);
  if (!partial || has('code')) out.code = str(body.code, 120);
  if (!partial || has('category')) out.category = CATEGORIES.includes(body.category) ? body.category : 'Other';
  if (!partial || has('quantity')) out.quantity = Math.max(0, Math.round(num(body.quantity, 0)));
  if (!partial || has('minQuantity')) out.minQuantity = Math.max(0, Math.round(num(body.minQuantity, 0)));
  if (!partial || has('location')) out.location = str(body.location, 120);
  if (!partial || has('status')) out.status = STATUSES.includes(body.status) ? body.status : 'Available';
  if (!partial || has('serialNumber')) out.serialNumber = str(body.serialNumber, 120);
  if (!partial || has('partNumber')) out.partNumber = str(body.partNumber, 120);
  if (!partial || has('chargeCycles')) out.chargeCycles = Math.max(0, Math.round(num(body.chargeCycles, 0)));
  if (!partial || has('assignedTo')) out.assignedTo = str(body.assignedTo, 120);
  if (!partial || has('notes')) out.notes = str(body.notes, 2000);
  return out;
}

// Box labels prefix barcodes with data identifiers: "1P" (part number) and
// "S" (serial). Match a scan with or without those prefixes.
function variants(v) {
  const c = str(v).toLowerCase();
  if (!c) return [];
  const out = new Set([c]);
  if (c.startsWith('1p') && c.length > 2) out.add(c.slice(2));
  if (c.startsWith('s') && c.length > 1) out.add(c.slice(1));
  return [...out];
}

export function findByCode(data, code) {
  const raw = str(code);
  if (!raw) return null;
  const byId = data.items.find((i) => i.id === raw);
  if (byId) return byId;
  const want = new Set(variants(raw));
  const hit = (v) => variants(v).some((x) => want.has(x));
  return (
    data.items.find((i) => hit(i.code)) ||
    data.items.find((i) => hit(i.serialNumber)) ||
    null
  );
}

// --- HTTP helpers -----------------------------------------------------------

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
  res.setHeader('Cache-Control', 'no-store');
}

// If API_KEY is set in the environment, every request must send it in the
// x-api-key header (or ?key=). Returns true when the request may proceed.
export function guard(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return false;
  }
  const expected = process.env.API_KEY;
  if (!expected) return true;
  // Viewing is open; only changes (POST/PUT/PATCH/DELETE) need the key.
  if (req.method === 'GET' || req.method === 'HEAD') return true;
  const given = req.headers['x-api-key'] || req.query?.key || '';
  const a = Buffer.from(String(given));
  const b = Buffer.from(expected);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  res.status(401).json({ error: 'Missing or invalid API key (send it in the x-api-key header)' });
  return false;
}

export function fail(res, e) {
  console.error(e);
  res.status(500).json({ error: e.message || 'Server error' });
}

export function actor(req, body) {
  return str(body?.by || req.headers['x-user'] || '', 80) || null;
}
