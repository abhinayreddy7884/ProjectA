import React, { useState, useEffect } from 'react';
import { profileAPI } from '../api';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentSessionTime, setCurrentSessionTime] = useState(0);

  // Helper function to get default profile picture based on gender
  const getDefaultProfilePicture = (gender) => {
    const defaultImages = {
      'male': 'https://ui-avatars.com/api/?name=Male+User&background=4A90E2&color=fff&size=300&bold=true&format=svg',
      'female': 'https://ui-avatars.com/api/?name=Female+User&background=E91E63&color=fff&size=300&bold=true&format=svg',
      'non-binary': 'https://ui-avatars.com/api/?name=User&background=9C27B0&color=fff&size=300&bold=true&format=svg'
    };
    return defaultImages[gender] || 'https://ui-avatars.com/api/?name=User&background=718096&color=fff&size=300&bold=true&format=svg';
  };

  // Format seconds to readable time
  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  useEffect(() => {
    fetchProfile();
    
    // Update current session time every second
    const interval = setInterval(() => {
      const loginTime = localStorage.getItem('loginTime');
      if (loginTime) {
        const elapsed = Math.floor((Date.now() - parseInt(loginTime)) / 1000);
        setCurrentSessionTime(elapsed);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const fetchProfile = async () => {
    try {
      console.log('Fetching profile...'); // Debug log
      const response = await profileAPI.getProfile();
      console.log('Profile received:', response.data.profile); // Debug log
      setProfile(response.data.profile);
      setFormData(response.data.profile);
      setLoading(false);
    } catch (err) {
      console.error('Profile fetch error:', err); // Debug log
      setError(err.response?.data?.error || 'Failed to load profile');
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Check if user is a guest
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.isGuest) {
      setError('Guest users cannot edit profiles. Please register for full access.');
      setEditing(false);
      return;
    }

    try {
      const response = await profileAPI.updateProfile(formData);
      setProfile(response.data.profile);
      setEditing(false);
      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile');
    }
  };

  if (loading) return <div className="loading">Loading profile...</div>;

  return (
    <div className="container">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2>My Profile</h2>
          <button 
            className="btn btn-secondary" 
            onClick={() => setEditing(!editing)}
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        {editing ? (
          <form onSubmit={handleUpdate}>
            <input
              type="text"
              className="input"
              placeholder="Name"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />

            <input
              type="number"
              className="input"
              placeholder="Age"
              value={formData.age || ''}
              onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) })}
            />

            <textarea
              className="input"
              placeholder="Bio"
              value={formData.bio || ''}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows="4"
            />

            <input
              type="text"
              className="input"
              placeholder="Location"
              value={formData.location || ''}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            />

            <input
              type="url"
              className="input"
              placeholder="Profile Picture URL"
              value={formData.profile_picture || ''}
              onChange={(e) => setFormData({ ...formData, profile_picture: e.target.value })}
            />

            <button type="submit" className="btn btn-primary">
              Save Changes
            </button>
          </form>
        ) : (
          <div className="profile-card">
            <img 
              src={profile?.profile_picture || getDefaultProfilePicture(profile?.gender)} 
              alt={`Your profile picture - ${profile?.name}, ${profile?.age} year old ${profile?.gender} from ${profile?.location || 'unknown location'}`}
              className="profile-image"
            />
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '24px', marginBottom: '8px' }}>{profile?.name}, {profile?.age}</h3>
              <p style={{ color: '#718096', marginBottom: '16px', fontSize: '16px' }}>
                <span style={{ 
                  background: 'linear-gradient(135deg, #4A90E2, #E91E63)',
                  padding: '4px 12px',
                  borderRadius: '16px',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '600'
                }}>
                  {profile?.gender}
                </span>
              </p>
              
              {profile?.bio && (
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ color: '#4A90E2', fontSize: '16px', marginBottom: '8px' }}>About Me</h4>
                  <p style={{ color: '#4a5568', lineHeight: '1.6' }}>{profile?.bio}</p>
                </div>
              )}

              {/* Character & Safety Profile */}
              {profile?.character_bio && (
                <div style={{ 
                  marginBottom: '16px',
                  padding: '16px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(74, 144, 226, 0.05))',
                  borderRadius: '12px',
                  border: '2px solid rgba(16, 185, 129, 0.2)'
                }}>
                  <h4 style={{ 
                    color: '#10B981', 
                    fontSize: '16px', 
                    marginBottom: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span>🛡️</span>
                    Character & Safety Profile
                  </h4>
                  <p style={{ color: '#4a5568', lineHeight: '1.6', marginBottom: '12px' }}>
                    {profile.character_bio}
                  </p>
                  
                  {/* Character Badges */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                    {profile?.relationship_goal && (
                      <span style={{
                        background: '#DCFCE7',
                        color: '#166534',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        🎯 {profile.relationship_goal === 'serious' ? 'Serious' : 
                             profile.relationship_goal === 'dating' ? 'Dating' :
                             profile.relationship_goal === 'friends' ? 'Friends' : 'Exploring'}
                      </span>
                    )}
                    {profile?.respect_commitment === 'yes' && (
                      <span style={{
                        background: '#DBEAFE',
                        color: '#1E40AF',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        ✓ Respectful
                      </span>
                    )}
                    {profile?.identity_verification_willing === 'yes' && (
                      <span style={{
                        background: '#FEF3C7',
                        color: '#92400E',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        🔐 Verify Ready
                      </span>
                    )}
                  </div>
                </div>
              )}

              {profile?.interests && Array.isArray(profile.interests) && profile.interests.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ color: '#4A90E2', fontSize: '16px', marginBottom: '8px' }}>Interests</h4>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {profile.interests.map((interest, idx) => (
                      <span 
                        key={idx}
                        style={{
                          background: 'linear-gradient(135deg, #E3F2FD, #FCE4EC)',
                          padding: '6px 14px',
                          borderRadius: '16px',
                          fontSize: '14px',
                          color: '#4A90E2',
                          fontWeight: '600',
                          border: '1px solid rgba(74, 144, 226, 0.2)'
                        }}
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              <div style={{ marginTop: '16px' }}>
                <p style={{ color: '#718096', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '18px' }}>📍</span>
                  <span style={{ fontWeight: '500' }}>{profile?.location || 'Location not set'}</span>
                </p>
                <p style={{ color: '#718096', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '18px' }}>📧</span>
                  <span>{profile?.email}</span>
                </p>
              </div>

              {/* Session Time Display */}
              <div style={{ 
                marginTop: '20px', 
                padding: '16px', 
                background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))',
                borderRadius: '12px',
                border: '2px solid rgba(74, 144, 226, 0.2)'
              }}>
                <h4 style={{ color: '#4A90E2', fontSize: '16px', marginBottom: '12px', fontWeight: '600' }}>
                  ⏱️ Session Information
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <p style={{ fontSize: '14px', color: '#4a5568' }}>
                    <strong>Current Session:</strong> {formatTime(currentSessionTime)}
                  </p>
                  <p style={{ fontSize: '14px', color: '#4a5568' }}>
                    <strong>Total Time:</strong> {formatTime((profile?.total_session_time || 0) + currentSessionTime)}
                  </p>
                  {profile?.last_login && (
                    <p style={{ fontSize: '14px', color: '#4a5568' }}>
                      <strong>Last Login:</strong> {new Date(profile.last_login).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
