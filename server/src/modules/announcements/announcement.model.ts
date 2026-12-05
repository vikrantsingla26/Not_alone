import mongoose, { Schema, Document, Types } from 'mongoose';
import { ZONES, Zone } from '../../constants/zones.js';

export type AnnouncementTarget = 'all' | Zone;

export interface IAnnouncement {
  title: string;
  body: string;
  target: AnnouncementTarget;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAnnouncementDocument extends IAnnouncement, Document {}

const AnnouncementSchema = new Schema<IAnnouncementDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    target: {
      type: String,
      required: true,
      enum: ['all', ...ZONES],
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Announcement = mongoose.model<IAnnouncementDocument>(
  'Announcement',
  AnnouncementSchema
);
