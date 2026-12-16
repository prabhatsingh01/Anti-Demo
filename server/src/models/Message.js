import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    company: { type: String, trim: true, maxlength: 120, default: '' },
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    isRead: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['pending', 'contacted', 'converted', 'archived'],
      default: 'pending',
      index: true
    },
    replyStatus: {
      type: String,
      enum: ['not_replied', 'replied', 'failed'],
      default: 'not_replied',
      index: true
    },
    lastRepliedAt: { type: Date, default: null },
    deliveryProvider: { type: String, default: 'mongodb' },
    forwarded: { type: Boolean, default: false }
  },
  { timestamps: true }
);

messageSchema.index({ createdAt: -1 });
messageSchema.index({ name: 'text', email: 'text', subject: 'text', company: 'text' });

export const Message = mongoose.model('Message', messageSchema);
