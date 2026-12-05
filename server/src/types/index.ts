import { Request } from 'express';
import { Types } from 'mongoose';
import { Zone } from '../constants/zones.js';

export type UserRole = 'student' | 'ambassador' | 'admin';

export interface IUserPrivacySettings {
  showInParticipantLists: boolean;
  allowConnectionRequests: 'everyone' | 'people_from_my_events';
  showInterests: boolean;
  showLocation: boolean;
}

export interface IUserLocation {
  zone: Zone | null;
}

export interface IUserNotificationPrefs {
  eventReminders: boolean;
  eventUpdates: boolean;
  connectionRequests: boolean;
  chatMessages: boolean;
}

export interface IProfileImage {
  url: string;
  publicId?: string;
}

export interface IUser {
  _id: Types.ObjectId;
  googleId?: string;
  name: string;
  email: string;
  department?: string;
  year?: string;
  profileImage: IProfileImage;
  bio?: string;
  interests: string[];
  preferredActivities: string[];
  location: IUserLocation;
  role: UserRole;
  canCreateCommunity: boolean;
  isSuspended: boolean;
  onboardingCompleted: boolean;
  acceptedGuidelinesAt?: Date | null;
  privacySettings: IUserPrivacySettings;
  notificationPrefs: IUserNotificationPrefs;
  lastActiveAt: Date;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  tokenFamilyId?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
  };
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}
