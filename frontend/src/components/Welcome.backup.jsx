import React, { useState } from 'react';
import { authAPI } from '../api';

export default function Welcome({ onContinue }) {
  const [gender, setGender] = useState('female');
  const [age, setAge] = useState('18');
  const [country, setCountry] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [showCountrySuggestions, setShowCountrySuggestions] = useState(false);
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [showGuestNameInput, setShowGuestNameInput] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [loading, setLoading] = useState(false);

  const countries = [
    'United States', 'Canada', 'United Kingdom', 'Australia', 'India', 'Germany', 'France',
    'Italy', 'Spain', 'Netherlands', 'Sweden', 'Norway', 'Denmark', 'Finland', 'Ireland',
    'New Zealand', 'Singapore', 'Japan', 'South Korea', 'Brazil', 'Mexico', 'Argentina',
    'Chile', 'Colombia', 'Peru', 'South Africa', 'Nigeria', 'Kenya', 'Egypt', 'UAE',
    'Saudi Arabia', 'Israel', 'Turkey', 'Greece', 'Portugal', 'Poland', 'Austria',
    'Switzerland', 'Belgium', 'Czech Republic', 'Thailand', 'Vietnam', 'Malaysia',
    'Indonesia', 'Philippines', 'Pakistan', 'Bangladesh', 'Other'
  ];

  const filteredCountries = countries.filter(c => 
    c.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const handleCountryInputChange = (e) => {
    setCountrySearch(e.target.value);
    setShowCountrySuggestions(true);
    if (!e.target.value) {
      setCountry('');
    }
  };

  const handleCountrySelect = (selectedCountry) => {
    setCountry(selectedCountry);
    setCountrySearch(selectedCountry);
    setShowCountrySuggestions(false);
  };

  const handleContinue = (action) => {
    setError('');
    
    if (!gender) {
      setError('Please select your gender');
      return;
    }
    
    if (!age || age < 18 || age > 100) {
      setError('Please enter a valid age (18-100)');
      return;
    }

    if (!country) {
      setError('Please select your country');
      return;
    }

    onContinue({ gender, age: parseInt(age), country, location, action });
  };

  const handleGuestLoginClick = () => {
    setShowGuestNameInput(true);
  };

  const handleGuestLogin = async (e) => {
    e.preventDefault();
    
    if (!age || age < 18 || age > 100) {
      setError('Please enter a valid age (18-100)');
      return;
    }
    
    if (!gender) {
      setError('Please select your gender');
      return;
    }

    if (!country) {
      setError('Please select your country');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const guestNameToSend = guestName.trim() || ''; // Send empty string if blank
      console.log('Calling guest API with:', { name: guestNameToSend, age: parseInt(age), gender, country, location });
      const response = await authAPI.guest({ 
        name: guestNameToSend,
        age: parseInt(age),
        gender: gender,
        country: country,
        location: location
      });
      console.log('Guest login response:', response.data);
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('loginTime', Date.now().toString());
      
      // Navigate directly to the app by calling onContinue with special flag
      window.location.reload(); // Simple reload to trigger App.jsx useEffect
    } catch (err) {
      console.error('Guest login error:', err);
      setError(err.response?.data?.error || 'Guest login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      padding: '20px'
    }}>
      <style>
        {`
          @keyframes flicker {
            0%, 100% { 
              border-color: #E53E3E; 
              box-shadow: 0 0 20px rgba(229, 62, 62, 0.5);
            }
            50% { 
              border-color: #FC8181; 
              box-shadow: 0 0 30px rgba(229, 62, 62, 0.8);
            }
          }
          .error-flicker {
            animation: flicker 0.8s ease-in-out 3;
          }
        `}
      </style>
      <div className={`card ${error ? 'error-flicker' : ''}`} style={{ 
        maxWidth: '600px', 
        width: '100%',
        textAlign: 'center',
        border: error ? '4px solid #E53E3E' : '1px solid #e2e8f0',
        background: error ? 'rgba(229, 62, 62, 0.03)' : 'white',
        transition: 'all 0.3s ease'
      }}>
        <h1 style={{ 
          background: 'linear-gradient(135deg, #4A90E2, #E91E63)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          fontSize: '28px',
          fontWeight: '700',
          marginBottom: '8px',
          letterSpacing: '0.5px'
        }}>
          💙 DateConnect 💗
        </h1>
        
        <p style={{ 
          color: '#718096', 
          fontSize: '14px', 
          marginBottom: '24px',
          lineHeight: '1.5'
        }}>
          Find your perfect match. Connect with amazing people.
        </p>

        {error && <div className="error" style={{ marginBottom: '20px' }}>{error}</div>}

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ 
            color: error && !gender ? '#E53E3E' : '#4A90E2', 
            marginBottom: '12px',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'color 0.3s ease'
          }}>
            I am a... {error && !gender && <span style={{ fontSize: '12px' }}>⚠️ Required</span>}
          </h3>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', 
            gap: '10px',
            marginBottom: '16px'
          }}>
            <button
              type="button"
              onClick={() => setGender('male')}
              style={{
                padding: '12px',
                border: gender === 'male' ? '2px solid #4A90E2' : '1px solid #e2e8f0',
                borderRadius: '10px',
                background: gender === 'male' 
                  ? 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(74, 144, 226, 0.05))' 
                  : 'white',
                cursor: 'pointer',
                transition: 'all 0.3s',
                fontSize: '14px',
                fontWeight: gender === 'male' ? '600' : '500',
                color: gender === 'male' ? '#4A90E2' : '#4a5568',
                boxShadow: gender === 'male' ? '0 2px 8px rgba(74, 144, 226, 0.2)' : 'none'
              }}
            >
              <div style={{ fontSize: '24px', marginBottom: '4px' }}>👨</div>
              Male
            </button>

            <button
              type="button"
              onClick={() => setGender('female')}
              style={{
                padding: '12px',
                border: gender === 'female' ? '2px solid #E91E63' : '1px solid #e2e8f0',
                borderRadius: '10px',
                background: gender === 'female' 
                  ? 'linear-gradient(135deg, rgba(233, 30, 99, 0.1), rgba(233, 30, 99, 0.05))' 
                  : 'white',
                cursor: 'pointer',
                transition: 'all 0.3s',
                fontSize: '14px',
                fontWeight: gender === 'female' ? '600' : '500',
                color: gender === 'female' ? '#E91E63' : '#4a5568',
                boxShadow: gender === 'female' ? '0 2px 8px rgba(233, 30, 99, 0.2)' : 'none'
              }}
            >
              <div style={{ fontSize: '24px', marginBottom: '4px' }}>👩</div>
              Female
            </button>

            <button
              type="button"
              onClick={() => setGender('non-binary')}
              style={{
                padding: '12px',
                border: gender === 'non-binary' ? '2px solid #9C27B0' : '1px solid #e2e8f0',
                borderRadius: '10px',
                background: gender === 'non-binary' 
                  ? 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(156, 39, 176, 0.05))' 
                  : 'white',
                cursor: 'pointer',
                transition: 'all 0.3s',
                fontSize: '14px',
                fontWeight: gender === 'non-binary' ? '600' : '500',
                color: gender === 'non-binary' ? '#9C27B0' : '#4a5568',
                boxShadow: gender === 'non-binary' ? '0 2px 8px rgba(156, 39, 176, 0.2)' : 'none'
              }}
            >
              <div style={{ fontSize: '24px', marginBottom: '4px' }}>✨</div>
              Gender Neutral
            </button>
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ 
            color: error && (!age || age < 18 || age > 100) ? '#E53E3E' : '#E91E63', 
            marginBottom: '12px',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'color 0.3s ease'
          }}>
            My Age {error && (!age || age < 18 || age > 100) && <span style={{ fontSize: '12px' }}>⚠️ Required (18-100)</span>}
          </h3>
          
          <select
            className="input"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            style={{
              fontSize: '15px',
              textAlign: 'center',
              padding: '10px',
              maxWidth: '150px',
              margin: '0 auto',
              cursor: 'pointer'
            }}
          >
            {Array.from({ length: 83 }, (_, i) => i + 18).map(ageOption => (
              <option key={ageOption} value={ageOption}>
                {ageOption} years
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: '20px', position: 'relative' }}>
          <h3 style={{ 
            color: error && !country ? '#E53E3E' : '#9C27B0', 
            marginBottom: '12px',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'color 0.3s ease'
          }}>
            My Country {error && !country && <span style={{ fontSize: '12px' }}>⚠️ Required</span>}
          </h3>
          
          <div style={{ position: 'relative', maxWidth: '350px', margin: '0 auto' }}>
            <input
              type="text"
              className="input"
              placeholder="Type to search for your country..."
              value={countrySearch}
              onChange={handleCountryInputChange}
              onFocus={() => setShowCountrySuggestions(true)}
              style={{
                fontSize: '14px',
                padding: '10px',
                width: '100%'
              }}
            />
            {showCountrySuggestions && filteredCountries.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                maxHeight: '200px',
                overflowY: 'auto',
                background: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                marginTop: '4px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                zIndex: 1000
              }}>
                {filteredCountries.map(countryOption => (
                  <div
                    key={countryOption}
                    onClick={() => handleCountrySelect(countryOption)}
                    style={{
                      padding: '10px 12px',
                      cursor: 'pointer',
                      borderBottom: '1px solid #f7fafc',
                      fontSize: '14px',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#f7fafc'}
                    onMouseLeave={(e) => e.target.style.background = 'white'}
                  >
                    {countryOption}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ 
            color: '#9C27B0', 
            marginBottom: '12px',
            fontSize: '16px',
            fontWeight: '600'
          }}>
            City/Region (Optional)
          </h3>
          
          <input
            type="text"
            className="input"
            placeholder="e.g., New York, California (Optional)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            style={{
              fontSize: '14px',
              padding: '10px',
              maxWidth: '350px',
              margin: '0 auto'
            }}
          />
          <p style={{ 
            fontSize: '12px', 
            color: '#9C27B0', 
            marginTop: '6px',
            fontStyle: 'italic'
          }}>
            💡 Adding your city helps find matches nearby
          </p>
        </div>

        <div style={{ 
          display: 'flex', 
          gap: '10px',
          marginTop: '24px',
          flexDirection: 'column',
          padding: '16px',
          borderRadius: '10px',
          border: error ? '2px solid #E53E3E' : '2px solid transparent',
          background: error ? 'rgba(229, 62, 62, 0.05)' : 'transparent',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => handleContinue('signup')}
              className="btn btn-primary"
              style={{
                flex: 1,
                padding: '12px 20px',
                fontSize: '15px',
                fontWeight: '600'
              }}
            >
              Sign Up
            </button>

            <button
              onClick={() => handleContinue('login')}
              className="btn btn-secondary"
              style={{
                flex: 1,
                padding: '12px 20px',
                fontSize: '15px',
                fontWeight: '600',
                background: 'white',
                color: '#4A90E2',
                border: '2px solid #4A90E2'
              }}
            >
              Sign In
            </button>
          </div>

          {!showGuestNameInput ? (
            <button
              onClick={handleGuestLoginClick}
              className="btn"
              style={{
                width: '100%',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: '600',
                background: 'transparent',
                color: '#718096',
                border: '2px dashed #CBD5E0',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.target.style.borderColor = '#9C27B0';
                e.target.style.color = '#9C27B0';
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = '#CBD5E0';
                e.target.style.color = '#718096';
              }}
            >
              👤 Sign In as Guest
            </button>
          ) : (
            <form onSubmit={handleGuestLogin} style={{ width: '100%' }}>
              <div style={{ 
                background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))',
                padding: '16px',
                borderRadius: '8px'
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
        </div>

        <p style={{ 
          marginTop: '16px', 
          color: '#718096', 
          fontSize: '12px' 
        }}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '12px',
          marginTop: '20px',
          padding: '16px',
          background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.05), rgba(233, 30, 99, 0.05))',
          borderRadius: '12px',
          border: '1px solid rgba(74, 144, 226, 0.1)'
        }}>
          <div style={{ textAlign: 'center', padding: '8px' }}>
            <div style={{ fontSize: '24px', marginBottom: '4px' }}>🔒</div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#4A90E2', marginBottom: '2px' }}>
              Secure & Private
            </div>
            <div style={{ fontSize: '10px', color: '#718096' }}>
              End-to-end encryption
            </div>
          </div>
          
          <div style={{ textAlign: 'center', padding: '8px' }}>
            <div style={{ fontSize: '24px', marginBottom: '4px' }}>✅</div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#10B981', marginBottom: '2px' }}>
              Verified Profiles
            </div>
            <div style={{ fontSize: '10px', color: '#718096' }}>
              Real people only
            </div>
          </div>
          
          <div style={{ textAlign: 'center', padding: '8px' }}>
            <div style={{ fontSize: '24px', marginBottom: '4px' }}>🛡️</div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#E91E63', marginBottom: '2px' }}>
              Safety Center
            </div>
            <div style={{ fontSize: '10px', color: '#718096' }}>
              24/7 support & blocking
            </div>
          </div>
          
          <div style={{ textAlign: 'center', padding: '8px' }}>
            <div style={{ fontSize: '24px', marginBottom: '4px' }}>💬</div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#9C27B0', marginBottom: '2px' }}>
              Smart Matching
            </div>
            <div style={{ fontSize: '10px', color: '#718096' }}>
              AI-powered connections
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
