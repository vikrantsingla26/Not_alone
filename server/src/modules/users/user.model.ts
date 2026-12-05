import mongoose, { Schema, Document } from 'mongoose';
import { IUser } from '../../types/index.js';
import { ZONES } from '../../constants/zones.js';

export interface IUserDocument extends Omit<IUser, '_id'>, Document {}

const UserSchema = new Schema<IUserDocument>(
  {
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    year: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    profileImage: {
      url: {
        type: String,
        default: '',
      },
      publicId: {
        type: String,
        default: '',
      },
    },
    bio: {
      type: String,
      maxlength: 280,
      default: '',
    },
    interests: {
      type: [String],
      default: [],
    },
    preferredActivities: {
      type: [String],
      default: [],
    },
    location: {
      zone: {
        type: String,
        enum: ZONES,
        default: null,
        index: true,
      },
    },
    role: {
      type: String,
      enum: ['student', 'ambassador', 'admin'],
      default: 'student',
      index: true,
    },
    canCreateCommunity: {
      type: Boolean,
      default: false,
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    acceptedGuidelinesAt: {
      type: Date,
      default: null,
    },
    privacySettings: {
      showInParticipantLists: {
        type: Boolean,
        default: true,
      },
      allowConnectionRequests: {
        type: String,
        enum: ['everyone', 'people_from_my_events'],
        default: 'everyone',
      },
      showInterests: {
        type: Boolean,
        default: true,
      },
      showLocation: {
        type: Boolean,
        default: true,
      },
    },
    notificationPrefs: {
      eventReminders: {
        type: Boolean,
        default: true,
      },
      eventUpdates: {
        type: Boolean,
        default: true,
      },
      connectionRequests: {
        type: Boolean,
        default: true,
      },
      chatMessages: {
        type: Boolean,
        default: true,
      },
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes specified in Section 12: email, googleId, role, text(name, interests)
UserSchema.index({ name: 'text', interests: 'text' });

export const User = mongoose.model<IUserDocument>('User', UserSchema);
