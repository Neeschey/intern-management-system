import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const user = await User.findOne({ email: String(email).toLowerCase() });
  // Same message for wrong email and wrong password, so attackers can't tell which emails exist.
  if (!user || !(await user.checkPassword(String(password)))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  if (user.status === 'inactive') return res.status(403).json({ message: 'Account is inactive' });

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user });
});

router.get('/me', auth, (req, res) => res.json(req.user));

export default router;
