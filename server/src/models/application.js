import mongoose from 'mongoose';

const statuses = ['Applied', 'Interview', 'Offer', 'Rejected', 'Ghosted'];
export const historyLimit = 50;
const historyRetentionSeconds = 7 * 24 * 60 * 60;
export const historyOrder = { deletedAt: -1, _id: -1 };

const applicationSchema = new mongoose.Schema({
  company: { type: String, trim: true, required: [true, 'Enter a company.'] },
  role: { type: String, trim: true, required: [true, 'Enter a role.'] },
  applicationDate: { type: Date, required: [true, 'Enter an application date.'] },
  status: {
    type: String,
    required: [true, 'Choose a status.'],
    enum: { values: statuses, message: 'Choose Applied, Interview, Offer, Rejected, or Ghosted.' },
  },
  stipend: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, maxlength: [120, 'Location must be 120 characters or fewer.'], default: '' },
  notes: { type: String, trim: true, default: '' },
  deletedAt: { type: Date },
}, { timestamps: true, versionKey: false });

applicationSchema.index({ deletedAt: 1 }, { expireAfterSeconds: historyRetentionSeconds });

export const Application = mongoose.model('Application', applicationSchema);

export function historyCutoff() {
  return new Date(Date.now() - historyRetentionSeconds * 1000);
}

export async function trimDeletionHistory() {
  const oldestKept = await Application.findOne({ deletedAt: { $gt: historyCutoff() } })
    .sort(historyOrder).skip(historyLimit - 1).select('deletedAt').lean();
  if (!oldestKept) return;

  // Compare the deletion timestamp again so a restored or newly deleted record cannot be pruned by an old cutoff.
  await Application.deleteMany({
    $or: [
      { deletedAt: { $lt: oldestKept.deletedAt } },
      { deletedAt: oldestKept.deletedAt, _id: { $lt: oldestKept._id } },
    ],
  });
}
