import 'dotenv/config';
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
// Behind Render's proxy req.ip is the proxy (the login limiter would lock everyone out); trust it only in production or clients could spoof X-Forwarded-For.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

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

await mongoose.connect(process.env.MONGO_URI);
const port = process.env.PORT || 5050;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
