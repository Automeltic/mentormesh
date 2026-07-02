import { Session } from '../types';
import { db } from './database';

interface WebSocketMessage {
  type: string;
  payload: any;
}

class NotificationService {
  private async sendEmail(to: string, subject: string, body: string): Promise<void> {
    if (process.env.NODE_ENV === 'test' || process.env.IS_OFFLINE) {
      console.log(`[Email Mock] To: ${to}, Subject: ${subject}`);
      return;
    }

    console.log(`[Email] To: ${to}, Subject: ${subject}`);
  }

  async sendSessionConfirmation(session: Session): Promise<void> {
    const mentor = await this.getUserById(session.meta.mentorId);
    const mentee = await this.getUserById(session.meta.menteeId);

    const mentorEmailBody = `
Hi ${mentor?.profile?.name || 'Mentor'},

Your mentoring session has been booked!

Session Details:
- Date/Time: ${new Date(session.meta.startTime).toLocaleString()}
- Mentee: ${session.meta.menteeName}
- Duration: 15 minutes

Join the session: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${session.sessionId}

Best regards,
MentorMesh Team
    `.trim();

    const menteeEmailBody = `
Hi ${mentee?.profile?.name || 'Mentee'},

Your mentoring session has been confirmed!

Session Details:
- Date/Time: ${new Date(session.meta.startTime).toLocaleString()}
- Mentor: ${session.meta.mentorName}
- Duration: 15 minutes

Join the session: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${session.sessionId}

Best regards,
MentorMesh Team
    `.trim();

    if (mentor?.profile?.email) {
      await this.sendEmail(mentor.profile.email, 'Session Confirmed - MentorMesh', mentorEmailBody);
    }

    if (mentee?.profile?.email) {
      await this.sendEmail(mentee.profile.email, 'Session Confirmed - MentorMesh', menteeEmailBody);
    }

    await this.sendWebSocketNotification(mentor?.userId, {
      type: 'SESSION_CONFIRMED',
      payload: { sessionId: session.sessionId, startTime: session.meta.startTime }
    });

    await this.sendWebSocketNotification(mentee?.userId, {
      type: 'SESSION_CONFIRMED',
      payload: { sessionId: session.sessionId, startTime: session.meta.startTime }
    });
  }

  async sendSessionCancellation(session: Session): Promise<void> {
    const mentor = await this.getUserById(session.meta.mentorId);
    const mentee = await this.getUserById(session.meta.menteeId);

    const emailBody = `
Hi,

Your mentoring session on ${new Date(session.meta.startTime).toLocaleString()} has been canceled.

If you did not request this cancellation, please reach out to your mentor/mentee directly.

Best regards,
MentorMesh Team
    `.trim();

    if (mentor?.profile?.email) {
      await this.sendEmail(mentor.profile.email, 'Session Canceled - MentorMesh', emailBody);
    }

    if (mentee?.profile?.email) {
      await this.sendEmail(mentee.profile.email, 'Session Canceled - MentorMesh', emailBody);
    }

    await this.sendWebSocketNotification(mentor?.userId, {
      type: 'SESSION_CANCELED',
      payload: { sessionId: session.sessionId }
    });

    await this.sendWebSocketNotification(mentee?.userId, {
      type: 'SESSION_CANCELED',
      payload: { sessionId: session.sessionId }
    });
  }

  async sendRescheduleNotification(session: Session, newSlot: any): Promise<void> {
    const mentor = await this.getUserById(session.meta.mentorId);
    const mentee = await this.getUserById(session.meta.menteeId);

    const emailBody = `
Hi,

Your mentoring session has been rescheduled!

New Date/Time: ${new Date(newSlot.startTime).toLocaleString()}
Mentor: ${session.meta.mentorName}
Mentee: ${session.meta.menteeName}

View updated session: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${session.sessionId}

Best regards,
MentorMesh Team
    `.trim();

    if (mentor?.profile?.email) {
      await this.sendEmail(mentor.profile.email, 'Session Rescheduled - MentorMesh', emailBody);
    }

    if (mentee?.profile?.email) {
      await this.sendEmail(mentee.profile.email, 'Session Rescheduled - MentorMesh', emailBody);
    }

    await this.sendWebSocketNotification(mentor?.userId, {
      type: 'SESSION_RESCHEDULED',
      payload: { sessionId: session.sessionId, newStartTime: newSlot.startTime }
    });

    await this.sendWebSocketNotification(mentee?.userId, {
      type: 'SESSION_RESCHEDULED',
      payload: { sessionId: session.sessionId, newStartTime: newSlot.startTime }
    });
  }

