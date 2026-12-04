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
    reviewStatus: { type: String, enum: ['none', 'submitted', 'approved', 'rejected'], default: 'none' },
    feedback: { type: String, trim: true, maxlength: [1000, 'Feedback must be 1000 characters or fewer'] },
  },
  { timestamps: true }
);

taskSchema.index({ assignedTo: 1, deadline: 1 }); // intern pages filter by assignedTo, sort by deadline

export default mongoose.model('Task', taskSchema);
