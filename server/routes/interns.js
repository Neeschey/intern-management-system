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

// Each intern also gets openTasks / overdueTasks, used for the workload view and the reassign hint.
router.get('/', async (_req, res) => {
  const dayAgo = new Date(Date.now() - 24 * 3600000); // same overdue rule as the dashboard
  const [interns, counts] = await Promise.all([
    User.find({ role: 'intern' }).sort({ createdAt: -1 }),
    Task.aggregate([
      { $match: { status: { $ne: 'Completed' } } },
      { $group: { _id: '$assignedTo', open: { $sum: 1 }, overdue: { $sum: { $cond: [{ $lt: ['$deadline', dayAgo] }, 1, 0] } } } },
    ]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  res.json(interns.map((i) => ({ ...i.toJSON(), openTasks: byId.get(String(i._id))?.open ?? 0, overdueTasks: byId.get(String(i._id))?.overdue ?? 0 })));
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