  async sendFeedbackConfirmation(session: Session, feedbackFromUserId: string): Promise<void> {
    const feedbackFromUser = await this.getUserById(feedbackFromUserId);
    const sessionPartnerId = session.meta.mentorId === feedbackFromUserId
      ? session.meta.menteeId
      : session.meta.mentorId;
    const sessionPartner = await this.getUserById(sessionPartnerId);

    const emailBody = `
Hi ${sessionPartner?.profile?.name || 'User'},

${feedbackFromUser?.profile?.name || 'Your session partner'} has left you feedback!

View your session: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${session.sessionId}

Best regards,
MentorMesh Team
    `.trim();

    if (sessionPartner?.profile?.email) {
      await this.sendEmail(sessionPartner.profile.email, 'You Received Feedback - MentorMesh', emailBody);
    }

    await this.sendWebSocketNotification(sessionPartnerId, {
      type: 'FEEDBACK_RECEIVED',
      payload: { sessionId: session.sessionId, from: feedbackFromUser?.profile?.name }
    });
  }

  async sendStreakMilestone(userId: string, streak: number, badge: string): Promise<void> {
    const user = await this.getUserById(userId);

    const emailBody = `
Hi ${user?.profile?.name || 'Champion'}!

Congratulations! You've reached a ${streak}-day streak!

${badge}

Keep up the great work and continue your mentoring journey!

Best regards,
MentorMesh Team
    `.trim();

    if (user?.profile?.email) {
      await this.sendEmail(user.profile.email, `${streak}-Day Streak Achievement! - MentorMesh`, emailBody);
    }

    await this.sendWebSocketNotification(userId, {
      type: 'STREAK_MILESTONE',
      payload: { streak, badge }
    });
  }

  async sendUpcomingSessionReminder(session: Session, minutesBefore: number): Promise<void> {
    const mentor = await this.getUserById(session.meta.mentorId);
    const mentee = await this.getUserById(session.meta.menteeId);

    const reminderBody = (userName: string) => `
Hi ${userName},

Reminder: Your mentoring session starts in ${minutesBefore} minutes!

Session Details:
- Mentor: ${session.meta.mentorName}
- Mentee: ${session.meta.menteeName}
- Time: ${new Date(session.meta.startTime).toLocaleString()}

Join now: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${session.sessionId}

See you soon!
MentorMesh Team
    `.trim();

    if (mentor?.profile?.email) {
      await this.sendEmail(mentor.profile.email, `Reminder: Session in ${minutesBefore} minutes`, reminderBody(mentor.profile.name));
    }

    if (mentee?.profile?.email) {
      await this.sendEmail(mentee.profile.email, `Reminder: Session in ${minutesBefore} minutes`, reminderBody(mentee.profile.name));
    }

    await this.sendWebSocketNotification(session.meta.mentorId, {
      type: 'SESSION_REMINDER',
      payload: { sessionId: session.sessionId, minutesBefore }
    });

    await this.sendWebSocketNotification(session.meta.menteeId, {
      type: 'SESSION_REMINDER',
      payload: { sessionId: session.sessionId, minutesBefore }
    });
  }

  private async sendWebSocketNotification(userId: string, message: WebSocketMessage): Promise<void> {
    console.log(`[WebSocket Mock] Sending to user ${userId}:`, JSON.stringify(message));
  }

  private async getUserById(userId: string): Promise<any> {
    const user = await db.getItem(`user#${userId}`, 'profile');
    return user;
  }
}

export const notificationService = new NotificationService();
