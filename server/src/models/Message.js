import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    deliveryProvider: { type: String, default: 'mongodb-only' },
    forwarded: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const Message = mongoose.model('Message', messageSchema);
