import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['web-app', 'ui-ux', 'api']
    },
    categoryLabel: { type: String, required: true, trim: true },
    thumbVariant: {
      type: String,
      default: 'pulse',
      enum: ['pulse', 'nova', 'relay', 'atlas']
    },
    shortDescription: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    highlights: [{ type: String, trim: true }],
    techStack: [{ type: String, trim: true }],
    actionLabel: { type: String, default: 'Live' },
    actionUrl: { type: String, default: '#contact' },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const Project = mongoose.model('Project', projectSchema);
