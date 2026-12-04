import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: [120, 'Title must be 120 characters or fewer'] },
    description: { type: String, trim: true, maxlength: [2000, 'Description must be 2000 characters or fewer'] },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    deadline: { type: Date, required: [true, 'Deadline is required'] },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
    submission: {
      description: { type: String, maxlength: [2000, 'Submission description must be 2000 characters or fewer'] },
      githubUrl: String,
      docUrl: String,
      submittedAt: Date,
    },
    startedAt: Date, // first time the task left Pending
    completedAt: Date,
    reviewStatus: { type: String, enum: ['none', 'submitted', 'approved', 'rejected'], default: 'none' },
    feedback: { type: String, trim: true, maxlength: [1000, 'Feedback must be 1000 characters or fewer'] },
  },
  { timestamps: true, toJSON: { virtuals: true }, id: false }
);

taskSchema.index({ assignedTo: 1, deadline: 1 }); // intern pages filter by assignedTo, sort by deadline

// Stamp start/finish times here, so every route (start, submit, admin edit, review) gets them.
taskSchema.pre('save', function () {
  if (this.status !== 'Pending' && !this.startedAt) this.startedAt = new Date();
  if (this.status === 'Completed' && !this.completedAt) this.completedAt = new Date();
  if (this.status !== 'Completed') this.completedAt = undefined; // reopened
});

// ---- Automatic priority --------------------------------------------------------------------
// The admin's `priority` is a floor; `effectivePriority` is raised when the deadline is close.
// It is computed on every read, never stored, so extending a deadline lowers it again.
// Deadlines are dates only, so "hours left" counts to the end of the due day, minus a buffer
// so the work is finished a few hours early. shortcut: upgrade to deadline date-times for exact hours.
const HOUR = 3600000;
const BUFFER_HOURS = 3; // aim to be done this long before the deadline
const RANK = { Low: 0, Medium: 1, High: 2 };

//   hours left      Pending (not started)   In Progress
//   <= 24 / overdue High                    High
//   <= 72           High                    at least Medium
//   more            admin's priority        admin's priority
taskSchema.virtual('effectivePriority').get(function () {
  if (this.status === 'Completed' || !this.deadline) return this.priority;
  const hoursLeft = (this.deadline.getTime() + 24 * HOUR - BUFFER_HOURS * HOUR - Date.now()) / HOUR;
  let urgency = 'Low';
  if (hoursLeft <= 24) urgency = 'High';
  else if (hoursLeft <= 72) urgency = this.status === 'Pending' ? 'High' : 'Medium';
  return RANK[urgency] > RANK[this.priority] ? urgency : this.priority;
});

export default mongoose.model('Task', taskSchema);
