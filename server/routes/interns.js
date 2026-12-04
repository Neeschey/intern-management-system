import { Router } from 'express';
import User from '../models/User.js';
import Task from '../models/Task.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(auth, requireRole('admin'));

// Only these fields can be set from a form; stops anyone sending role: 'admin'. Blank password = keep the old one.
const FIELDS = ['name', 'email', 'password', 'phone', 'department', 'joiningDate', 'status'];
function pick(body) {
  const out = {};
  for (const f of FIELDS) if (body[f] !== undefined) out[f] = body[f];
  if (out.password === '') delete out.password;
  return out;
}

router.get('/', async (_req, res) => {
  res.json(await User.find({ role: 'intern' }).sort({ createdAt: -1 }));
});

router.post('/', async (req, res) => {
  const intern = await User.create({ ...pick(req.body), role: 'intern' });
  res.status(201).json(intern);
});

router.get('/:id', async (req, res) => {
  const intern = await User.findOne({ _id: req.params.id, role: 'intern' });
  if (!intern) return res.status(404).json({ message: 'Intern not found' });
  const tasks = await Task.find({ assignedTo: intern._id }).sort({ deadline: 1 });
  res.json({ intern, tasks });
});

router.put('/:id', async (req, res) => {
  const intern = await User.findOne({ _id: req.params.id, role: 'intern' });
  if (!intern) return res.status(404).json({ message: 'Intern not found' });
  Object.assign(intern, pick(req.body)); // .save() below runs validation and password hashing
  res.json(await intern.save());
});

router.delete('/:id', async (req, res) => {
  const intern = await User.findOneAndDelete({ _id: req.params.id, role: 'intern' });
  if (!intern) return res.status(404).json({ message: 'Intern not found' });
  await Task.deleteMany({ assignedTo: intern._id });
  res.json({ message: 'Intern and their tasks deleted' });
});

export default router;
