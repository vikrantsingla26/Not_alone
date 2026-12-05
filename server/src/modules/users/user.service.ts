import { Types } from 'mongoose';
import { User, IUserDocument } from './user.model.js';
import { RefreshTokenSession } from '../auth/refreshToken.model.js';
import { Connection, pairKeyOf } from '../social/connection.model.js';
import { Message } from '../social/message.model.js';
import { Community } from '../communities/community.model.js';
import { Event } from '../events/event.model.js';
import { Notification } from '../notifications/notification.model.js';
import { ContactMessage } from '../contact/contactMessage.model.js';
import { createAuditLog } from '../audit/audit.model.js';
import { AppError } from '../../middleware/errorHandler.js';
import { validateImageMagicBytes } from '../../utils/fileValidation.js';
import { uploadImageBuffer, deleteImage } from '../../utils/cloudinary.js';
import {
  IUserNotificationPrefs,
  IUserPrivacySettings,
} from '../../types/index.js';

export class UserService {
  public async getUserById(userId: string): Promise<IUserDocument> {
    const user = await User.findById(userId);
    if (!user || user.deletedAt) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    return user;
  }

  public async getPublicProfile(userId: string, requestingUserId?: string): Promise<{
    _id: Types.ObjectId;
    name: string;
    department?: string;
    year?: string;
    profileImage: { url: string };
    bio?: string;
    zone: string | null;
    interests: string[];
    preferredActivities: string[];
    role: string;
    connectionStatus: 'self' | 'none' | 'pending_sent' | 'pending_received' | 'accepted' | 'declined';
    connectionId?: string;
    eventsAttended: Array<{ id: string; title: string; category: string; startsAt: Date }>;
    createdAt: Date;
  }> {
    const user = await this.getUserById(userId);
    if (user.isSuspended) {
      throw new AppError('User profile unavailable', 404, 'USER_NOT_FOUND');
    }

    const isSelf = Boolean(requestingUserId && user._id.toString() === requestingUserId);
    let connectionStatus:
      | 'self'
      | 'none'
      | 'pending_sent'
      | 'pending_received'
      | 'accepted'
      | 'declined' = isSelf ? 'self' : 'none';
    let connectionId: string | undefined;

    if (requestingUserId && !isSelf) {
      const existingConn = await Connection.findOne({
        pairKey: pairKeyOf(requestingUserId, userId),
      }).lean();

      if (existingConn) {
        if (existingConn.status === 'blocked') {
          throw new AppError('User profile unavailable', 403, 'FORBIDDEN');
        }
        connectionId = existingConn._id.toString();
        if (existingConn.status === 'accepted') {
          connectionStatus = 'accepted';
        } else if (existingConn.status === 'declined') {
          connectionStatus = 'declined';
        } else if (existingConn.status === 'pending') {
          connectionStatus =
            existingConn.requester.toString() === requestingUserId
              ? 'pending_sent'
              : 'pending_received';
        }
      }
    }

    const canSeeInterests = isSelf || user.privacySettings.showInterests;
    const canSeeZone = isSelf || user.privacySettings.showLocation !== false;
    const canSeeEvents = isSelf || user.privacySettings.showInParticipantLists;

    const attendedRaw = canSeeEvents
      ? await Event.find({
          attendees: user._id,
          status: { $ne: 'cancelled' },
        })
          .sort({ startsAt: -1 })
          .limit(6)
          .select('title category startsAt')
          .lean()
      : [];

    return {
      _id: user._id,
      name: user.name,
      department: user.department,
      year: user.year,
      profileImage: { url: user.profileImage?.url || '' },
      bio: user.bio,
      zone: canSeeZone ? user.location?.zone ?? null : null,
      interests: canSeeInterests ? user.interests : [],
      preferredActivities: canSeeInterests ? user.preferredActivities : [],
      role: user.role,
      connectionStatus,
      ...(connectionId ? { connectionId } : {}),
      eventsAttended: attendedRaw.map((e) => ({
        id: e._id.toString(),
        title: e.title,
        category: e.category,
        startsAt: e.startsAt,
      })),
      createdAt: user.createdAt,
    };
  }

  public async updateProfile(
    userId: string,
    updates: {
      name?: string;
      department?: string;
      year?: string;
      bio?: string;
      interests?: string[];
      preferredActivities?: string[];
    }
  ): Promise<IUserDocument> {
    const user = await this.getUserById(userId);

    if (updates.name !== undefined) user.name = updates.name;
    if (updates.department !== undefined) user.department = updates.department;
    if (updates.year !== undefined) user.year = updates.year;
    if (updates.bio !== undefined) user.bio = updates.bio;
    if (updates.interests !== undefined) user.interests = updates.interests;
    if (updates.preferredActivities !== undefined) user.preferredActivities = updates.preferredActivities;

    await user.save();
    return user;
  }

