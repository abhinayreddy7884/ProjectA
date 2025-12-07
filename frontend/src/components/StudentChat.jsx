import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import io from 'socket.io-client';

const API_URL = 'http://localhost:5000/api';
let socket;

function StudentChat() {
  const [isVerified, setIsVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [verificationStep, setVerificationStep] = useState('check'); // check, request, confirm
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [isGuest, setIsGuest] = useState(false);
  
  // Chat state
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [stats, setStats] = useState(null);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Check verification status on mount
  useEffect(() => {
    checkVerificationStatus();
  }, []);

  // Check if user is a guest
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setIsGuest(user.is_guest === true || user.isGuest === true);
  }, []);

  // Initialize Socket.IO for chat
  useEffect(() => {
    if (isVerified) {
      const token = localStorage.getItem('token');
      socket = io('http://localhost:5000', {
        auth: { token }
      });

      // Join student chat room
      const user = JSON.parse(localStorage.getItem('user'));
      socket.emit('join_student_chat', { userId: user.id, isVerified: true });

      // Listen for new messages
      socket.on('new_student_message', (message) => {
        setMessages(prev => [...prev, message]);
      });

      // Load messages and stats
      loadMessages();
      loadStats();

      return () => {
        socket.emit('leave_student_chat', { userId: user.id });
        socket.disconnect();
      };
    }
  }, [isVerified]);

  const checkVerificationStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/student/status`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setIsVerified(response.data.isVerified);
      setCollegeName(response.data.collegeName || '');
      setStudentEmail(response.data.studentEmail || '');
      
      if (!response.data.isVerified) {
        setVerificationStep('request');
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error checking verification status:', error);
      setError('Failed to check verification status');
      setLoading(false);
    }
  };

  const handleRequestVerification = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.toLowerCase().endsWith('.edu')) {
      setError('Must be a .edu email address');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/student/verify-request`, 
        { email: email.toLowerCase() },
        { headers: { Authorization: `Bearer ${token}` }}
      );

      setSuccess('Verification code sent to your email!');
      setVerificationStep('confirm');
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to send verification code');
    }
  };

  const handleConfirmCode = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/student/verify-confirm`, 
        { code },
        { headers: { Authorization: `Bearer ${token}` }}
      );

      setSuccess('Student verification successful!');
      setCollegeName(response.data.collegeName);
      setIsVerified(true);
      
      // Update user in localStorage
      const user = JSON.parse(localStorage.getItem('user'));
      user.is_student_verified = true;
      user.college_name = response.data.collegeName;
      localStorage.setItem('user', JSON.stringify(user));
      
    } catch (error) {
      setError(error.response?.data?.error || 'Invalid verification code');
    }
  };

  const loadMessages = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/student/chat/messages?limit=50`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const loadStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/student/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim()) return;

    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/student/chat/message`, 
        { message: newMessage.trim() },
        { headers: { Authorization: `Bearer ${token}` }}
      );

      setNewMessage('');
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to send message');
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '40px' }}>
        <h2>Loading...</h2>
      </div>
    );
  }

  // Guest user screen - prompt to sign in
  if (isGuest) {
    return (
      <div className="container" style={{ maxWidth: '600px', margin: '40px auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🎓</div>
          <h2 style={{ marginBottom: '20px', color: '#4A90E2' }}>
            Students Only Chat Room
          </h2>
          
          <p style={{ marginBottom: '30px', color: '#666', fontSize: '16px' }}>
            This feature is only available to registered users. <br/>
            Guest accounts cannot access the student chat room.
          </p>

          <div style={{ 
            background: '#FFF4E6', 
            border: '2px solid #FFB74D',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '30px'
          }}>
            <p style={{ fontSize: '18px', fontWeight: '600', color: '#E65100', marginBottom: '10px' }}>
              ✨ Sign in to unlock:
            </p>
            <ul style={{ textAlign: 'left', color: '#666', lineHeight: '1.8', paddingLeft: '20px' }}>
              <li>🔐 Student email verification (.edu)</li>
              <li>💬 Real-time chat with verified students</li>
              <li>🎯 Connect with students from your college</li>
              <li>🌟 Join an exclusive verified community</li>
            </ul>
          </div>

          <button 
            onClick={() => {
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              window.location.href = '/';
            }}
            className="btn btn-primary"
            style={{ 
              width: '100%',
              padding: '16px',
              fontSize: '16px',
              fontWeight: '600',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            🔑 Sign In / Register Now
          </button>

          <p style={{ marginTop: '20px', color: '#999', fontSize: '14px' }}>
            Already have an account? Sign in to verify your student status
          </p>
        </div>
      </div>
    );
  }

  // Verification screens
  if (!isVerified) {
    return (
      <div className="container" style={{ maxWidth: '600px', margin: '40px auto' }}>
        <div className="card">
          <h2 style={{ marginBottom: '20px', color: '#4A90E2' }}>
            🎓 Students Only Chat Room
          </h2>
          
          <p style={{ marginBottom: '30px', color: '#666' }}>
            Verify your student status with a .edu email to access the exclusive students-only chat room!
          </p>

          {error && (
            <div style={{ 
              background: '#fee', 
              border: '1px solid #fcc', 
              padding: '12px', 
              borderRadius: '8px',
              marginBottom: '20px',
              color: '#c33'
            }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{ 
              background: '#efe', 
              border: '1px solid #cfc', 
              padding: '12px', 
              borderRadius: '8px',
              marginBottom: '20px',
              color: '#3c3'
            }}>
              {success}
            </div>
          )}

          {verificationStep === 'request' && (
            <form onSubmit={handleRequestVerification}>
              <div className="form-group">
                <label>Your .edu Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@university.edu"
                  required
                  style={{ width: '100%', padding: '12px', marginTop: '8px' }}
                />
                <small style={{ color: '#666', display: 'block', marginTop: '8px' }}>
                  Must be a valid .edu email from your college
                </small>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }}>
                Send Verification Code
              </button>
            </form>
          )}

          {verificationStep === 'confirm' && (
            <form onSubmit={handleConfirmCode}>
              <p style={{ marginBottom: '20px' }}>
                We sent a 6-digit code to <strong>{email}</strong>
              </p>
              
              <div className="form-group">
                <label>Enter Verification Code</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  maxLength="6"
                  required
                  style={{ width: '100%', padding: '12px', marginTop: '8px', fontSize: '20px', textAlign: 'center', letterSpacing: '8px' }}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }}>
                Verify & Join Chat
              </button>

              <button 
                type="button" 
                onClick={() => setVerificationStep('request')}
                className="btn"
                style={{ width: '100%', marginTop: '10px', background: '#eee' }}
              >
                Use Different Email
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Chat room interface (verified students)
  return (
    <div className="container" style={{ maxWidth: '900px', margin: '20px auto' }}>
      {/* Header */}
      <div className="card" style={{ marginBottom: '20px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, color: 'white' }}>🎓 Students Only Chat Room</h2>
            <p style={{ margin: '8px 0 0 0', opacity: 0.9 }}>
              Verified: {studentEmail} • {collegeName}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            {stats && (
              <>
                <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.totalStudents}</div>
                <div style={{ fontSize: '12px', opacity: 0.9 }}>Verified Students</div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      {stats && stats.topColleges.length > 0 && (
        <div className="card" style={{ marginBottom: '20px', padding: '15px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#666' }}>🏫 Top Colleges</h4>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {stats.topColleges.slice(0, 5).map((college, index) => (
              <span key={index} style={{ 
                background: '#f0f0f0', 
                padding: '4px 12px', 
                borderRadius: '12px',
                fontSize: '12px',
                color: '#333'
              }}>
                {college.college_name} ({college.count})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Chat Messages */}
      <div className="card" style={{ height: '500px', display: 'flex', flexDirection: 'column', padding: 0 }}>
        <div 
          ref={chatContainerRef}
          style={{ 
            flex: 1, 
            overflowY: 'auto', 
            padding: '20px',
            background: '#f9fafb'
          }}
        >
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#999', padding: '40px' }}>
              <p>No messages yet. Be the first to say hi! 👋</p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const user = JSON.parse(localStorage.getItem('user'));
              const isOwnMessage = msg.user_id === user.id;
              
              return (
                <div 
                  key={msg.id || index}
                  style={{ 
                    marginBottom: '15px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isOwnMessage ? 'flex-end' : 'flex-start'
                  }}
                >
                  <div style={{ 
                    fontSize: '12px', 
                    color: '#666',
                    marginBottom: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <strong>{msg.user_name}</strong>
                    {msg.college_name && (
                      <span style={{ opacity: 0.7 }}>• {msg.college_name}</span>
                    )}
                  </div>
                  <div style={{ 
                    background: isOwnMessage ? '#4A90E2' : 'white',
                    color: isOwnMessage ? 'white' : '#333',
                    padding: '10px 15px',
                    borderRadius: '12px',
                    maxWidth: '70%',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                    wordWrap: 'break-word'
                  }}>
                    {msg.message}
                  </div>
                  <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <form onSubmit={handleSendMessage} style={{ 
          padding: '15px', 
          borderTop: '1px solid #e0e0e0',
          background: 'white',
          display: 'flex',
          gap: '10px'
        }}>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            style={{ 
              flex: 1, 
              padding: '12px', 
              border: '1px solid #ddd',
              borderRadius: '24px',
              fontSize: '14px'
            }}
            maxLength="1000"
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={!newMessage.trim()}
            style={{ 
              borderRadius: '24px',
              padding: '12px 24px',
              opacity: newMessage.trim() ? 1 : 0.5
            }}
          >
            Send 📤
          </button>
        </form>
      </div>
    </div>
  );
}

export default StudentChat;
