import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: {
      type: String,
      required: true,
      enum: ['web-app', 'ui-ux', 'api', 'mobile', 'other'],
      default: 'web-app',
      index: true
    },
    categoryLabel: { type: String, required: true, trim: true, maxlength: 60 },
    thumbVariant: {
      type: String,
      default: 'pulse',
      enum: ['pulse', 'nova', 'relay', 'atlas', 'custom']
    },
    thumbnailUrl: { type: String, trim: true, default: '' },
    images: [{ type: String, trim: true }],
    shortDescription: { type: String, required: true, trim: true, maxlength: 400 },
    summary: { type: String, required: true, trim: true, maxlength: 4000 },
    highlights: [{ type: String, trim: true }],
    techStack: [{ type: String, trim: true }],
    liveUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    actionLabel: { type: String, trim: true, default: 'Live' },
    actionUrl: { type: String, trim: true, default: '#contact' },
    completionDate: { type: Date, default: null },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, index: true }
  },
  { timestamps: true }
);

projectSchema.index({ published: 1, featured: -1, order: 1, createdAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
