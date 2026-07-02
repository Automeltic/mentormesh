import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authApi } from '../services/api';
import { useAppDispatch, useAppSelector } from '../hooks/useStore';
import { updateUser } from '../store/authSlice';

const ProfilePage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [careerAspirations, setCareerAspirations] = useState(user?.careerAspirations || '');
  const [skills, setSkills] = useState(user?.skills || []);
  const [newSkill, setNewSkill] = useState({ name: '', level: 'beginner' as const });
  const [loading, setLoading] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await authApi.updateProfile({ name, bio, careerAspirations });
      if (response.data.success) {
        dispatch(updateUser(response.data.data));
        toast.success('Profile updated!');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = async () => {
    if (!newSkill.name.trim()) {
      toast.error('Please enter a skill name');
      return;
    }

    try {
      const response = await authApi.addSkill(newSkill.name.trim(), newSkill.level);
      if (response.data.success) {
        setSkills(response.data.data.skills || []);
        setNewSkill({ name: '', level: 'beginner' });
        toast.success('Skill added!');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add skill');
    }
  };

  const handleRemoveSkill = async (skillId: string) => {
    try {
      const response = await authApi.removeSkill(skillId);
      if (response.data.success) {
        setSkills(response.data.data.skills || []);
        toast.success('Skill removed');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to remove skill');
    }
  };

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
              <Link to="/leaderboard" className="text-gray-600 hover:text-primary-600 px-3 py-2">Leaderboard</Link>
              <Link to="/profile" className="text-primary-600 px-3 py-2 font-medium">Profile</Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Profile Settings</h1>

        <div className="card mb-8">
          <h2 className="text-xl font-semibold mb-6">Personal Information</h2>

          <form onSubmit={handleUpdateProfile} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="input-field bg-gray-100 cursor-not-allowed"
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="input-field h-24 resize-none"
                placeholder="Tell others about yourself..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Career Aspirations</label>
              <textarea
                value={careerAspirations}
                onChange={(e) => setCareerAspirations(e.target.value)}
                className="input-field h-24 resize-none"
                placeholder="Where do you see yourself in 5 years?"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold mb-6">Your Skills</h2>

          <div className="mb-6">
            <div className="flex flex-wrap gap-2 mb-4">
              {skills.map((skill: any) => (
                <span
                  key={skill.skillId}
                  className="badge badge-primary flex items-center gap-2"
                >
                  {skill.skillName} ({skill.level})
                  <button
                    onClick={() => handleRemoveSkill(skill.skillId)}
                    className="hover:text-red-600"
                  >
                    ×
                  </button>
                </span>
              ))}
              {skills.length === 0 && (
                <p className="text-gray-500 text-sm">No skills added yet</p>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill.name}
                onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                placeholder="Add a skill (e.g., React, Python)"
                className="input-field flex-1"
              />
              <select
                value={newSkill.level}
                onChange={(e) => setNewSkill({ ...newSkill, level: e.target.value as any })}
                className="input-field w-40"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="expert">Expert</option>
              </select>
              <button onClick={handleAddSkill} className="btn-secondary">
                Add
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
