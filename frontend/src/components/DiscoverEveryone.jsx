import React, { useState, useEffect } from 'react';

export default function DiscoverEveryone() {
  const [profiles, setProfiles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEveryoneProfiles();
  }, []);

  const fetchEveryoneProfiles = async () => {
    setLoading(true);
    try {
      // Mock data - replace with actual API call
      const mockProfiles = [
        {
          id: 1,
          name: 'Alex',
          age: 24,
          community_type: 'young_professional',
          occupation: 'Software Engineer',
          location: 'San Francisco',
          bio: 'Love hiking and coffee ☕',
          profile_picture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400'
        },
        {
          id: 2,
          name: 'Sarah',
          age: 22,
          community_type: 'college_student',
          university: 'Stanford',
          location: 'Palo Alto',
          bio: 'CS major, love to travel 🌍',
          profile_picture: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400'
        },
        {
          id: 3,
          name: 'Mike',
          age: 28,
          community_type: 'alumni',
          university: 'MIT',
          occupation: 'Product Manager',
          location: 'Boston',
          bio: 'MIT grad, foodie, gym enthusiast 💪',
          profile_picture: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400'
        }
      ];
      setProfiles(mockProfiles);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching profiles:', error);
      setLoading(false);
    }
  };

  const handleLike = () => {
    console.log('Liked:', profiles[currentIndex]?.name);
    nextProfile();
  };

  const handlePass = () => {
    console.log('Passed:', profiles[currentIndex]?.name);
    nextProfile();
  };

  const nextProfile = () => {
    if (currentIndex < profiles.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Fetch more profiles or show "no more profiles" message
      setCurrentIndex(0);
      fetchEveryoneProfiles();
    }
  };

  const getCommunityBadge = (communityType) => {
    const badges = {
      college_student: { icon: '🎓', label: 'Student', color: '#667eea' },
      young_professional: { icon: '💼', label: 'Professional', color: '#4A90E2' },
      alumni: { icon: '🎯', label: 'Alumni', color: '#764ba2' },
      general: { icon: '👤', label: 'Member', color: '#718096' }
    };
    return badges[communityType] || badges.general;
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Finding amazing people from all communities... 🌍</div>
      </div>
    );
  }

  if (profiles.length === 0) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🌍</div>
          <h2>No more profiles right now</h2>
          <p>Check back soon for more connections!</p>
        </div>
      </div>
    );
  }

  const currentProfile = profiles[currentIndex];
  const badge = getCommunityBadge(currentProfile?.community_type);

  return (
    <div className="container">
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '20px',
        borderRadius: '12px',
        marginBottom: '24px',
        color: 'white',
        textAlign: 'center'
      }}>
        <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '700' }}>
          🌍 Discover Everyone
        </h2>
        <p style={{ margin: '8px 0 0 0', fontSize: '14px', opacity: 0.9 }}>
          Connect with people from all communities
        </p>
      </div>

      {/* Profile Card */}
      <div className="card" style={{ 
        maxWidth: '500px', 
        margin: '0 auto',
        padding: 0,
        overflow: 'hidden'
      }}>
        {/* Profile Image */}
        <div style={{
          width: '100%',
          height: '400px',
          backgroundImage: `url(${currentProfile?.profile_picture})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          position: 'relative'
        }}>
          {/* Community Badge */}
          <div style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: badge.color,
            color: 'white',
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            {badge.icon} {badge.label}
          </div>

          {/* Gradient Overlay */}
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '150px',
            background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)'
          }} />

          {/* Name and Age */}
          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            color: 'white'
          }}>
            <h2 style={{ margin: 0, fontSize: '32px', fontWeight: '700' }}>
              {currentProfile?.name}, {currentProfile?.age}
            </h2>
          </div>
        </div>

        {/* Profile Info */}
        <div style={{ padding: '20px' }}>
          {/* Location */}
          <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>📍</span>
            <span style={{ fontSize: '16px', color: '#4a5568' }}>{currentProfile?.location}</span>
          </div>

          {/* University or Occupation */}
          {currentProfile?.university && (
            <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '18px' }}>🎓</span>
              <span style={{ fontSize: '16px', color: '#4a5568' }}>{currentProfile?.university}</span>
            </div>
          )}

          {currentProfile?.occupation && (
            <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '18px' }}>💼</span>
              <span style={{ fontSize: '16px', color: '#4a5568' }}>{currentProfile?.occupation}</span>
            </div>
          )}

          {/* Bio */}
          {currentProfile?.bio && (
            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: 'rgba(102, 126, 234, 0.05)',
              borderRadius: '8px',
              fontSize: '15px',
              color: '#2d3748',
              lineHeight: '1.5'
            }}>
              {currentProfile?.bio}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          gap: '16px',
          padding: '0 20px 24px 20px',
          justifyContent: 'center'
        }}>
          <button
            onClick={handlePass}
            className="btn"
            style={{
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              background: 'white',
              border: '3px solid #f56565',
              color: '#f56565',
              fontSize: '32px',
              cursor: 'pointer',
              transition: 'all 0.3s',
              boxShadow: '0 4px 12px rgba(245, 101, 101, 0.3)'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'scale(1.1)';
              e.target.style.boxShadow = '0 6px 16px rgba(245, 101, 101, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'scale(1)';
              e.target.style.boxShadow = '0 4px 12px rgba(245, 101, 101, 0.3)';
            }}
          >
            ✕
          </button>

          <button
            onClick={handleLike}
            className="btn"
            style={{
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #48bb78, #38a169)',
              border: 'none',
              color: 'white',
              fontSize: '32px',
              cursor: 'pointer',
              transition: 'all 0.3s',
              boxShadow: '0 4px 12px rgba(72, 187, 120, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'scale(1.1)';
              e.target.style.boxShadow = '0 6px 16px rgba(72, 187, 120, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'scale(1)';
              e.target.style.boxShadow = '0 4px 12px rgba(72, 187, 120, 0.4)';
            }}
          >
            ♥
          </button>
        </div>

        {/* Progress */}
        <div style={{
          textAlign: 'center',
          padding: '0 20px 20px 20px',
          color: '#718096',
          fontSize: '14px'
        }}>
          {currentIndex + 1} / {profiles.length}
        </div>
      </div>

      {/* Info Banner */}
      <div style={{
        maxWidth: '500px',
        margin: '20px auto 0',
        padding: '16px',
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1))',
        borderRadius: '12px',
        textAlign: 'center',
        border: '1px solid rgba(102, 126, 234, 0.2)'
      }}>
        <p style={{ margin: 0, fontSize: '14px', color: '#4a5568' }}>
          💡 Tip: You're seeing people from all communities. Switch to your community page for more focused matches!
        </p>
      </div>
    </div>
  );
}
