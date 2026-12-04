import { Router } from 'express';
import User from '../models/User.js';
import Task from '../models/Task.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/stats', auth, requireRole('admin'), async (_req, res) => {
  const [totalInterns, activeInterns, totalTasks, completedTasks, pendingTasks, inProgressTasks, awaitingReview] =
    await Promise.all([
      User.countDocuments({ role: 'intern' }),
      User.countDocuments({ role: 'intern', status: 'active' }),
      Task.countDocuments(),
      Task.countDocuments({ status: 'Completed' }),
      Task.countDocuments({ status: 'Pending' }),
      Task.countDocuments({ status: 'In Progress' }),
      Task.countDocuments({ reviewStatus: 'submitted' }),
    ]);
  res.json({ totalInterns, activeInterns, totalTasks, completedTasks, pendingTasks, inProgressTasks, awaitingReview });
});

export default router;
