import mongoose from 'mongoose';

const revokedTokenSchema = new mongoose.Schema(
  {
    jti: {
      type: String,
      required: true,
      unique: true
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }
    }
  },
  { timestamps: true }
);

export const RevokedToken = mongoose.model('RevokedToken', revokedTokenSchema);
