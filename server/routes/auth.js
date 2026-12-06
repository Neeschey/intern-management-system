import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';

const router = Router();

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
// shortcut: in-memory, resets on restart and is per-instance, move to Redis if scaled
const failures = new Map(); // key -> { count, start } // shortcut: kept in memory, so on Vercel each warm instance counts on its own; move to the database if attacks matter.

// Drop expired entries once a minute so the Map can't grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of failures) if (now - v.start > WINDOW_MS) failures.delete(k);
}, 60_000).unref();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const lowerEmail = String(email).toLowerCase();
  const key = `${req.ip}:${lowerEmail}`;
  const now = Date.now();
  let entry = failures.get(key);
  if (!entry || now - entry.start > WINDOW_MS) entry = { count: 0, start: now };
  if (entry.count >= MAX_FAILS) {
    return res.status(429).json({ message: 'Too many failed attempts, try again in a few minutes' });
  }
  // Count the attempt BEFORE any await, so parallel guesses can't all slip past the check.
  entry.count++;
  failures.set(key, entry);

  const user = await User.findOne({ email: lowerEmail });
  // Same message for wrong email and wrong password, so attackers can't tell which emails exist.
  if (!user || !(await user.checkPassword(String(password)))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  failures.delete(key);
  if (user.status === 'inactive') return res.status(403).json({ message: 'Account is inactive' });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user });
});

router.get('/me', auth, (req, res) => res.json(req.user));

router.patch('/password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ message: 'Current password and a new password of at least 6 characters are required' });
  }
  if (!(await req.user.checkPassword(String(currentPassword)))) {
    return res.status(400).json({ message: 'Current password is wrong' }); // not 401: the frontend logs out on any 401
  }
  req.user.password = String(newPassword); // pre-save hook hashes it
  await req.user.save();
  res.json({ message: 'Password updated' });
});

export default router;
