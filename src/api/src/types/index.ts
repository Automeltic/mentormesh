export interface User {
  pk: string;
  sk: string;
  type: 'user';
  userId: string;
  profile: {
    name: string;
    email: string;
    bio: string;
    careerAspirations: string;
    avatarUrl?: string;
  };
  skills: Skill[];
  createdAt: string;
  updatedAt: string;
}

export interface Skill {
  skillId: string;
  skillName: string;
  level: 'beginner' | 'intermediate' | 'expert';
}

export interface Availability {
  pk: string;
  sk: string;
  type: 'availability';
  userId: string;
  slotId: string;
  startTime: string;
  endTime: string;
  recurring: boolean;
  dayOfWeek?: number;
  createdAt: string;
}

export interface Session {
  pk: string;
  sk: string;
  type: 'session';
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
  updatedAt: string;
}

export type SessionStatus = 'scheduled' | 'active' | 'completed' | 'canceled' | 'rescheduled';

export interface Feedback {
  pk: string;
  sk: string;
  type: 'feedback';
  sessionId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Streak {
  pk: string;
  sk: string;
  type: 'streak';
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastSessionDate: string;
  totalSessions: number;
  updatedAt: string;
}

export interface AINudge {
  pk: string;
  sk: string;
  type: 'nudge';
  nudgeId: string;
  sessionId: string;
  userId: string;
  nudgeType: 'starter' | 'resource' | 'checkpoint';
  content: string;
  generatedAt: string;
}

export interface MatchRequest {
  menteeId: string;
  preferredSkills: string[];
  timeRange: {
    start: string;
    end: string;
  };
}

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

export interface LeaderboardEntry {
  userId: string;
  name: string;
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthPayload {
  userId: string;
  email: string;
  name: string;
}
