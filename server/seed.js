// Wipes the database and creates demo data: 1 admin, 3 interns, 5 tasks.
import 'dotenv/config';
if (process.env.NODE_ENV === 'production') throw new Error('Refusing to wipe a production database');
import mongoose from 'mongoose';
import User from './models/User.js';
import Task from './models/Task.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User.deleteMany(), Task.deleteMany()]);

await User.create({ name: 'Admin', email: 'admin@qubenix.ai', password: 'admin123', role: 'admin' });

const [aarav, priya, rohan] = await User.create([
  { name: 'Aarav Sharma', email: 'aarav@qubenix.ai', password: 'intern123', phone: '9876543210', department: 'Engineering', joiningDate: '2026-11-01' },
  { name: 'Priya Patel', email: 'priya@qubenix.ai', password: 'intern123', phone: '9876543211', department: 'Design', joiningDate: '2026-11-15' },
  { name: 'Rohan Verma', email: 'rohan@qubenix.ai', password: 'intern123', phone: '9876543212', department: 'Marketing', joiningDate: '2026-10-01', status: 'inactive' },
]);

// createdAt is backdated on two tasks so the dashboard chart has more than one day.
// Deadlines are dates only, stored as midnight UTC (what the date picker sends).
const days = (n) => new Date(Date.now() + n * 86400000);
const due = (n) => new Date(days(n).toLocaleDateString('en-CA')); // local calendar day, like the date picker
await Task.create([
  { title: 'Build login page', description: 'React + Tailwind login form', assignedTo: aarav._id, deadline: due(2), priority: 'Medium' }, // Pending + due soon: shows up as High (auto)
  { title: 'REST API for products', assignedTo: aarav._id, deadline: due(-2), priority: 'Medium', status: 'In Progress', startedAt: days(-3) },
  { title: 'Design dashboard mockup', assignedTo: priya._id, deadline: due(5), priority: 'Low', status: 'In Progress', createdAt: days(-1), startedAt: new Date(Date.now() - 5 * 3600000),
    submission: { description: 'Figma file ready', docUrl: 'https://figma.com', submittedAt: new Date() }, reviewStatus: 'submitted' },
  { title: 'Logo variations', assignedTo: priya._id, deadline: due(-1), priority: 'Medium', status: 'Completed', createdAt: days(-3), startedAt: days(-3), completedAt: days(-2), reviewStatus: 'approved', feedback: 'Great work' },
  { title: 'Social media plan', assignedTo: rohan._id, deadline: due(7), priority: 'Low' },
  // Due today, so the dashboard's "Today's goals" has something to show: one done, two to go.
  { title: 'Write unit tests for cart', assignedTo: aarav._id, deadline: due(0), priority: 'High', status: 'Completed', startedAt: days(-1), completedAt: new Date() },
  { title: 'Fix navbar on mobile', assignedTo: aarav._id, deadline: due(0), priority: 'Medium', status: 'In Progress', startedAt: new Date(Date.now() - 2 * 3600000) },
  { title: 'Weekly progress update', assignedTo: priya._id, deadline: due(0), priority: 'Low' },
]);

console.log('Seeded. Admin: admin@qubenix.ai / admin123 · Interns: aarav|priya|rohan@qubenix.ai / intern123');
await mongoose.disconnect();
