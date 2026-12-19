import mongoose from 'mongoose';

const statuses = ['Applied', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema({
  company: { type: String, trim: true, required: [true, 'Enter a company.'] },
  role: { type: String, trim: true, required: [true, 'Enter a role.'] },
  applicationDate: { type: Date, required: [true, 'Enter an application date.'] },
  status: {
    type: String,
    required: [true, 'Choose a status.'],
    enum: { values: statuses, message: 'Choose Applied, Interview, Offer, or Rejected.' },
  },
  stipend: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
}, { timestamps: true, versionKey: false });

export const Application = mongoose.model('Application', applicationSchema);
