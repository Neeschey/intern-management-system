import 'dotenv/config';
// The whole API as an Express app. Run locally by index.js; on Vercel, api/index.js serves it as a function.
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import internRoutes from './routes/interns.js';
import taskRoutes from './routes/tasks.js';
import dashboardRoutes from './routes/dashboard.js';

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET in server/.env (see .env.example)');
  process.exit(1);
}

const app = express();
// Behind a host's proxy req.ip is the proxy (the login limiter would lock everyone out); trust it only when hosted or clients could spoof X-Forwarded-For.
if (process.env.NODE_ENV === 'production' || process.env.VERCEL) app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

// Connect once and reuse it: on Vercel each warm function instance keeps the connection between requests.
let db;
export const connectDb = () => (db ??= mongoose.connect(process.env.MONGO_URI).catch((e) => { db = undefined; throw e; }));
app.use(async (_req, _res, next) => { await connectDb(); next(); });

app.get('/', (_req, res) => res.json({ name: 'FOMO API', health: '/api/health' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/interns', internRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);

// One place that turns errors into clean JSON (Express 5 sends async errors here automatically).
app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.name === 'CastError') return res.status(400).json({ message: `Invalid ${err.path}` });
  if (err.code === 11000) return res.status(400).json({ message: 'That email is already in use' });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

export default app;
