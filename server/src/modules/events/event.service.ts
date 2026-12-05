import { Types } from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import { Event } from './event.model.js';
import { createAuditLog } from '../audit/audit.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { AppError } from '../../middleware/errorHandler.js';
import { EventCategory, VerifiedVenue } from '../../constants/venues.js';

const CATEGORY_DEFAULT_IMAGES: Record<EventCategory, string> = {
  'Coffee & Conversations':
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=80',
  'Study Groups':
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&auto=format&fit=crop&q=80',
  Sports:
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&auto=format&fit=crop&q=80',
  'Walking Groups':
    'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?w=800&auto=format&fit=crop&q=80',
  Cultural:
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
  Gaming:
    'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=800&auto=format&fit=crop&q=80',
  'Food Outings':
    'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=800&auto=format&fit=crop&q=80',
};

const escapeRegex = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface EventDTO {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  venue: VerifiedVenue;
  startsAt: Date;
  capacity: number;
  registeredCount: number;
  status: string;
  image: string;
  organizer: {
    id: string;
    name: string;
    department: string;
    year: string;
    avatarUrl: string;
    bio: string;
    role: string;
  };
  isAttending: boolean;
  canManage: boolean;
  createdAt: Date;
}

export class EventService {
  private mapEvent(
    evt: any,
    viewer?: { id: string; role: string }
  ): EventDTO {
    const attendees = Array.isArray(evt.attendees) ? evt.attendees : [];
    const organizer = evt.createdBy || {};
    const organizerId = organizer._id ? organizer._id.toString() : String(organizer);
    const viewerId = viewer?.id;

    return {
      id: evt._id.toString(),
      title: evt.title,
      description: evt.description,
      category: evt.category,
      venue: evt.venue,
      startsAt: evt.startsAt,
      capacity: evt.capacity,
      registeredCount: attendees.length,
      status: evt.status,
      image:
        evt.image ||
        CATEGORY_DEFAULT_IMAGES[evt.category as EventCategory] ||
        CATEGORY_DEFAULT_IMAGES['Coffee & Conversations'],
      organizer: {
        id: viewer ? organizerId : '',
        name: viewer ? organizer.name || 'Campus Organizer' : 'TIET Organizer',
        department: viewer ? organizer.department || '' : '',
        year: viewer ? organizer.year || '' : '',
        avatarUrl: viewer ? organizer.profileImage?.url || '' : '',
        bio: viewer ? organizer.bio || '' : '',
        role: organizer.role || 'ambassador',
      },
      isAttending: Boolean(
        viewerId && attendees.some((a: Types.ObjectId) => a.toString() === viewerId)
      ),
      canManage: Boolean(
        viewer && (viewer.role === 'admin' || organizerId === viewer.id)
      ),
      createdAt: evt.createdAt,
    };
  }

