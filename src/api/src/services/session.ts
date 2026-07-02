import { db } from './database';
import { cache, cacheKeys } from './cache';
import { Session, SessionStatus, Feedback, MatchResult } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { matchingService } from './matching';
import { streakService } from './streak';
import { nudgeService } from './nudge';
import { notificationService } from './notification';

export class SessionService {
  async createSession(mentorId: string, menteeId: string, slotId: string): Promise<Session> {
    const mentor = await this.getUserById(mentorId);
    const mentee = await this.getUserById(menteeId);
    const slot = await db.getItem(`user#${mentorId}`, `avail#${slotId}`);

    if (!mentor || !mentee || !slot) {
      throw new Error('Invalid mentor, mentee, or slot');
    }

    const slotAvailable = await matchingService.isSlotAvailable(mentorId, slotId);
    if (!slotAvailable) {
      throw new Error('Slot is no longer available');
    }

    const sessionId = uuidv4();
    const now = new Date().toISOString();

    const session: Session = {
      pk: `session#${sessionId}`,
      sk: 'meta',
      type: 'session',
      sessionId,
      meta: {
        mentorId,
        mentorName: mentor.profile?.name || 'Unknown',
        menteeId,
        menteeName: mentee.profile?.name || 'Unknown',
        startTime: slot.startTime,
        endTime: slot.endTime,
        status: 'scheduled'
      },
      createdAt: now,
      updatedAt: now
    };

    await db.putItem(session);

    await db.updateItem(`user#${mentorId}`, `avail#${slotId}`, {
      status: 'booked'
    });

    await cache.del(cacheKeys.userAvailability(mentorId));

    await notificationService.sendSessionConfirmation(session);

    return session;
  }

  async getSession(sessionId: string): Promise<Session | null> {
    const session = await db.getItem(`session#${sessionId}`, 'meta');
    return session || null;
  }

  async getUserSessions(userId: string, status?: SessionStatus): Promise<Session[]> {
    const sessions = await db.query({
      pk: 'SESSIONS'
    });

    const userSessions = sessions.filter((session: any) => {
      const isUserInSession = session.meta?.mentorId === userId || session.meta?.menteeId === userId;
      if (!isUserInSession) return false;
      if (status && session.meta?.status !== status) return false;
      return true;
    });

    return userSessions.sort((a: any, b: any) =>
      new Date(b.meta.startTime).getTime() - new Date(a.meta.startTime).getTime()
    );
  }

  async updateSessionStatus(sessionId: string, status: SessionStatus): Promise<Session | null> {
    const session = await this.getSession(sessionId);
    if (!session) return null;

    const validTransitions: Record<SessionStatus, SessionStatus[]> = {
      'scheduled': ['active', 'canceled', 'rescheduled'],
      'active': ['completed', 'canceled'],
      'completed': [],
      'canceled': [],
      'rescheduled': ['active', 'canceled']
    };

    if (!validTransitions[session.meta.status]?.includes(status)) {
      throw new Error(`Invalid status transition from ${session.meta.status} to ${status}`);
    }

    const updatedSession = await db.updateItem(
      `session#${sessionId}`,
      'meta',
      {
        meta: { ...session.meta, status },
        updatedAt: new Date().toISOString()
      }
    );

    if (status === 'completed') {
      await streakService.updateStreakOnSessionComplete(session.meta.mentorId);
      await streakService.updateStreakOnSessionComplete(session.meta.menteeId);

      await nudgeService.generatePostSessionNudge(session);
    }

    if (status === 'canceled') {
      await notificationService.sendSessionCancellation(session);
    }

    return { ...session, meta: { ...session.meta, status }, updatedAt: new Date().toISOString() };
  }

  async rescheduleSession(sessionId: string, newSlotId: string): Promise<Session> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    if (session.meta.status !== 'scheduled') {
      throw new Error('Only scheduled sessions can be rescheduled');
    }

    const mentorId = session.meta.mentorId;
    const newSlot = await db.getItem(`user#${mentorId}`, `avail#${newSlotId}`);
    if (!newSlot) throw new Error('New slot not found');