  public async completeOnboarding(
    userId: string,
    data: {
      name: string;
      department?: string;
      year?: string;
      bio?: string;
      interests: string[];
      preferredActivities: string[];
      acceptGuidelines: boolean;
    }
  ): Promise<IUserDocument> {
    const user = await this.getUserById(userId);

    user.name = data.name;
    if (data.department !== undefined) user.department = data.department;
    if (data.year !== undefined) user.year = data.year;
    if (data.bio !== undefined) user.bio = data.bio;
    user.interests = data.interests;
    user.preferredActivities = data.preferredActivities;
    user.acceptedGuidelinesAt = new Date();
    user.onboardingCompleted = true;

    await user.save();

    await createAuditLog({
      action: 'USER_ONBOARDING_COMPLETED',
      actor: user._id,
    });

    return user;
  }

  public async updateAvatar(
    userId: string,
    fileBuffer: Buffer,
    _fileMimeType?: string
  ): Promise<IUserDocument> {
    const user = await this.getUserById(userId);

    // 1. Magic bytes validation (protect against extension spoofing)
    const detectedMime = validateImageMagicBytes(fileBuffer);
    if (!detectedMime) {
      throw new AppError(
        'Invalid image file format. Only JPEG, PNG, and WebP are allowed.',
        400,
        'INVALID_IMAGE_FORMAT'
      );
    }

    // 2. Upload to Cloudinary
    const uploadResult = await uploadImageBuffer(fileBuffer, 'notalone/avatars', detectedMime);

    // 3. Remove old image if hosted on Cloudinary
    if (user.profileImage?.publicId) {
      await deleteImage(user.profileImage.publicId);
    }

    // 4. Save new profile image
    user.profileImage = {
      url: uploadResult.url,
      publicId: uploadResult.publicId,
    };

    await user.save();

    await createAuditLog({
      action: 'USER_AVATAR_UPDATED',
      actor: user._id,
    });

    return user;
  }

  public async updatePrivacySettings(
    userId: string,
    settings: Partial<IUserPrivacySettings>
  ): Promise<IUserDocument> {
    const user = await this.getUserById(userId);

    user.privacySettings = {
      ...user.privacySettings,
      ...settings,
    };

    await user.save();

    await createAuditLog({
      action: 'USER_PRIVACY_UPDATED',
      actor: user._id,
      metadata: settings,
    });

    return user;
  }

  public async updateNotificationPrefs(
    userId: string,
    prefs: Partial<IUserNotificationPrefs>
  ): Promise<IUserDocument> {
    const user = await this.getUserById(userId);

    user.notificationPrefs = {
      ...user.notificationPrefs,
      ...prefs,
    };

    await user.save();

    await createAuditLog({
      action: 'USER_NOTIFICATION_PREFS_UPDATED',
      actor: user._id,
      metadata: prefs,
    });

    return user;
  }

  public async deleteAccount(userId: string, ip?: string): Promise<void> {
    const user = await this.getUserById(userId);

    // 1. Delete avatar if present on Cloudinary
    if (user.profileImage?.publicId) {
      await deleteImage(user.profileImage.publicId);
    }

    // 2. Anonymize user data according to DPDP act requirements
    user.name = 'Former Student';
    user.email = `deleted_${user._id}@deleted.notalone.local`;
    user.googleId = undefined;
    user.department = '';
    user.year = '';
    user.profileImage = { url: '', publicId: '' };
    user.bio = '';
    user.interests = [];
    user.preferredActivities = [];
    user.location = { zone: null };
    user.deletedAt = new Date();
    user.isSuspended = false;
    user.canCreateCommunity = false;

    await user.save();

    // 3. Delete user's Connection docs, Message docs (sender = user), and remove from Communities
    const [deletedConnections, deletedMessages] = await Promise.all([
      Connection.deleteMany({
        $or: [{ requester: user._id }, { recipient: user._id }],
      }),
      Message.deleteMany({ sender: user._id }),
      Community.updateMany(
        { members: user._id },
        { $pull: { members: user._id } }
      ),
      Notification.deleteMany({ recipient: user._id }),
      ContactMessage.updateMany(
        { submittedBy: user._id },
        {
          $set: {
            senderName: 'Former Student',
            senderEmail: `deleted_${user._id}@deleted.notalone.local`,
          },
        }
      ),
    ]);

    // 4. Invalidate all sessions
    await RefreshTokenSession.updateMany(
      { user: user._id, revokedAt: null },
      { revokedAt: new Date() }
    );

    // 5. Audit log deletion (no tokens or message bodies)
    await createAuditLog({
      action: 'USER_ACCOUNT_DELETED',
      actor: user._id,
      ip,
      metadata: {
        deletedConnectionsCount: deletedConnections.deletedCount,
        deletedMessagesCount: deletedMessages.deletedCount,
      },
    });
  }
}

export const userService = new UserService();
