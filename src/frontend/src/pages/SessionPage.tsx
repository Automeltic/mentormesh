import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { sessionApi } from '../services/api';
import { useAppSelector } from '../hooks/useStore';
import { Session, AINudge, Feedback } from '../types';

const SessionPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);

  const [session, setSession] = useState<Session | null>(null);
  const [nudges, setNudges] = useState<AINudge[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  useEffect(() => {
    if (sessionId) {
      loadSessionData();
    }
  }, [sessionId]);

  const loadSessionData = async () => {
    if (!sessionId) return;

    try {
      const [sessionRes, nudgesRes, feedbackRes] = await Promise.all([
        sessionApi.getSession(sessionId),
        sessionApi.getNudges(sessionId),
        sessionApi.getFeedback(sessionId)
      ]);

      if (sessionRes.data.success) {
        setSession(sessionRes.data.data.session);
      }

      if (nudgesRes.data.success) {
        setNudges(nudgesRes.data.data.nudges || []);
      }

      if (feedbackRes.data.success) {
        setFeedbacks(feedbackRes.data.data.feedbacks || []);
      }
    } catch (error) {
      console.error('Failed to load session:', error);
      toast.error('Failed to load session');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = async () => {
    if (!sessionId) return;
    setActionLoading(true);

    try {
      const response = await sessionApi.updateSession(sessionId, { action: 'join' });
      if (response.data.success) {
        setSession(response.data.data.session);
        toast.success('You have joined the session!');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to join session');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndSession = async () => {
    if (!sessionId) return;
    setActionLoading(true);

    try {
      const response = await sessionApi.updateSession(sessionId, { action: 'end' });
      if (response.data.success) {
        setSession(response.data.data.session);
        toast.success('Session ended!');
        loadSessionData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to end session');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelSession = async () => {
    if (!sessionId) return;

    if (!confirm('Are you sure you want to cancel this session?')) {
      return;
    }

    setActionLoading(true);

    try {
      const response = await sessionApi.updateSession(sessionId, { action: 'cancel' });
      if (response.data.success) {
        setSession(response.data.data.session);
        toast.success('Session canceled');
        navigate('/dashboard');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to cancel session');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!sessionId) return;
    setActionLoading(true);

    try {
      const response = await sessionApi.submitFeedback(sessionId, feedbackRating, feedbackComment);
      if (response.data.success) {
        toast.success('Feedback submitted!');
        setShowFeedbackModal(false);
        loadSessionData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to submit feedback');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading session...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Session not found</p>
          <Link to="/dashboard" className="btn-primary">Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  const isMentor = session.meta.mentorId === user?.userId;
  const partnerName = isMentor ? session.meta.menteeName : session.meta.mentorName;
  const canJoin = session.meta.status === 'scheduled' || session.meta.status === 'rescheduled';
  const canEnd = session.meta.status === 'active';
  const canFeedback = session.meta.status === 'completed';
  const canCancel = session.meta.status === 'scheduled' || session.meta.status === 'rescheduled';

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
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="card mb-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Session with {partnerName}
              </h1>
              <p className="text-gray-500 mt-1">
                {new Date(session.meta.startTime).toLocaleDateString()} at{' '}
                {new Date(session.meta.startTime).toLocaleTimeString()}
              </p>
            </div>
            <span className={`badge ${
              session.meta.status === 'completed' ? 'badge-success' :
              session.meta.status === 'canceled' ? 'bg-red-100 text-red-800' :
              session.meta.status === 'active' ? 'bg-blue-100 text-blue-800' :
              'badge-warning'
            }`}>
              {session.meta.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-500">Mentor</p>
              <p className="font-medium">{session.meta.mentorName}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-500">Mentee</p>
              <p className="font-medium">{session.meta.menteeName}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {canJoin && (
              <button
                onClick={handleJoinSession}
                disabled={actionLoading}
                className="btn-primary"
              >
                {actionLoading ? 'Joining...' : 'Join Session'}
              </button>
            )}

            {canEnd && (
              <button
                onClick={handleEndSession}
                disabled={actionLoading}
                className="btn-primary bg-green-600 hover:bg-green-700"
              >
                {actionLoading ? 'Ending...' : 'End Session'}
              </button>
            )}

            {canCancel && (
              <button
                onClick={handleCancelSession}
                disabled={actionLoading}
                className="btn-outline text-red-600 border-red-600 hover:bg-red-50"
              >
                Cancel Session
              </button>
            )}

            {canFeedback && (
              <button
                onClick={() => setShowFeedbackModal(true)}
                className="btn-secondary"
              >
                Leave Feedback
              </button>
            )}
          </div>
        </div>

        {nudges.length > 0 && (
          <div className="card mb-6">
            <h2 className="text-xl font-semibold mb-4">AI Suggestions</h2>
            <div className="space-y-4">
              {nudges.map((nudge) => (
                <div key={nudge.nudgeId} className="p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-purple-700">
                      {nudge.nudgeType === 'starter' ? '💬' :
                       nudge.nudgeType === 'resource' ? '📚' : '✅'}
                    </span>
                    <span className="text-sm text-purple-600 capitalize">{nudge.nudgeType}</span>
                  </div>
                  <p className="text-gray-700">{nudge.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {feedbacks.length > 0 && (
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Feedback</h2>
            <div className="space-y-4">
              {feedbacks.map((feedback) => (
                <div key={feedback.feedbackId} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-medium">{feedback.userId === user?.userId ? 'You' : 'Partner'}</p>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className={i < feedback.rating ? 'text-yellow-400' : 'text-gray-300'}>
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(feedback.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {feedback.comment && (
                    <p className="text-gray-700 mt-2">{feedback.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {session.meta.status === 'active' && (
          <div className="card mt-6">
            <h2 className="text-xl font-semibold mb-4">Video Session</h2>
            <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center">
              <div className="text-center text-white">
                <p className="text-4xl mb-4">📹</p>
                <p className="text-lg mb-2">Video integration placeholder</p>
                <p className="text-sm text-gray-400">
                  In production, this would show a video call interface
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full m-4">
            <h3 className="text-xl font-semibold mb-4">Leave Feedback</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setFeedbackRating(rating)}
                      className={`text-2xl ${rating <= feedbackRating ? 'text-yellow-400' : 'text-gray-300'}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Comment (optional)</label>
                <textarea
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  className="input-field h-24 resize-none"
                  placeholder="Share your experience..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitFeedback}
                disabled={actionLoading}
                className="btn-primary"
              >
                {actionLoading ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionPage;