  public async listEvents(
    query: {
      category?: string;
      search?: string;
      status?: 'upcoming' | 'cancelled' | 'completed' | 'all';
      mine?: 'true' | 'false';
    },
    viewer?: { id: string; role: string }
  ): Promise<EventDTO[]> {
    const filter: Record<string, unknown> = {};

    if (query.status && query.status !== 'all') {
      filter.status = query.status;
    } else if (!query.status) {
      filter.status = 'upcoming';
    }

    if (query.category && query.category !== 'All') {
      filter.category = query.category;
    }

    if (query.search) {
      const safe = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ title: safe }, { description: safe }, { venue: safe }];
    }

    if (query.mine === 'true' && viewer) {
      filter.attendees = new Types.ObjectId(viewer.id);
    }

    const events = await Event.find(filter)
      .sort({ startsAt: 1 })
      .populate('createdBy', 'name department year profileImage bio role')
      .lean();

    return events.map((e) => this.mapEvent(e, viewer));
  }

  public async getEventById(
    eventId: string,
    viewer?: { id: string; role: string }
  ): Promise<EventDTO> {
    const evt = await Event.findById(eventId)
      .populate('createdBy', 'name department year profileImage bio role')
      .lean();

    if (!evt) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    return this.mapEvent(evt, viewer);
  }

  public async createEvent(
    actor: { id: string; role: string },
    data: {
      title: string;
      description: string;
      category: EventCategory;
      venue: VerifiedVenue;
      startsAt: string;
      capacity: number;
      image?: string;
    },
    ip?: string
  ): Promise<EventDTO> {
    const created = await Event.create({
      title: data.title,
      description: data.description,
      category: data.category,
      venue: data.venue,
      startsAt: new Date(data.startsAt),
      capacity: data.capacity,
      status: 'upcoming',
      image: data.image || CATEGORY_DEFAULT_IMAGES[data.category],
      createdBy: new Types.ObjectId(actor.id),
      attendees: [new Types.ObjectId(actor.id)],
    });

    await createAuditLog({
      action: 'EVENT_CREATED',
      actor: new Types.ObjectId(actor.id),
      targetType: 'Event',
      targetId: created._id.toString(),
      ip,
      metadata: { title: created.title, venue: created.venue, capacity: created.capacity },
    });

    return this.getEventById(created._id.toString(), actor);
  }

  public async updateEvent(
    eventId: string,
    actor: { id: string; role: string },
    updates: {
      title?: string;
      description?: string;
      category?: EventCategory;
      venue?: VerifiedVenue;
      startsAt?: string;
      capacity?: number;
      status?: 'upcoming' | 'cancelled' | 'completed';
      image?: string;
    },
    ip?: string,
    io?: SocketIOServer
  ): Promise<EventDTO> {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (actor.role !== 'admin' && event.createdBy.toString() !== actor.id) {
      throw new AppError(
        'Ambassadors can only edit events they created',
        403,
        'FORBIDDEN'
      );
    }

    if (
      updates.capacity !== undefined &&
      updates.capacity < event.attendees.length
    ) {
      throw new AppError(
        `Capacity cannot be less than current attendees (${event.attendees.length})`,
        400,
        'INVALID_CAPACITY'
      );
    }

    if (updates.title !== undefined) event.title = updates.title;
    if (updates.description !== undefined) event.description = updates.description;
    if (updates.category !== undefined) event.category = updates.category;
    if (updates.venue !== undefined) event.venue = updates.venue;
    if (updates.startsAt !== undefined) event.startsAt = new Date(updates.startsAt);
    if (updates.capacity !== undefined) event.capacity = updates.capacity;
    if (updates.status !== undefined) event.status = updates.status;
    if (updates.image !== undefined) event.image = updates.image;

    await event.save();

    await createAuditLog({
      action:
        updates.status === 'cancelled' ? 'EVENT_CANCELLED' : 'EVENT_UPDATED',
      actor: new Types.ObjectId(actor.id),
      targetType: 'Event',
      targetId: event._id.toString(),
      ip,
      metadata: {
        updatedFields: Object.keys(updates),
        status: event.status,
      },
    });

    if (
      updates.status === 'cancelled' ||
      updates.startsAt !== undefined ||
      updates.venue !== undefined
    ) {
      const recipientIds = event.attendees
        .map((a) => a.toString())
        .filter((id) => id !== actor.id);

      await notificationService.notifyUsersBatch({
        recipientIds,
        type: 'event_update',
        title:
          updates.status === 'cancelled'
            ? `Cancelled: ${event.title}`
            : `Updated: ${event.title}`,
        body:
          updates.status === 'cancelled'
            ? `This gathering at ${event.venue} has been cancelled.`
            : `Details updated (${event.venue}). Check the event page for schedule updates.`,
        link: `/events/${event._id.toString()}`,
        meta: { eventId: event._id.toString() },
        io,
        preferenceKey: 'eventUpdates',
      });
    }

    return this.getEventById(event._id.toString(), actor);
  }

  public async deleteEvent(
    eventId: string,
    actor: { id: string; role: string },
    ip?: string
  ): Promise<void> {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (actor.role !== 'admin' && event.createdBy.toString() !== actor.id) {
      throw new AppError(
        'Ambassadors can only delete events they created',
        403,
        'FORBIDDEN'
      );
    }

    await Event.deleteOne({ _id: event._id });

    await createAuditLog({
      action: 'EVENT_DELETED',
      actor: new Types.ObjectId(actor.id),
      targetType: 'Event',
      targetId: event._id.toString(),
      ip,
      metadata: { title: event.title },
    });
  }

  public async joinEvent(
    eventId: string,
    userId: string
  ): Promise<EventDTO> {
    const userObjId = new Types.ObjectId(userId);
    const existing = await Event.findById(eventId).lean();

    if (!existing) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }
    if (existing.status !== 'upcoming') {
      throw new AppError('This event is not open for RSVP', 400, 'EVENT_CLOSED');
    }
    if (existing.attendees.some((a) => a.toString() === userId)) {
      throw new AppError('You are already attending this event', 409, 'ALREADY_JOINED');
    }

    // Atomic capacity enforcement
    const updated = await Event.findOneAndUpdate(
      {
        _id: existing._id,
        status: 'upcoming',
        attendees: { $ne: userObjId },
        $expr: { $lt: [{ $size: '$attendees' }, '$capacity'] },
      },
      { $addToSet: { attendees: userObjId } },
      { new: true }
    );

    if (!updated) {
      throw new AppError('This gathering has reached full capacity', 409, 'EVENT_FULL');
    }

    return this.getEventById(eventId, { id: userId, role: 'student' });
  }

  public async leaveEvent(
    eventId: string,
    userId: string
  ): Promise<EventDTO> {
    const existing = await Event.findById(eventId);
    if (!existing) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    await Event.updateOne(
      { _id: existing._id },
      { $pull: { attendees: new Types.ObjectId(userId) } }
    );

    return this.getEventById(eventId, { id: userId, role: 'student' });
  }

  public async getEventAttendees(
    eventId: string,
    actor: { id: string; role: string }
  ) {
    const event = await Event.findById(eventId)
      .populate(
        'attendees',
        'name email department year location.zone profileImage role'
      )
      .lean();

    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (actor.role !== 'admin' && event.createdBy.toString() !== actor.id) {
      throw new AppError(
        'Only event organizers or admins can view attendee lists',
        403,
        'FORBIDDEN'
      );
    }

    const attendees = (event.attendees as unknown as Array<any>).map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      department: u.department || '',
      year: u.year || '',
      zone: u.location?.zone ?? null,
      avatarUrl: u.profileImage?.url || '',
      role: u.role,
    }));

    return attendees;
  }
}

export const eventService = new EventService();
