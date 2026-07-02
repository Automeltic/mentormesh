export interface User {
  userId: string;
  name: string;
  email: string;
  bio?: string;
  careerAspirations?: string;
  skills?: Skill[];
  avatarUrl?: string;
  createdAt?: string;
}

export interface Skill {
  skillId: string;
  skillName: string;
  level: 'beginner' | 'intermediate' | 'expert';
}

export interface Availability {
  slotId: string;
  startTime: string;
  endTime: string;
  recurring: boolean;
  dayOfWeek?: number;
}

export interface Session {
  sessionId: string;
  meta: {
    mentorId: string;
    mentorName: string;
    menteeId: string;
    menteeName: string;
    startTime: string;
    endTime: string;
    status: SessionStatus;
  };
  createdAt: string;
  updatedAt?: string;
}

export type SessionStatus = 'scheduled' | 'active' | 'completed' | 'canceled' | 'rescheduled';

export interface MatchResult {
  mentorId: string;
  mentorName: string;
  availableSlots: {
    slotId: string;
    startTime: string;
    endTime: string;
  }[];
  matchScore: number;
}

export interface Streak {
  currentStreak: number;
  longestStreak: number;
  lastSessionDate: string;
  totalSessions: number;
}

export interface Badge {
  badge: string;
  description: string;
  earnedAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
}

export interface Feedback {
  feedbackId: string;
  sessionId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface AINudge {
  nudgeId: string;
  sessionId: string;
  userId: string;
  nudgeType: 'starter' | 'resource' | 'checkpoint';
  content: string;
  generatedAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
