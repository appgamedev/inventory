// Sign-in and account management.
// GET  /api/auth                          -> { needsSetup, user }
// POST /api/auth {action:'setup', name, email, password}   first account (becomes admin; only when none exist)
// POST /api/auth {action:'login', email, password}         -> { token, user }
// POST /api/auth {action:'password', password, newPassword} change own password (signed in)
// POST /api/auth {action:'list'}                           admin: list users
// POST /api/auth {action:'add', name, email, password, role} admin: add user
// POST /api/auth {action:'remove', email}                  admin: remove user
import { read, update, cors, fail, USERS_PATH, hashPassword, checkPassword, makeToken, userFromRequest } from './_store.js';

const normEmail = (e) => String(e || '').trim().toLowerCase();
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || /^[a-z0-9._-]{3,}$/.test(e); // email or plain username
const pub = (u) => ({ email: u.email, name: u.name, role: u.role, createdAt: u.createdAt });

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const me = await userFromRequest(req);
    if (req.method === 'GET') {
      const users = (await read(USERS_PATH)).users || [];
      return res.status(200).json({ needsSetup: users.length === 0, user: me });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const b = req.body || {};
    const action = String(b.action || '');

    if (action === 'setup' || action === 'add') {
      const email = normEmail(b.email);
      const name = String(b.name || '').trim().slice(0, 80) || email;
      if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email or username' });
      if (String(b.password || '').length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
      if (action === 'add' && me?.role !== 'admin') return res.status(403).json({ error: 'Only an admin can add users' });
      const result = await update((d) => {
        d.users ||= [];
        if (action === 'setup' && d.users.length) return { error: 'Setup is already done — please sign in', code: 409 };
        if (d.users.some((u) => u.email === email)) return { error: 'That user already exists', code: 409 };
        const u = { email, name, role: action === 'setup' ? 'admin' : (b.role === 'admin' ? 'admin' : 'user'),
          password: hashPassword(b.password), tokenVersion: 0, createdAt: new Date().toISOString() };
        d.users.push(u);
        return { user: u };
      }, USERS_PATH);
      if (result.error) return res.status(result.code).json({ error: result.error });
      return res.status(200).json(action === 'setup' ? { token: makeToken(result.user), user: pub(result.user) } : { user: pub(result.user) });
    }

    if (action === 'login') {
      const email = normEmail(b.email);
      const users = (await read(USERS_PATH)).users || [];
      const u = users.find((x) => x.email === email);
      if (!u || !checkPassword(b.password, u.password)) {
        await new Promise((r) => setTimeout(r, 600)); // slow down guessing
        return res.status(401).json({ error: 'Wrong email/username or password' });
      }
      return res.status(200).json({ token: makeToken(u), user: pub(u) });
    }

    if (!me) return res.status(401).json({ error: 'Please sign in' });

    if (action === 'password') {
      if (String(b.newPassword || '').length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
      const result = await update((d) => {
        const u = (d.users || []).find((x) => x.email === me.email);
        if (!u || !checkPassword(b.password, u.password)) return { error: 'Current password is wrong' };
        u.password = hashPassword(b.newPassword);
        u.tokenVersion = (u.tokenVersion || 0) + 1; // signs out other devices
        return { user: u };
      }, USERS_PATH);
      if (result.error) return res.status(400).json({ error: result.error });
      return res.status(200).json({ token: makeToken(result.user), user: pub(result.user) });
    }

    if (me.role !== 'admin') return res.status(403).json({ error: 'Admins only' });

    if (action === 'list') {
      const users = (await read(USERS_PATH)).users || [];
      return res.status(200).json(users.map(pub));
    }
    if (action === 'remove') {
      const email = normEmail(b.email);
      if (email === me.email) return res.status(400).json({ error: "You can't remove yourself" });
      const removed = await update((d) => {
        const before = (d.users || []).length;
        d.users = (d.users || []).filter((u) => u.email !== email);
        return before !== d.users.length;
      }, USERS_PATH);
      return removed ? res.status(200).json({ removed: email }) : res.status(404).json({ error: 'User not found' });
    }
    res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    fail(res, e);
  }
}
