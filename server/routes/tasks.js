import { Router } from 'express';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(auth);

const admin = requireRole('admin');
const intern = requireRole('intern');
const FIELDS = ['title', 'description', 'assignedTo', 'deadline', 'priority'];
// status is admin-editable on PUT only: new tasks always start Pending.
function pick(body, fields = FIELDS) {
  const out = {};
  for (const f of fields) if (body[f] !== undefined) out[f] = body[f];
  return out;
}

// Only allow real http(s) links, so a "javascript:" link can't run code when clicked.
const isUrl = (s) => { try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; } };

async function validIntern(id) {
  if (typeof id !== 'string') return false; // string only: blocks {"$ne": null}
  return Boolean(await User.exists({ _id: id, role: 'intern' }));
}

// ---------- Intern routes (listed before /:id routes) ----------

router.get('/mine', intern, async (req, res) => {
  res.json(await Task.find({ assignedTo: req.user._id }).sort({ deadline: 1 }));
});

router.patch('/:id/start', intern, async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, assignedTo: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found' });
  if (task.status !== 'Pending') return res.status(400).json({ message: 'Only pending tasks can be started' });
  task.status = 'In Progress';
  res.json(await task.save());
});

router.post('/:id/submit', intern, async (req, res) => {
  const description = String(req.body.description ?? '').trim();
  const githubUrl = String(req.body.githubUrl ?? '').trim();
  const docUrl = String(req.body.docUrl ?? '').trim();
  if (!description && !githubUrl && !docUrl) {
    return res.status(400).json({ message: 'Add a description, GitHub URL or document link' });
  }
  if ((githubUrl && !isUrl(githubUrl)) || (docUrl && !isUrl(docUrl))) {
    return res.status(400).json({ message: 'Links must start with http:// or https://' });
  }
  const task = await Task.findOne({ _id: req.params.id, assignedTo: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found' });
  if (task.status === 'Completed') return res.status(400).json({ message: 'Task is already completed' });

  task.submission = { description, githubUrl, docUrl, submittedAt: new Date() };
  task.status = 'In Progress';
  task.reviewStatus = 'submitted';
  res.json(await task.save());
});

// ---------- Admin routes ----------

router.get('/', admin, async (req, res) => {
  const filter = {};
  for (const key of ['status', 'assignedTo']) if (req.query[key]) filter[key] = String(req.query[key]);
  const tasks = await Task.find(filter).populate('assignedTo', 'name email').sort({ deadline: 1 });
  // effectivePriority is computed (not stored), so Mongo can't filter on it: filter here.
  const wanted = String(req.query.priority ?? '');
  res.json(wanted ? tasks.filter((t) => t.effectivePriority === wanted) : tasks);
});

router.post('/', admin, async (req, res) => {
  if (!(await validIntern(req.body.assignedTo))) {
    return res.status(400).json({ message: 'assignedTo must be an existing intern' });
  }
  const task = await Task.create(pick(req.body));
  res.status(201).json(await task.populate('assignedTo', 'name email'));
});

router.put('/:id', admin, async (req, res) => {
  if (req.body.assignedTo !== undefined && !(await validIntern(req.body.assignedTo))) {
    return res.status(400).json({ message: 'assignedTo must be an existing intern' });
  }
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found' });
  Object.assign(task, pick(req.body, [...FIELDS, 'status']));
  // Keep reviewStatus in step with a manual status change, so there is no stale Review button.
  if (req.body.status !== undefined) {
    const done = task.status === 'Completed';
    if (done && ['submitted', 'rejected'].includes(task.reviewStatus)) {
      task.reviewStatus = 'approved';
      task.feedback = '';
    } else if (!done && task.reviewStatus === 'approved') {
      task.reviewStatus = 'none';
      task.feedback = '';
    }
  }
  await task.save();
  res.json(await task.populate('assignedTo', 'name email'));
});

router.delete('/:id', admin, async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.json({ message: 'Task deleted' });
});

router.patch('/:id/review', admin, async (req, res) => {
  const { decision, feedback = '' } = req.body;
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ message: "decision must be 'approved' or 'rejected'" });
  }
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found' });
  if (task.reviewStatus !== 'submitted') return res.status(400).json({ message: 'Nothing to review yet' });

  task.reviewStatus = decision;
  task.feedback = feedback;
  task.status = decision === 'approved' ? 'Completed' : 'In Progress';
  await task.save();
  res.json(await task.populate('assignedTo', 'name email'));
});

export default router;
