import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { admins } from '../../db/schema.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAdminToken,
} from './auth.middleware.js';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }

  const { name, email, password } = parsed.data;

  const existing = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.email, email))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [created] = await db
    .insert(admins)
    .values({ name, email, passwordHash })
    .returning({ id: admins.id, email: admins.email, name: admins.name });

  const token = signAdminToken(created);
  setAuthCookie(res, token);

  res.status(201).json({ admin: created });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }

  const { email, password } = parsed.data;

  const [admin] = await db
    .select({
      id: admins.id,
      email: admins.email,
      name: admins.name,
      passwordHash: admins.passwordHash,
    })
    .from(admins)
    .where(eq(admins.email, email))
    .limit(1);

  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const authAdmin = { id: admin.id, email: admin.email, name: admin.name };
  const token = signAdminToken(authAdmin);
  setAuthCookie(res, token);

  res.json({ admin: authAdmin });
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ admin: req.admin });
});