    const newSlotAvailable = await matchingService.isSlotAvailable(mentorId, newSlotId);
    if (!newSlotAvailable) throw new Error('New slot is not available');

    const oldSlots = await db.query({
      pk: `user#${mentorId}`,
      skPrefix: 'avail#'
    });
    const oldSlot = oldSlots.find((s: any) =>
      s.startTime === session.meta.startTime && s.endTime === session.meta.endTime
    );
    const oldSlotId = oldSlot?.sk?.replace('avail#', '');

    const updatedSession = await db.updateItem(
      `session#${sessionId}`,
      'meta',
      {
        meta: {
          ...session.meta,
          startTime: newSlot.startTime,
          endTime: newSlot.endTime,
          status: 'rescheduled'
        },
        updatedAt: new Date().toISOString()
      }
    );

    await db.updateItem(`user#${mentorId}`, `avail#${newSlotId}`, {
      status: 'booked'
    });

    if (oldSlotId) {
      await db.updateItem(`user#${mentorId}`, `avail#${oldSlotId}`, {
        status: 'available'
      });
    }

    await cache.del(cacheKeys.userAvailability(mentorId));

    await notificationService.sendRescheduleNotification(session, newSlot);

    return { ...session, meta: { ...session.meta, startTime: newSlot.startTime, endTime: newSlot.endTime, status: 'rescheduled' } };
  }

  async cancelSession(sessionId: string): Promise<Session> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    const result = await this.updateSessionStatus(sessionId, 'canceled');

    const mentorId = session.meta.mentorId;
    const slots = await db.query({
      pk: `user#${mentorId}`,
      skPrefix: 'avail#'
    });
    const matchingSlot = slots.find((s: any) =>
      s.startTime === session.meta.startTime && s.endTime === session.meta.endTime
    );
    if (matchingSlot) {
      const slotId = matchingSlot.sk.replace('avail#', '');
      await db.updateItem(`user#${mentorId}`, `avail#${slotId}`, {
        status: 'available'
      });
    }

    await cache.del(cacheKeys.userAvailability(mentorId));

    return result;
  }

  async submitFeedback(sessionId: string, userId: string, rating: number, comment: string): Promise<Feedback> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    const feedbackId = uuidv4();
    const feedback: Feedback = {
      pk: `session#${sessionId}`,
      sk: `feedback#${feedbackId}`,
      type: 'feedback',
      sessionId,
      userId,
      rating,
      comment,
      createdAt: new Date().toISOString()
    };

    await db.putItem(feedback);

    await notificationService.sendFeedbackConfirmation(session, userId);

    return feedback;
  }

  async getSessionFeedback(sessionId: string): Promise<Feedback[]> {
    const feedbacks = await db.query({
      pk: `session#${sessionId}`,
      skPrefix: 'feedback#'
    });
    return feedbacks;
  }

  async getSessionNudges(sessionId: string): Promise<any[]> {
    const nudges = await db.query({
      pk: `session#${sessionId}`,
      skPrefix: 'nudge#'
    });
    return nudges;
  }

  async joinSession(sessionId: string, userId: string): Promise<Session> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    const isParticipant = session.meta.mentorId === userId || session.meta.menteeId === userId;
    if (!isParticipant) throw new Error('User is not a participant in this session');

    if (session.meta.status !== 'scheduled' && session.meta.status !== 'rescheduled') {
      throw new Error('Session cannot be joined in current status');
    }

    const result = await this.updateSessionStatus(sessionId, 'active');
    if (!result) throw new Error('Failed to join session');
    return result;
  }

  async endSession(sessionId: string): Promise<Session> {
    const result = await this.updateSessionStatus(sessionId, 'completed');
    if (!result) throw new Error('Failed to end session');
    return result;
  }

  private async getUserById(userId: string): Promise<any> {
    const user = await db.getItem(`user#${userId}`, 'profile');
    return user;
  }
}

export const sessionService = new SessionService();
