import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  VERIFIED_TIET_VENUES,
  VerifiedVenue,
  EVENT_CATEGORIES,
  EventCategory,
} from '../../constants/venues.js';

export type EventStatus = 'upcoming' | 'cancelled' | 'completed';

export interface IEvent {
  title: string;
  description: string;
  category: EventCategory;
  venue: VerifiedVenue;
  startsAt: Date;
  capacity: number;
  status: EventStatus;
  image?: string;
  createdBy: Types.ObjectId;
  attendees: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IEventDocument extends IEvent, Document {}

const EventSchema = new Schema<IEventDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    category: {
      type: String,
      required: true,
      enum: EVENT_CATEGORIES,
      index: true,
    },
    venue: {
      type: String,
      required: true,
      enum: VERIFIED_TIET_VENUES,
    },
    startsAt: {
      type: Date,
      required: true,
      index: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 6,
      max: 10,
    },
    status: {
      type: String,
      enum: ['upcoming', 'cancelled', 'completed'],
      default: 'upcoming',
      index: true,
    },
    image: {
      type: String,
      default: '',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    attendees: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Event = mongoose.model<IEventDocument>('Event', EventSchema);
