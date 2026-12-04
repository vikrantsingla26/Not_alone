import mongoose, { Schema, Document, Types } from 'mongoose';

export type ConnectionStatus = 'pending' | 'accepted' | 'declined' | 'blocked';

export interface IConnection {
  requester: Types.ObjectId;
  recipient: Types.ObjectId;
  pairKey: string;
  status: ConnectionStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface IConnectionDocument extends IConnection, Document {}

export const pairKeyOf = (
  a: string | Types.ObjectId,
  b: string | Types.ObjectId
): string => {
  const [idA, idB] = [a.toString(), b.toString()].sort();
  return `${idA}:${idB}`;
};

const ConnectionSchema = new Schema<IConnectionDocument>(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    pairKey: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'blocked'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Connection = mongoose.model<IConnectionDocument>(
  'Connection',
  ConnectionSchema
);
