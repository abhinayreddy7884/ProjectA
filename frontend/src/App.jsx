import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import Welcome from './components/Welcome';
import Login from './components/Login';
import Register from './components/Register';
import Profile from './components/Profile';
import Discover from './components/Discover';
import DiscoverEveryone from './components/DiscoverEveryone';
import Safety from './components/Safety';
import Friends from './components/Friends';
import Messages from './components/Messages';
import StudentChat from './components/StudentChat';

function App() {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('welcome'); // welcome, login, register
  const [prefilledData, setPrefilledData] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [lastActivity, setLastActivity] = useState(Date.now());

  // Define handlers first
  const handleWelcomeContinue = ({ gender, age, location, country, action, skipValidation }) => {
    // If skipValidation is true (navigation Sign In button), go directly to login
    if (skipValidation) {
      setCurrentView(action);
      return;
    }
    
    // Otherwise, use form data
    setPrefilledData({ gender, age, location, country });
    setCurrentView(action); // 'login' or 'signup'
  };

  const handleLogin = (userData) => {
    console.log('handleLogin called with:', userData); // Debug log
    setUser(userData);
    setLastActivity(Date.now());
  };

  const handleBackToWelcome = () => {
    setCurrentView('welcome');
    setPrefilledData(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('loginTime');
    setUser(null);
    setCurrentView('welcome');
    setPrefilledData(null);
  };

  // Check for existing session on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    const loginTime = localStorage.getItem('loginTime');
    console.log('App mounted, checking storage:', { 
      storedUser: !!storedUser, 
      storedToken: !!storedToken,
      loginTime 
    });
    
    if (storedUser && storedToken && loginTime) {
      const elapsed = Date.now() - parseInt(loginTime);
      const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes
      
      if (elapsed > INACTIVITY_TIMEOUT) {
        console.log('Session expired, clearing storage');
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('loginTime');
      } else {
        const parsedUser = JSON.parse(storedUser);
        console.log('Restoring user session:', parsedUser);
        setUser(parsedUser);
        setLastActivity(Date.now());
      }
    }
  }, []);

  // Auto-logout after 15 minutes of inactivity
  useEffect(() => {
    if (!user) return;

    const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes in milliseconds

    const checkInactivity = () => {
      const now = Date.now();
      const inactiveTime = now - lastActivity;
      if (inactiveTime > INACTIVITY_TIMEOUT) {
        const inactiveMinutes = Math.floor(inactiveTime / 60000);
        alert(`You have been logged out due to inactivity (inactive for ${inactiveMinutes} minutes)`);
        handleLogout();
      }
    };

    const resetActivity = () => {
      setLastActivity(Date.now());
    };

    // Track user activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      document.addEventListener(event, resetActivity);
    });

    // Check inactivity every 30 seconds
    const inactivityInterval = setInterval(checkInactivity, 30000);

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, resetActivity);
      });
      clearInterval(inactivityInterval);
    };
  }, [user, lastActivity]);

  // Not authenticated - show welcome/login/register flow
  if (!user) {
    if (currentView === 'welcome') {
      return <Welcome onContinue={handleWelcomeContinue} />;
    } else if (currentView === 'login') {
      return (
        <Login 
          onLogin={handleLogin} 
          onSwitchToRegister={() => setCurrentView('signup')}
          prefilledData={prefilledData}
          onBack={handleBackToWelcome}
        />
      );
    } else if (currentView === 'signup') {
      return (
        <Register 
          onRegister={handleLogin} 
          onSwitchToLogin={() => setCurrentView('login')}
          prefilledData={prefilledData}
          onBack={handleBackToWelcome}
        />
      );
    }
  }

  // Authenticated - show main app
  return (
    <Router>
      <div>
        <nav className="navbar">
          <div className="navbar-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
            <Link 
              to="/discover"
              style={{ textDecoration: 'none', cursor: 'pointer' }}
            >
              <h1 style={{ 
                background: 'linear-gradient(135deg, #4A90E2, #E91E63)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                margin: 0, 
                fontSize: '32px', 
                fontWeight: '700', 
                textAlign: 'center',
                letterSpacing: '0.5px',
                transition: 'all 0.3s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'scale(1)';
              }}
              >
                💙 DateConnect 💗
              </h1>
            </Link>
            
            {/* Main Navigation Links */}
            <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
              <Link 
                to="/discover"
                style={{
                  padding: '8px 16px',
                  color: '#4a5568',
                  textDecoration: 'none',
                  borderRadius: '8px',
                  transition: 'all 0.3s',
                  fontWeight: '500'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#FFE4D6';
                  e.target.style.color = '#FF8C42';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'transparent';
                  e.target.style.color = '#4a5568';
                }}
              >
                {user?.community_type === 'college_student' && '🎓 My Campus'}
                {user?.community_type === 'alumni' && '🎯 Alumni Network'}
                {user?.community_type === 'young_professional' && '💼 Professionals'}
                {(!user?.community_type || user?.community_type === 'general') && '🔍 Discover'}
              </Link>
              <Link 
                to="/discover-everyone"
                style={{
                  padding: '8px 16px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: '8px',
                  transition: 'all 0.3s',
                  fontWeight: '600',
                  boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(102, 126, 234, 0.3)';
                }}
              >
                🌍 Everyone
              </Link>
              <Link 
                to="/friends"
                style={{
                  padding: '8px 16px',
                  color: '#4a5568',
                  textDecoration: 'none',
                  borderRadius: '8px',
                  transition: 'all 0.3s',
                  fontWeight: '500'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#FFE4D6';
                  e.target.style.color = '#FF8C42';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'transparent';
                  e.target.style.color = '#4a5568';
                }}
              >
                👥 Friends
              </Link>
              <Link 
                to="/messages"
                style={{
                  padding: '8px 16px',
                  color: '#4a5568',
                  textDecoration: 'none',
                  borderRadius: '8px',
                  transition: 'all 0.3s',
                  fontWeight: '500'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#FFE4D6';
                  e.target.style.color = '#FF8C42';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'transparent';
                  e.target.style.color = '#4a5568';
                }}
              >
                💬 Messages
              </Link>
              <Link 
                to="/student-chat"
                style={{
                  padding: '8px 16px',
                  color: '#4a5568',
                  textDecoration: 'none',
                  borderRadius: '8px',
                  transition: 'all 0.3s',
                  fontWeight: '500'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#FFE4D6';
                  e.target.style.color = '#FF8C42';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'transparent';
                  e.target.style.color = '#4a5568';
                }}
              >
                💬 Community Chat
              </Link>
            </div>
            {/* User Profile Menu */}
            <div style={{ position: 'relative' }}>
              <button 
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="btn btn-primary"
                style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <span>👤 {user?.name || 'User'}</span>
                <span style={{ fontSize: '12px' }}>{showProfileMenu ? '▲' : '▼'}</span>
              </button>
              
              {showProfileMenu && (
                <div style={{
                  position: 'absolute',
                  right: 0,
                  top: '100%',
                  marginTop: '8px',
                  background: 'rgba(255, 255, 255, 0.98)',
                  borderRadius: '12px',
                  boxShadow: '0 8px 24px rgba(74, 144, 226, 0.2)',
                  minWidth: '220px',
                  zIndex: 1000,
                  border: '2px solid rgba(74, 144, 226, 0.2)',
                  backdropFilter: 'blur(10px)'
                }}>
                  <Link 
                    to="/profile" 
                    onClick={() => setShowProfileMenu(false)}
                    style={{
                      display: 'block',
                      padding: '12px 20px',
                      color: '#4a5568',
                      textDecoration: 'none',
                      borderBottom: '1px solid #FFE4D6',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = '#FFE4D6';
                      e.target.style.color = '#FF8C42';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'transparent';
                      e.target.style.color = '#4a5568';
                    }}
                  >
                    👤 My Profile
                  </Link>
                  <Link 
                    to="/safety" 
                    onClick={() => setShowProfileMenu(false)}
                    style={{
                      display: 'block',
                      padding: '12px 20px',
                      color: '#4a5568',
                      textDecoration: 'none',
                      borderBottom: '1px solid #FFE4D6',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = '#FFE4D6';
                      e.target.style.color = '#FF8C42';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'transparent';
                      e.target.style.color = '#4a5568';
                    }}
                  >
                    🛡️ Safety Center
                  </Link>
                  <button 
                    onClick={() => {
                      setShowProfileMenu(false);
                      handleLogout();
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '12px 20px',
                      background: 'transparent',
                      border: 'none',
                      color: '#f56565',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderRadius: '0 0 12px 12px',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = '#FFE4D6';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'transparent';
                    }}
                  >
                    🚪 Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<Navigate to="/discover" />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/discover-everyone" element={<DiscoverEveryone />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/student-chat" element={<StudentChat />} />
          <Route path="/safety" element={<Safety />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
