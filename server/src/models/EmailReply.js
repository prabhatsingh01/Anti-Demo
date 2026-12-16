import mongoose from 'mongoose';

const emailReplySchema = new mongoose.Schema(
  {
    inquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      required: true,
      index: true
    },
    toEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    toName: {
      type: String,
      trim: true,
      default: ''
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    bodyText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000
    },
    bodyHtml: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['sent', 'failed'],
      required: true,
      index: true
    },
    provider: {
      type: String,
      default: 'smtp'
    },
    providerMessageId: {
      type: String,
      default: ''
    },
    errorMessage: {
      type: String,
      default: ''
    },
    idempotencyKey: {
      type: String,
      trim: true
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdminUser',
      default: null
    },
    sentAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { timestamps: true }
);

emailReplySchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const EmailReply = mongoose.model('EmailReply', emailReplySchema);
