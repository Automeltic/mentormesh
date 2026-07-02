import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (email: string, password: string, name: string) =>
    api.post('/auth/register', { email, password, name }),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data: { name?: string; bio?: string; careerAspirations?: string }) =>
    api.put('/auth/me', data),
  addSkill: (skillName: string, level: 'beginner' | 'intermediate' | 'expert') =>
    api.post('/auth/me/skills', { skillName, level }),
  removeSkill: (skillId: string) => api.delete(`/auth/me/skills/${skillId}`)
};

export const matchApi = {
  findMatches: (preferredSkills: string[], timeRange: { start: string; end: string }) =>
    api.post('/match/request', { preferredSkills, timeRange }),
  addAvailability: (startTime: string, endTime: string, recurring?: boolean, dayOfWeek?: number) =>
    api.post('/match/availability', { startTime, endTime, recurring, dayOfWeek }),
  getAvailability: () => api.get('/match/availability'),
  removeAvailability: (slotId: string) => api.delete(`/match/availability/${slotId}`)
};

export const sessionApi = {
  getSessions: (status?: string) =>
    api.get(status ? `/sessions?status=${status}` : '/sessions'),
  getSession: (sessionId: string) => api.get(`/sessions/${sessionId}`),
  bookSession: (mentorId: string, slotId: string) =>
    api.post('/sessions/book', { mentorId, slotId }),
  updateSession: (sessionId: string, data: { status?: string; action?: string; newSlotId?: string }) =>
    api.patch(`/sessions/${sessionId}`, data),
  submitFeedback: (sessionId: string, rating: number, comment?: string) =>
    api.post(`/sessions/${sessionId}/feedback`, { rating, comment }),
  getFeedback: (sessionId: string) => api.get(`/sessions/${sessionId}/feedback`),
  getNudges: (sessionId: string) => api.get(`/sessions/${sessionId}/nudges`)
};

export const streakApi = {
  getStreak: () => api.get('/streaks/me'),
  getMilestones: () => api.get('/streaks/milestones')
};

export const leaderboardApi = {
  getLeaderboard: (limit?: number) => api.get(`/leaderboard?limit=${limit || 10}`)
};

export const dashboardApi = {
  getUpcomingSessions: () => api.get('/dashboard/sessions/upcoming'),
  getPastSessions: () => api.get('/dashboard/sessions/past'),
  getStats: () => api.get('/dashboard/stats')
};

export default api;
