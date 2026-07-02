import { db } from './database';
import { cache, cacheKeys } from './cache';
import { User, Availability, MatchRequest, MatchResult, Skill } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface UserWithScore extends User {
  matchScore: number;
  availableSlots: Availability[];
}

export class MatchingService {
  calculateSkillOverlap(userSkills: string[], mentorSkills: Skill[]): number {
    if (!userSkills.length || !mentorSkills.length) return 0;

    const userSkillSet = new Set(userSkills.map(s => s.toLowerCase()));
    const mentorSkillSet = new Set(mentorSkills.map(s => s.skillName.toLowerCase()));

    let overlapCount = 0;
    for (const skill of userSkillSet) {
      if (mentorSkillSet.has(skill)) {
        overlapCount++;
      }
    }

    return overlapCount / Math.max(userSkills.length, mentorSkillSet.size);
  }

  calculateLevelBonus(mentorLevel: string, requestedLevel: string): number {
    const levels = ['beginner', 'intermediate', 'expert'];
    const mentorIdx = levels.indexOf(mentorLevel);
    const requestedIdx = levels.indexOf(requestedLevel);

    if (mentorIdx >= requestedIdx) return 0.2;
    return 0;
  }

  async findMatches(request: MatchRequest): Promise<MatchResult[]> {
    const { menteeId, preferredSkills, timeRange } = request;

    const mentee = await this.getUserById(menteeId);
    if (!mentee) throw new Error('Mentee not found');

    const allUsers = await db.scan('type = :type', { ':type': 'user' });
    const mentors = allUsers.filter((u: any) =>
      u.userId !== menteeId &&
      u.skills &&
      u.skills.length > 0
    );

    const matches: UserWithScore[] = [];

    for (const mentor of mentors) {
      const mentorSkills = mentor.skills || [];
      const skillOverlap = this.calculateSkillOverlap(preferredSkills, mentorSkills);

      if (skillOverlap === 0) continue;

      const mentorAvailability = await this.getMentorAvailability(mentor.userId, timeRange);

      if (mentorAvailability.length === 0) continue;

      let score = skillOverlap * 0.7;

      for (const avail of mentorAvailability) {
        const startTime = new Date(avail.startTime);
        const endTime = new Date(avail.endTime);
        const rangeStart = new Date(timeRange.start);
        const rangeEnd = new Date(timeRange.end);

        if (startTime >= rangeStart && endTime <= rangeEnd) {
          score += 0.3;
          break;
        }
      }

      const levelBonus = mentorSkills.reduce((acc: number, skill: any) => {
        const preferredSkill = preferredSkills.find(s =>
          skill.skillName.toLowerCase() === s.toLowerCase()
        );
        if (preferredSkill) {
          return acc + this.calculateLevelBonus(skill.level, 'intermediate');
        }
        return acc;
      }, 0);

      score += levelBonus * 0.1;

      matches.push({
        ...mentor,
        matchScore: Math.min(score, 1),
        availableSlots: mentorAvailability
      });
    }

    matches.sort((a, b) => b.matchScore - a.matchScore);

    return matches.slice(0, 10).map(match => ({
      mentorId: match.userId,
      mentorName: match.profile?.name || 'Unknown',
      availableSlots: match.availableSlots.slice(0, 5).map(slot => ({
        slotId: slot.slotId,
        startTime: slot.startTime,
        endTime: slot.endTime
      })),
      matchScore: Math.round(match.matchScore * 100) / 100
    }));
  }

  async getMentorAvailability(mentorId: string, timeRange: { start: string; end: string }): Promise<Availability[]> {
    const cacheKey = cacheKeys.userAvailability(mentorId);
    const cached = await cache.get<Availability[]>(cacheKey);

    if (cached) {
      return cached.filter(slot => {
        const slotStart = new Date(slot.startTime);
        const rangeStart = new Date(timeRange.start);
        const rangeEnd = new Date(timeRange.end);
        return slotStart >= rangeStart && slotStart <= rangeEnd;
      });
    }

    const slots = await db.query({
      pk: `user#${mentorId}`,
      skPrefix: 'avail#'
    });

    const filteredSlots = slots.filter((slot: any) => {
      const slotStart = new Date(slot.startTime);
      const rangeStart = new Date(timeRange.start);
      const rangeEnd = new Date(timeRange.end);
      return slotStart >= rangeStart && slotStart <= rangeEnd;
    });

    if (filteredSlots.length > 0) {
      await cache.set(cacheKey, filteredSlots, 300);
    }

    return filteredSlots;
  }

  async addAvailability(
    userId: string,
    startTime: string,
    endTime: string,
    recurring: boolean = false,
    dayOfWeek?: number
  ): Promise<Availability> {
    const slotId = uuidv4();
    const now = new Date().toISOString();

    const availability: Availability = {
      pk: `user#${userId}`,
      sk: `avail#${slotId}`,
      type: 'availability',
      userId,
      slotId,
      startTime,
      endTime,
      recurring,
      dayOfWeek,
      createdAt: now
    };

    await db.putItem(availability);

    await cache.del(cacheKeys.userAvailability(userId));

    return availability;
  }

  async getUserAvailability(userId: string): Promise<Availability[]> {
    const slots = await db.query({
      pk: `user#${userId}`,
      skPrefix: 'avail#'
    });

    return slots.sort((a: any, b: any) =>
      new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }

  async removeAvailability(userId: string, slotId: string): Promise<void> {
    await db.deleteItem(`user#${userId}`, `avail#${slotId}`);
    await cache.del(cacheKeys.userAvailability(userId));
  }

  async isSlotAvailable(mentorId: string, slotId: string): Promise<boolean> {
    const existingSessions = await db.query({
      pk: 'SESSIONS'
    });

    const slot = await db.getItem(`user#${mentorId}`, `avail#${slotId}`);
    if (!slot) return false;

    const slotStart = new Date(slot.startTime);

    return !existingSessions.some((session: any) =>
      session.meta?.mentorId === mentorId &&
      session.meta?.status !== 'canceled' &&
      new Date(session.meta.startTime).getTime() === slotStart.getTime()
    );
  }

  private async getUserById(userId: string): Promise<User | null> {
    const user = await db.getItem(`user#${userId}`, 'profile');
    return user || null;
  }
}

export const matchingService = new MatchingService();
