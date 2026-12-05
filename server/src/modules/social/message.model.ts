import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMessage {
  pairKey: string;
  sender: Types.ObjectId;
  recipient?: Types.ObjectId | null;
  body: string;
  readAt?: Date | null;
  createdAt: Date;
}

export interface IMessageDocument extends IMessage, Document {}

const MessageSchema = new Schema<IMessageDocument>(
  {
    pairKey: {
      type: String,
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    body: {
      type: String,
      required: true,
      maxlength: 1000,
      trim: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

MessageSchema.index({ pairKey: 1, createdAt: -1 });
MessageSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });

export const Message = mongoose.model<IMessageDocument>('Message', MessageSchema);
