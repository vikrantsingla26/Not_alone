import mongoose, { Schema, Document, Types } from 'mongoose';

export type ContactCategory = 'bug' | 'feature' | 'safety' | 'account' | 'other';
export type ContactStatus = 'open' | 'reviewing' | 'resolved';

export interface IContactMessage {
  submittedBy?: Types.ObjectId | null;
  senderName: string;
  senderEmail: string;
  category: ContactCategory;
  subject: string;
  message: string;
  pageUrl: string;
  status: ContactStatus;
  adminReply: string;
  repliedBy?: Types.ObjectId | null;
  repliedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IContactMessageDocument extends IContactMessage, Document {}

const ContactMessageSchema = new Schema<IContactMessageDocument>(
  {
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    senderEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    category: {
      type: String,
      enum: ['bug', 'feature', 'safety', 'account', 'other'],
      default: 'bug',
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    pageUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    status: {
      type: String,
      enum: ['open', 'reviewing', 'resolved'],
      default: 'open',
      index: true,
    },
    adminReply: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1500,
    },
    repliedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    repliedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ContactMessageSchema.index({ status: 1, createdAt: -1 });

export const ContactMessage = mongoose.model<IContactMessageDocument>(
  'ContactMessage',
  ContactMessageSchema
);
