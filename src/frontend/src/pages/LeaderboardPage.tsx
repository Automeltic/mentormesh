import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { leaderboardApi, streakApi } from '../services/api';
import { LeaderboardEntry } from '../types';

const LeaderboardPage: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [milestones, setMilestones] = useState<{ streak: number; badge: string; description: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [leaderboardRes, milestonesRes] = await Promise.all([
        leaderboardApi.getLeaderboard(20),
        streakApi.getMilestones()
      ]);

      if (leaderboardRes.data.success) {
        setLeaderboard(leaderboardRes.data.data.leaderboard || []);
      }

      if (milestonesRes.data.success) {
        setMilestones(milestonesRes.data.data.milestones || []);
      }
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading leaderboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/dashboard" className="text-2xl font-bold text-primary-600">MentorMesh</Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/dashboard" className="text-gray-600 hover:text-primary-600 px-3 py-2">Dashboard</Link>
              <Link to="/calendar" className="text-gray-600 hover:text-primary-600 px-3 py-2">Calendar</Link>
              <Link to="/leaderboard" className="text-primary-600 px-3 py-2 font-medium">Leaderboard</Link>
              <Link to="/profile" className="text-gray-600 hover:text-primary-600 px-3 py-2">Profile</Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Leaderboard</h1>

        <div className="card mb-8">
          <h2 className="text-xl font-semibold mb-4">Top Mentors</h2>

          {leaderboard.length === 0 ? (
            <p className="text-center text-gray-500 py-8">
              No mentors on the leaderboard yet. Be the first!
            </p>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((entry, index) => (
                <div
                  key={entry.userId}
                  className={`flex items-center justify-between p-4 rounded-lg ${
                    index === 0 ? 'bg-yellow-50 border-2 border-yellow-400' :
                    index === 1 ? 'bg-gray-50 border-2 border-gray-300' :
                    index === 2 ? 'bg-orange-50 border-2 border-orange-300' :
                    'bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className="text-2xl w-12 text-center">
                      {getRankEmoji(index + 1)}
                    </span>
                    <div>
                      <p className="font-medium text-lg">{entry.name}</p>
                      <p className="text-sm text-gray-500">
                        {entry.totalSessions} total sessions
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary-600">
                      {entry.currentStreak}
                    </p>
                    <p className="text-sm text-gray-500">day streak</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Streak Milestones</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {milestones.map((milestone) => (
              <div
                key={milestone.streak}
                className="p-4 bg-gradient-to-br from-purple-50 to-primary-50 rounded-lg text-center"
              >
                <p className="text-3xl mb-2">{milestone.badge}</p>
                <p className="font-semibold text-primary-700">{milestone.streak} Days</p>
                <p className="text-sm text-gray-600 mt-1">{milestone.description}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default LeaderboardPage;
