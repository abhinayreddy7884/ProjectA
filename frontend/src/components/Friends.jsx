import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { friendsAPI, messagesAPI } from '../api';

export default function Friends() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('received'); // received, friends, sent
  const [friends, setFriends] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Helper function to get default profile picture based on gender
  const getDefaultProfilePicture = (gender) => {
    const defaultImages = {
      'male': 'https://ui-avatars.com/api/?name=Male+User&background=4A90E2&color=fff&size=300&bold=true&format=svg',
      'female': 'https://ui-avatars.com/api/?name=Female+User&background=E91E63&color=fff&size=300&bold=true&format=svg',
      'non-binary': 'https://ui-avatars.com/api/?name=User&background=9C27B0&color=fff&size=300&bold=true&format=svg'
    };
    return defaultImages[gender] || 'https://ui-avatars.com/api/?name=User&background=718096&color=fff&size=300&bold=true&format=svg';
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'friends') {
        const response = await friendsAPI.getFriends();
        setFriends(response.data.friends);
      } else if (activeTab === 'received') {
        const response = await friendsAPI.getReceivedRequests();
        setReceivedRequests(response.data.requests);
      } else if (activeTab === 'sent') {
        const response = await friendsAPI.getSentRequests();
        setSentRequests(response.data.requests);
      }
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load data');
      setLoading(false);
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await friendsAPI.acceptRequest(requestId);
      alert('Friend request accepted!');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to accept request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await friendsAPI.rejectRequest(requestId);
      alert('Friend request rejected');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject request');
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await friendsAPI.cancelRequest(requestId);
      alert('Friend request cancelled');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to cancel request');
    }
  };

  const handleRemoveFriend = async (friendId, name) => {
    if (window.confirm(`Remove ${name} from your friends?`)) {
      try {
        await friendsAPI.removeFriend(friendId);
        alert('Friend removed');
        fetchData();
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to remove friend');
      }
    }
  };

  const handleMessageFriend = async (friendId) => {
    try {
      console.log('Opening conversation with friend:', friendId);
      // Get or create conversation
      const response = await messagesAPI.getOrCreateConversation(friendId);
      console.log('Conversation created/retrieved:', response.data);
      // Navigate to messages page with conversation ID
      navigate('/messages', { state: { conversationId: response.data.conversation.id } });
    } catch (err) {
      console.error('Failed to open conversation:', err);
      console.error('Error details:', err.response?.data);
      alert(`Failed to open conversation: ${err.response?.data?.error || err.message}`);
    }
  };

  return (
    <div className="container">
      <h2 style={{ 
        background: 'linear-gradient(135deg, #4A90E2, #E91E63)', 
        WebkitBackgroundClip: 'text', 
        WebkitTextFillColor: 'transparent', 
        backgroundClip: 'text', 
        marginBottom: '20px', 
        fontWeight: '700', 
        fontSize: '28px' 
      }}>
        👥 Friends
      </h2>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setActiveTab('received')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: activeTab === 'received' ? '2px solid #10B981' : '1px solid #e2e8f0',
            background: activeTab === 'received' ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.05))' : 'white',
            color: activeTab === 'received' ? '#10B981' : '#4a5568',
            fontWeight: activeTab === 'received' ? '600' : '500',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          📥 Friend Requests ({receivedRequests.length})
        </button>

        <button
          onClick={() => setActiveTab('friends')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: activeTab === 'friends' ? '2px solid #4A90E2' : '1px solid #e2e8f0',
            background: activeTab === 'friends' ? 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(74, 144, 226, 0.05))' : 'white',
            color: activeTab === 'friends' ? '#4A90E2' : '#4a5568',
            fontWeight: activeTab === 'friends' ? '600' : '500',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          👥 My Friends ({friends.length})
        </button>

        <button
          onClick={() => setActiveTab('sent')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: activeTab === 'sent' ? '2px solid #9C27B0' : '1px solid #e2e8f0',
            background: activeTab === 'sent' ? 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(156, 39, 176, 0.05))' : 'white',
            color: activeTab === 'sent' ? '#9C27B0' : '#4a5568',
            fontWeight: activeTab === 'sent' ? '600' : '500',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          📤 Sent Requests ({sentRequests.length})
        </button>
      </div>

      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}

      {!loading && !error && (
        <>
          {/* Received Requests */}
          {activeTab === 'received' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {receivedRequests.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                  <p style={{ color: '#718096', fontSize: '16px' }}>No pending friend requests</p>
                </div>
              ) : (
                receivedRequests.map((request) => (
                  <div key={request.id} className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <img 
                      src={request.profile_picture || getDefaultProfilePicture(request.gender)} 
                      alt={`${request.name}, ${request.age} year old ${request.gender} from ${request.location || 'unknown location'} - friend request`}
                      style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0' }}
                    />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
                        {request.gender === 'male' ? '👨' : request.gender === 'female' ? '👩' : '✨'} {request.name}, {request.age}
                      </h3>
                      <p style={{ fontSize: '14px', color: '#718096', marginBottom: '4px' }}>
                        📍 {request.location || 'Unknown location'}
                      </p>
                      {request.message && (
                        <p style={{ fontSize: '13px', color: '#4a5568', fontStyle: 'italic', marginTop: '8px', background: '#f7fafc', padding: '8px', borderRadius: '6px' }}>
                          💬 "{request.message}"
                        </p>
                      )}
                      <p style={{ fontSize: '12px', color: '#718096', marginTop: '8px' }}>
                        Sent {new Date(request.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn"
                        style={{ padding: '8px 16px', fontSize: '14px', background: '#10B981', color: 'white', fontWeight: '600' }}
                        onClick={() => handleAcceptRequest(request.id)}
                      >
                        ✓ Accept
                      </button>
                      <button 
                        className="btn btn-danger" 
                        style={{ padding: '8px 16px', fontSize: '14px' }}
                        onClick={() => handleRejectRequest(request.id)}
                      >
                        ✕ Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Friends List */}
          {activeTab === 'friends' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {friends.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                  <p style={{ color: '#718096', fontSize: '16px' }}>No friends yet. Start connecting!</p>
                </div>
              ) : (
                friends.map((friend) => (
                  <div key={friend.friend_id} className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <img 
                      src={friend.profile_picture || getDefaultProfilePicture(friend.gender)} 
                      alt={`${friend.name}, ${friend.age} year old ${friend.gender} from ${friend.location || 'unknown location'}`}
                      style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0' }}
                    />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
                        {friend.gender === 'male' ? '👨' : friend.gender === 'female' ? '👩' : '✨'} {friend.name}, {friend.age}
                      </h3>
                      <p style={{ fontSize: '14px', color: '#718096', marginBottom: '4px' }}>
                        📍 {friend.location || 'Unknown location'}
                      </p>
                      <p style={{ fontSize: '12px', color: '#9C27B0' }}>
                        Friends since {new Date(friend.friends_since).toLocaleDateString()}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn btn-primary" 
                        style={{ padding: '8px 16px', fontSize: '14px' }}
                        onClick={() => handleMessageFriend(friend.friend_id)}
                      >
                        💬 Message
                      </button>
                      <button 
                        className="btn btn-danger" 
                        style={{ padding: '8px 16px', fontSize: '14px' }}
                        onClick={() => handleRemoveFriend(friend.friend_id, friend.name)}
                      >
                        🚫 Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Sent Requests */}
          {activeTab === 'sent' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {sentRequests.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                  <p style={{ color: '#718096', fontSize: '16px' }}>No pending sent requests</p>
                </div>
              ) : (
                sentRequests.map((request) => (
                  <div key={request.id} className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <img 
                      src={request.profile_picture || getDefaultProfilePicture(request.gender)} 
                      alt={`${request.name}, ${request.age} year old ${request.gender} from ${request.location || 'unknown location'} - pending friend request`}
                      style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0' }}
                    />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
                        {request.gender === 'male' ? '👨' : request.gender === 'female' ? '👩' : '✨'} {request.name}, {request.age}
                      </h3>
                      <p style={{ fontSize: '14px', color: '#718096', marginBottom: '4px' }}>
                        📍 {request.location || 'Unknown location'}
                      </p>
                      <p style={{ fontSize: '12px', color: '#718096', marginTop: '8px' }}>
                        ⏳ Pending • Sent {new Date(request.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button 
                      className="btn btn-danger" 
                      style={{ padding: '8px 16px', fontSize: '14px' }}
                      onClick={() => handleCancelRequest(request.id)}
                    >
                      ✕ Cancel
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
