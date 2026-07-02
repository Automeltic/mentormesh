import { db } from './database';
import { cache, cacheKeys } from './cache';
import { Streak, LeaderboardEntry } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class StreakService {
  async getStreak(userId: string): Promise<Streak> {
    const cached = await cache.get<Streak>(cacheKeys.userStreak(userId));
    if (cached) return cached;

    const streak = await db.getItem(`user#${userId}`, 'streak');

    if (!streak) {
      const defaultStreak: Streak = {
        pk: `user#${userId}`,
        sk: 'streak',
        type: 'streak',
        userId,
        currentStreak: 0,
        longestStreak: 0,
        lastSessionDate: '',
        totalSessions: 0,
        updatedAt: new Date().toISOString()
      };
      await db.putItem(defaultStreak);
      return defaultStreak;
    }

    await cache.set(cacheKeys.userStreak(userId), streak, 300);
    return streak;
  }

  async updateStreakOnSessionComplete(userId: string): Promise<Streak> {
    const streak = await this.getStreak(userId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastSession = streak.lastSessionDate ? new Date(streak.lastSessionDate) : null;
    lastSession?.setHours(0, 0, 0, 0);

    let newCurrentStreak = streak.currentStreak;
    let newLongestStreak = streak.longestStreak;

    if (!lastSession) {
      newCurrentStreak = 1;
    } else {
      const daysDiff = Math.floor((today.getTime() - lastSession.getTime()) / (1000 * 60 * 60 * 24));

      if (daysDiff === 0) {
        // Same day, no streak change
      } else if (daysDiff === 1) {
        newCurrentStreak += 1;
      } else {
        newCurrentStreak = 1;
      }
    }

    if (newCurrentStreak > newLongestStreak) {
      newLongestStreak = newCurrentStreak;
    }

    const updatedStreak: Streak = {
      ...streak,
      currentStreak: newCurrentStreak,
      longestStreak: newLongestStreak,
      lastSessionDate: today.toISOString(),
      totalSessions: streak.totalSessions + 1,
      updatedAt: new Date().toISOString()
    };

    await db.updateItem(`user#${userId}`, 'streak', {
      currentStreak: newCurrentStreak,
      longestStreak: newLongestStreak,
      lastSessionDate: updatedStreak.lastSessionDate,
      totalSessions: updatedStreak.totalSessions,
      updatedAt: updatedStreak.updatedAt
    });

    await cache.del(cacheKeys.userStreak(userId));

    return updatedStreak;
  }

  async checkAndResetStreak(userId: string): Promise<Streak> {
    const streak = await this.getStreak(userId);

    if (!streak.lastSessionDate) return streak;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastSession = new Date(streak.lastSessionDate);
    lastSession.setHours(0, 0, 0, 0);

    const daysDiff = Math.floor((today.getTime() - lastSession.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff > 1) {
      const resetStreak: Streak = {
        ...streak,
        currentStreak: 0,
        updatedAt: new Date().toISOString()
      };

      await db.updateItem(`user#${userId}`, 'streak', {
        currentStreak: 0,
        updatedAt: resetStreak.updatedAt
      });

      await cache.del(cacheKeys.userStreak(userId));
      return resetStreak;
    }

    return streak;
  }

  async getLeaderboard(limit: number = 10): Promise<LeaderboardEntry[]> {
    const allUsers = await db.scan('type = :type', { ':type': 'user' });

    const usersWithStreaks: LeaderboardEntry[] = [];

    for (const user of allUsers) {
      const streak = await db.getItem(`user#${user.userId}`, 'streak');
      if (streak) {
        usersWithStreaks.push({
          userId: user.userId,
          name: user.profile?.name || 'Unknown',
          currentStreak: streak.currentStreak || 0,
          longestStreak: streak.longestStreak || 0,
          totalSessions: streak.totalSessions || 0
        });
      } else {
        usersWithStreaks.push({
          userId: user.userId,
          name: user.profile?.name || 'Unknown',
          currentStreak: 0,
          longestStreak: 0,
          totalSessions: 0
        });
      }
    }

    return usersWithStreaks
      .sort((a, b) => b.currentStreak - a.currentStreak || b.totalSessions - a.totalSessions)
      .slice(0, limit);
  }

  async getStreakMilestones(): Promise<{ streak: number; badge: string; description: string }[]> {
    return [
      { streak: 3, badge: '🔥', description: '3-Day Streak - Getting Started' },
      { streak: 7, badge: '⭐', description: '7-Day Streak - Consistent' },
      { streak: 14, badge: '🌟', description: '14-Day Streak - Dedicated' },
      { streak: 30, badge: '💫', description: '30-Day Streak - Expert' },
      { streak: 60, badge: '✨', description: '60-Day Streak - Master' },
      { streak: 100, badge: '🌈', description: '100-Day Streak - Legend' }
    ];
  }

  async getUserBadges(userId: string): Promise<{ badge: string; description: string; earnedAt: string }[]> {
    const streak = await this.getStreak(userId);
    const milestones = await this.getStreakMilestones();
    const earnedBadges: { badge: string; description: string; earnedAt: string }[] = [];

    for (const milestone of milestones) {
      if (streak.currentStreak >= milestone.streak || streak.longestStreak >= milestone.streak) {
        earnedBadges.push({
          badge: milestone.badge,
          description: milestone.description,
          earnedAt: streak.lastSessionDate || streak.updatedAt
        });
      }
    }

    if (streak.totalSessions >= 10) {
      earnedBadges.push({
        badge: '📚',
        description: '10 Sessions - Bookworm',
        earnedAt: streak.updatedAt
      });
    }

    if (streak.totalSessions >= 50) {
      earnedBadges.push({
        badge: '🏆',
        description: '50 Sessions - Champion',
        earnedAt: streak.updatedAt
      });
    }

    if (streak.totalSessions >= 100) {
      earnedBadges.push({
        badge: '👑',
        description: '100 Sessions - Royal Mentor',
        earnedAt: streak.updatedAt
      });
    }

    return earnedBadges;
  }
}

export const streakService = new StreakService();
