import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['admin', 'intern'], default: 'intern' },
    phone: { type: String, trim: true },
    department: { type: String, trim: true },
    joiningDate: Date,
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

// Hash the password whenever it is set or changed.
userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Never send the password hash to the frontend.
userSchema.set('toJSON', { transform: (_doc, ret) => { delete ret.password; return ret; } });

export default mongoose.model('User', userSchema);
