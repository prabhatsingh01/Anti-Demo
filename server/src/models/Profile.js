import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'main',
      unique: true
    },
    brandInitials: { type: String, trim: true, maxlength: 4, default: 'PS' },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    professionalTitle: { type: String, trim: true, maxlength: 160, default: 'MERN Stack & UI Engineer' },
    avatarUrl: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 2000, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    availabilityText: { type: String, trim: true, maxlength: 160, default: 'Available for freelance & full-time roles' },
    skills: [{ type: String, trim: true }],
    socialLinks: {
      github: { type: String, trim: true, default: '' },
      linkedin: { type: String, trim: true, default: '' },
      twitter: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' }
    },
    resumeUrl: { type: String, trim: true, default: '' },
    resumeOriginalName: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

export const Profile = mongoose.model('Profile', profileSchema);
