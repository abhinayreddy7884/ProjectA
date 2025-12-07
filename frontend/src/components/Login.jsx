import React, { useState } from 'react';
import { authAPI } from '../api';

export default function Login({ onLogin, onSwitchToRegister, prefilledData, onBack }) {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showGuestNameInput, setShowGuestNameInput] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestAge] = useState(prefilledData?.age || 18);
  const [guestGender] = useState(prefilledData?.gender || 'female');
  const [selectedCommunity, setSelectedCommunity] = useState(null); // null, 'student', 'alumni', 'professional', 'general'
  const [showCommunityForm, setShowCommunityForm] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.login(formData);
      const userData = response.data.user;
      
      // Set community type if selected
      if (selectedCommunity) {
        userData.community_type = selectedCommunity;
      }
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('loginTime', response.data.loginTime || Date.now().toString());
      onLogin(userData);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLoginClick = () => {
    setShowGuestNameInput(true);
  };

  const handleGuestLogin = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      const guestNameToSend = guestName.trim() || ''; // Send empty string if blank
      console.log('Calling guest API with:', { name: guestNameToSend, age: guestAge, gender: guestGender });
      const response = await authAPI.guest({ 
        name: guestNameToSend,
        age: guestAge,
        gender: guestGender
      });
      console.log('Guest login response:', response.data);
      console.log('Token received:', response.data.token);
      console.log('User received:', response.data.user);
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('loginTime', Date.now().toString());
      
      console.log('Stored in localStorage - Token:', localStorage.getItem('token'));
      console.log('Stored in localStorage - User:', localStorage.getItem('user'));
      
      onLogin(response.data.user);
    } catch (err) {
      console.error('Guest login error:', err);
      setError(err.response?.data?.error || 'Guest login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: '400px', margin: '100px auto' }}>
        <button
          onClick={onBack}
          style={{
            background: 'none',
            border: 'none',
            color: '#4A90E2',
            cursor: 'pointer',
            fontSize: '16px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: '600'
          }}
        >
          ← Back
        </button>

        {prefilledData && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
            textAlign: 'center'
          }}>
            <p style={{ color: '#4a5568', fontSize: '14px', margin: 0 }}>
              <strong>Gender:</strong> {prefilledData.gender} | <strong>Age:</strong> {prefilledData.age}
              {prefilledData.location && <> | <strong>Location:</strong> {prefilledData.location}</>}
            </p>
          </div>
        )}
        
        <h1 style={{ marginBottom: '24px', textAlign: 'center', background: 'linear-gradient(135deg, #4A90E2, #E91E63)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', fontWeight: '700' }}>
          Welcome Back
        </h1>
        
        {error && <div className="error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            className="input"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />
          
          <input
            type="password"
            className="input"
            placeholder="Password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />
          
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div style={{ margin: '16px 0', textAlign: 'center', color: '#718096' }}>
          or join as
        </div>

        {/* Community Selection Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
          <button 
            onClick={() => { setSelectedCommunity('college_student'); setShowCommunityForm(true); }}
            style={{ 
              padding: '12px',
              background: selectedCommunity === 'college_student' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white',
              color: selectedCommunity === 'college_student' ? 'white' : '#667eea',
              border: '2px solid #667eea',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s'
            }}
            disabled={loading}
          >
            🎓 Student
          </button>
          
          <button 
            onClick={() => { setSelectedCommunity('alumni'); setShowCommunityForm(true); }}
            style={{ 
              padding: '12px',
              background: selectedCommunity === 'alumni' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white',
              color: selectedCommunity === 'alumni' ? 'white' : '#764ba2',
              border: '2px solid #764ba2',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s'
            }}
            disabled={loading}
          >
            🎯 Alumni
          </button>
          
          <button 
            onClick={() => { setSelectedCommunity('young_professional'); setShowCommunityForm(true); }}
            style={{ 
              padding: '12px',
              background: selectedCommunity === 'young_professional' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white',
              color: selectedCommunity === 'young_professional' ? 'white' : '#4A90E2',
              border: '2px solid #4A90E2',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s'
            }}
            disabled={loading}
          >
            💼 Professional
          </button>
          
          <button 
            onClick={() => { setSelectedCommunity('general'); setShowCommunityForm(false); }}
            style={{ 
              padding: '12px',
              background: selectedCommunity === 'general' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white',
              color: selectedCommunity === 'general' ? 'white' : '#718096',
              border: '2px solid #718096',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s'
            }}
            disabled={loading}
          >
            👤 General
          </button>
        </div>

        <div style={{ margin: '12px 0', textAlign: 'center', color: '#718096', fontSize: '14px' }}>
          or
        </div>

        {!showGuestNameInput ? (
          <button 
            onClick={handleGuestLoginClick} 
            className="btn btn-secondary" 
            style={{ width: '100%', marginBottom: '16px' }}
            disabled={loading}
          >
            Continue as Guest
          </button>
        ) : (
          <form onSubmit={handleGuestLogin} style={{ marginBottom: '16px' }}>
            <div style={{ 
              background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '12px'
            }}>
              <p style={{ color: '#4a5568', fontSize: '14px', margin: '0 0 8px 0', textAlign: 'center' }}>
                Enter your name (Optional - Random ID will be generated if left blank)
              </p>
              <input
                type="text"
                className="input"
                placeholder="Your name (optional)"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                maxLength={20}
                style={{ marginBottom: '8px' }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  type="button"
                  onClick={() => { setShowGuestNameInput(false); setGuestName(''); }}
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={loading}
                >
                  {loading ? 'Logging in...' : 'Continue'}
                </button>
              </div>
            </div>
          </form>
        )}

        <p style={{ textAlign: 'center', color: '#718096' }}>
          Don't have an account?{' '}
          <span 
            onClick={onSwitchToRegister} 
            style={{ color: '#4A90E2', cursor: 'pointer', fontWeight: '600' }}
          >
            Sign up
          </span>
        </p>
      </div>
    </div>
  );
}
