import React, { useEffect, useState, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { sessionApi, matchApi, authApi } from '../services/api';
import { useAppSelector } from '../hooks/useStore';
import { Session, Availability } from '../types';

const CalendarPage: React.FC = () => {
  const calendarRef = useRef<FullCalendar>(null);
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [showAddSlotModal, setShowAddSlotModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);

  const [newSlot, setNewSlot] = useState({
    date: '',
    startTime: '',
    endTime: '',
    recurring: false
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [sessionsRes, availRes] = await Promise.all([
        sessionApi.getSessions(),
        matchApi.getAvailability()
      ]);

      if (sessionsRes.data.success) {
        setSessions(sessionsRes.data.data.sessions || []);
      }

      if (availRes.data.success) {
        setAvailability(availRes.data.data.availability || []);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDateClick = (info: any) => {
    setSelectedDate(new Date(info.dateStr));
    setNewSlot({
      ...newSlot,
      date: info.dateStr
    });
    setShowAddSlotModal(true);
  };

  const handleEventClick = (info: any) => {
    const sessionId = info.event.id;
    if (sessionId.startsWith('session-')) {
      navigate(`/session/${sessionId.replace('session-', '')}`);
    }
  };

  const handleAddSlot = async () => {
    if (!newSlot.date || !newSlot.startTime || !newSlot.endTime) {
      toast.error('Please fill in all fields');
      return;
    }

    const startTime = new Date(`${newSlot.date}T${newSlot.startTime}`);
    const endTime = new Date(`${newSlot.date}T${newSlot.endTime}`);

    if (endTime <= startTime) {
      toast.error('End time must be after start time');
      return;
    }

    try {
      await matchApi.addAvailability(
        startTime.toISOString(),
        endTime.toISOString(),
        newSlot.recurring
      );
      toast.success('Availability slot added!');
      setShowAddSlotModal(false);
      loadData();
      setNewSlot({ date: '', startTime: '', endTime: '', recurring: false });
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add slot');
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    try {
      await matchApi.removeAvailability(slotId);
      toast.success('Slot removed');
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to remove slot');
    }
  };

  const events = [
    ...sessions.map(session => ({
      id: `session-${session.sessionId}`,
      title: session.meta.status === 'completed'
        ? `Completed: ${session.meta.mentorId === user?.userId ? session.meta.menteeName : session.meta.mentorName}`
        : session.meta.status === 'canceled'
        ? `Canceled: ${session.meta.mentorId === user?.userId ? session.meta.menteeName : session.meta.mentorName}`
        : `Session: ${session.meta.mentorId === user?.userId ? session.meta.menteeName : session.meta.mentorName}`,
      start: session.meta.startTime,
      end: session.meta.endTime,
      color: session.meta.status === 'completed' ? '#10b981'
        : session.meta.status === 'canceled' ? '#ef4444'
        : session.meta.status === 'active' ? '#3b82f6'
        : '#8b5cf6'
    })),
    ...availability.map(slot => ({
      id: `avail-${slot.slotId}`,
      title: 'Available',
      start: slot.startTime,
      end: slot.endTime,
      color: '#22c55e',
      display: 'background'
    }))
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading calendar...</p>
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
              <Link to="/calendar" className="text-primary-600 px-3 py-2 font-medium">Calendar</Link>
              <Link to="/leaderboard" className="text-gray-600 hover:text-primary-600 px-3 py-2">Leaderboard</Link>
              <Link to="/profile" className="text-gray-600 hover:text-primary-600 px-3 py-2">Profile</Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Calendar</h1>
          <button
            onClick={() => setShowAddSlotModal(true)}
            className="btn-primary"
          >
            Add Availability Slot
          </button>
        </div>

        <div className="card">
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="timeGridWeek"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay'
            }}
            events={events}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            height="auto"
            slotDuration="00:15:00"
            slotMinTime="06:00:00"
            slotMaxTime="22:00:00"
            allDaySlot={false}
          />
        </div>

        <div className="mt-8 card">
          <h2 className="text-xl font-semibold mb-4">Your Availability Slots</h2>
          {availability.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No availability slots set</p>
          ) : (
            <div className="space-y-2">
              {availability.map(slot => (
                <div
                  key={slot.slotId}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium">
                      {new Date(slot.startTime).toLocaleDateString()} at{' '}
                      {new Date(slot.startTime).toLocaleTimeString()} -{' '}
                      {new Date(slot.endTime).toLocaleTimeString()}
                    </p>
                    {slot.recurring && (
                      <span className="badge badge-secondary">Recurring</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteSlot(slot.slotId)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {showAddSlotModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full m-4">
            <h3 className="text-xl font-semibold mb-4">Add Availability Slot</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={newSlot.date}
                  onChange={(e) => setNewSlot({ ...newSlot, date: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={newSlot.startTime}
                    onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={newSlot.endTime}
                    onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="recurring"
                  checked={newSlot.recurring}
                  onChange={(e) => setNewSlot({ ...newSlot, recurring: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="recurring" className="text-sm text-gray-700">
                  Recurring weekly
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowAddSlotModal(false)}
                className="btn-outline"
              >
                Cancel
              </button>
              <button onClick={handleAddSlot} className="btn-primary">
                Add Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
