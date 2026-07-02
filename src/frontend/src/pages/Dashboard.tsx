import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAppDispatch, useAppSelector } from '../hooks/useStore';
import { logout } from '../store/authSlice';
import { setSessions } from '../store/sessionsSlice';
import { setStreak } from '../store/streakSlice';
import { dashboardApi, authApi, streakApi, matchApi, sessionApi } from '../services/api';
import { MatchResult, Session } from '../types';

const Dashboard: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { sessions } = useAppSelector((state) => state.sessions);
  const { streak, badges } = useAppSelector((state) => state.streak);

  const [upcomingSessions, setUpcomingSessions] = useState<Session[]>([]);
  const [stats, setStats] = useState({ totalSessions: 0, currentStreak: 0, upcomingCount: 0 });
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [preferredSkills, setPreferredSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [_, streakRes, sessionsRes, statsRes] = await Promise.all([
        authApi.getMe(),
        streakApi.getStreak(),
        dashboardApi.getUpcomingSessions(),
        dashboardApi.getStats()
      ]);

      if (streakRes.data.success) {
        dispatch(setStreak({
          streak: streakRes.data.data.streak,
          badges: streakRes.data.data.badges || []
        }));
      }

      if (sessionsRes.data.success) {
        setUpcomingSessions(sessionsRes.data.data.sessions || []);
        dispatch(setSessions(sessionsRes.data.data.sessions || []));
      }

      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  const handleAddSkill = () => {
    if (skillInput.trim() && !preferredSkills.includes(skillInput.trim())) {
      setPreferredSkills([...preferredSkills, skillInput.trim()]);
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setPreferredSkills(preferredSkills.filter(s => s !== skill));
  };

  const handleFindMatches = async () => {
    if (preferredSkills.length === 0) {
      toast.error('Please add at least one skill');
      return;
    }

    setLoading(true);
    try {
      const now = new Date();
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      const response = await matchApi.findMatches(preferredSkills, {
        start: now.toISOString(),
        end: nextWeek.toISOString()
      });

      if (response.data.success) {
        setMatchResults(response.data.data.matches || []);
        setShowMatchModal(true);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to find matches');
    } finally {
      setLoading(false);
    }
  };

  const handleBookSession = async (mentorId: string, slotId: string) => {
    try {
      const response = await sessionApi.bookSession(mentorId, slotId);
      if (response.data.success) {
        toast.success('Session booked successfully!');
        setShowMatchModal(false);
        loadDashboardData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to book session');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary-600">MentorMesh</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/calendar" className="text-gray-600 hover:text-primary-600 px-3 py-2 rounded-md">
                Calendar
              </Link>
              <Link to="/leaderboard" className="text-gray-600 hover:text-primary-600 px-3 py-2 rounded-md">
                Leaderboard
              </Link>
              <Link to="/profile" className="text-gray-600 hover:text-primary-600 px-3 py-2 rounded-md">
                Profile
              </Link>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-red-600 px-3 py-2 rounded-md"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name || 'User'}!
          </h2>
          <p className="mt-2 text-gray-600">Continue your mentoring journey</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Current Streak</p>
                <p className="text-3xl font-bold text-primary-600">
                  {stats.currentStreak || streak?.currentStreak || 0}
                </p>
                {stats.currentStreak >= 3 && (
                  <span className="streak-fire text-xl">🔥</span>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <p className="text-sm text-gray-500">Total Sessions</p>
            <p className="text-3xl font-bold text-secondary-600">
              {stats.totalSessions || streak?.totalSessions || 0}
            </p>
          </div>

          <div className="card">
            <p className="text-sm text-gray-500">Upcoming Sessions</p>
            <p className="text-3xl font-bold text-green-600">{stats.upcomingCount || upcomingSessions.length}</p>
          </div>

          <div className="card">
            <p className="text-sm text-gray-500">Your Badges</p>
            <div className="flex gap-1 mt-2">
              {badges.slice(0, 5).map((badge, idx) => (
                <span key={idx} title={badge.description}>{badge.badge}</span>
              ))}
              {badges.length === 0 && <span className="text-gray-400 text-sm">None yet</span>}
            </div>
          </div>
        </div>

        <div className="card mb-8">
          <h3 className="text-xl font-semibold mb-4">Find a Mentor</h3>
          <div className="flex flex-wrap gap-2 mb-4">
            {preferredSkills.map((skill) => (
              <span
                key={skill}
                className="badge badge-primary flex items-center gap-1"
              >
                {skill}
                <button
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:text-red-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
              placeholder="Add a skill (e.g., React, Python)"
              className="input-field flex-1"
            />
            <button onClick={handleAddSkill} className="btn-secondary">
              Add
            </button>
            <button
              onClick={handleFindMatches}
              disabled={loading || preferredSkills.length === 0}
              className="btn-primary"
            >
              {loading ? 'Searching...' : 'Find Matches'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Upcoming Sessions</h3>
            {upcomingSessions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No upcoming sessions</p>
            ) : (
              <div className="space-y-4">
                {upcomingSessions.slice(0, 5).map((session) => (
                  <Link
                    key={session.sessionId}
                    to={`/session/${session.sessionId}`}
                    className="block p-4 border border-gray-200 rounded-lg hover:border-primary-300 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">
                          Session with {session.meta.mentorId === user?.userId ? session.meta.menteeName : session.meta.mentorName}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(session.meta.startTime).toLocaleDateString()} at{' '}
                          {new Date(session.meta.startTime).toLocaleTimeString()}
                        </p>
                      </div>
                      <span className="badge badge-success">{session.meta.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            {upcomingSessions.length > 5 && (
              <Link
                to="/calendar"
                className="block text-center text-primary-600 hover:underline mt-4"
              >
                View all sessions
              </Link>
            )}
          </div>

          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-4">
              <Link
                to="/calendar"
                className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 text-center transition-colors"
              >
                <span className="text-3xl mb-2 block">📅</span>
                <span className="font-medium">View Calendar</span>
              </Link>
              <Link
                to="/profile"
                className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 text-center transition-colors"
              >
                <span className="text-3xl mb-2 block">👤</span>
                <span className="font-medium">Edit Profile</span>
              </Link>
              <Link
                to="/leaderboard"
                className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 text-center transition-colors"
              >
                <span className="text-3xl mb-2 block">🏆</span>
                <span className="font-medium">Leaderboard</span>
              </Link>
              <button
                onClick={() => setShowMatchModal(true)}
                className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 text-center transition-colors"
              >
                <span className="text-3xl mb-2 block">🔍</span>
                <span className="font-medium">Find Mentors</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {showMatchModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 m-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">Matching Mentors</h3>
              <button
                onClick={() => setShowMatchModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {matchResults.length === 0 ? (
              <p className="text-center text-gray-500 py-8">
                No mentors found matching your skills. Try different skills or check back later.
              </p>
            ) : (
              <div className="space-y-4">
                {matchResults.map((match) => (
                  <div
                    key={match.mentorId}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-medium text-lg">{match.mentorName}</p>
                        <p className="text-sm text-gray-500">
                          Match Score: {Math.round(match.matchScore * 100)}%
                        </p>
                      </div>
                    </div>
                    <div className="mb-3">
                      <p className="text-sm text-gray-600 mb-2">Available Slots:</p>
                      {match.availableSlots.slice(0, 3).map((slot) => (
                        <button
                          key={slot.slotId}
                          onClick={() => handleBookSession(match.mentorId, slot.slotId)}
                          className="block w-full text-left p-2 bg-gray-50 rounded hover:bg-primary-50 mb-1"
                        >
                          {new Date(slot.startTime).toLocaleDateString()} at{' '}
                          {new Date(slot.startTime).toLocaleTimeString()}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
