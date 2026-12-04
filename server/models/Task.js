import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    deadline: { type: Date, required: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
    submission: {
      description: String,
      githubUrl: String,
      docUrl: String,
      submittedAt: Date,
    },
    reviewStatus: { type: String, enum: ['none', 'submitted', 'approved', 'rejected'], default: 'none' },
    feedback: { type: String, trim: true },
  },
  { timestamps: true }
);

taskSchema.index({ assignedTo: 1, deadline: 1 }); // intern pages filter by assignedTo, sort by deadline

export default mongoose.model('Task', taskSchema);
