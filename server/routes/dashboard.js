import { Router } from 'express';
import User from '../models/User.js';
import Task from '../models/Task.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/stats', auth, requireRole('admin'), async (_req, res) => {
  // Same rule as isOverdue in the client: not completed and the whole due day has passed.
  const dayAgo = new Date(Date.now() - 24 * 3600000);
  const [totalInterns, activeInterns, totalTasks, completedTasks, pendingTasks, inProgressTasks, awaitingReview, overdueTasks] =
    await Promise.all([
      User.countDocuments({ role: 'intern' }),
      User.countDocuments({ role: 'intern', status: 'active' }),
      Task.countDocuments(),
      Task.countDocuments({ status: 'Completed' }),
      Task.countDocuments({ status: 'Pending' }),
      Task.countDocuments({ status: 'In Progress' }),
      Task.countDocuments({ reviewStatus: 'submitted' }),
      Task.countDocuments({ status: { $ne: 'Completed' }, deadline: { $lt: dayAgo } }),
    ]);
  res.json({ totalInterns, activeInterns, totalTasks, completedTasks, pendingTasks, inProgressTasks, awaitingReview, overdueTasks });
});

export default router;
