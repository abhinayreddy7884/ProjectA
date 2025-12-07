import React, { useState, useEffect } from 'react';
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
  const [currentSlide, setCurrentSlide] = useState(0);
  const [autoDetectingCountry, setAutoDetectingCountry] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const slides = [
    { emoji: '💝', text: 'Find Your Perfect Match Today!', subtext: 'Join thousands finding love' },
    { emoji: '🎯', text: 'Smart AI Matching', subtext: 'Find compatible partners faster' },
    { emoji: '🔐', text: 'Safe & Private', subtext: 'Your data is always protected' },
    { emoji: '💑', text: 'Real Connections', subtext: 'Verified profiles, genuine people' }
  ];

  // Auto-detect country on component mount
  useEffect(() => {
    const detectCountry = async () => {
      setAutoDetectingCountry(true);
      try {
        const response = await fetch('https://get.geojs.io/v1/ip/country.json');
        const data = await response.json();
        if (data.name) {
          setCountry(data.name);
          setCountrySearch(data.name);
        }
      } catch (error) {
        console.log('Failed to auto-detect country');
      } finally {
        setAutoDetectingCountry(false);
      }
    };

    detectCountry();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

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
    <div style={{ 
      minHeight: '100vh',
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      paddingBottom: '40px',
      transition: 'background 0.3s ease'
    }}>
      <style>
        {`
          @keyframes slideIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes fadeSlide {
            0% { opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { opacity: 0; }
          }
          @keyframes float {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(-20px) rotate(5deg); }
          }
          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.05); }
          }
          @keyframes shimmer {
            0% { background-position: -1000px 0; }
            100% { background-position: 1000px 0; }
          }
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
          @keyframes glow {
            0%, 100% { box-shadow: 0 0 20px rgba(102, 126, 234, 0.4); }
            50% { box-shadow: 0 0 40px rgba(102, 126, 234, 0.8), 0 0 60px rgba(118, 75, 162, 0.6); }
          }
          .slide-in {
            animation: slideIn 0.5s ease-out;
          }
          .floating {
            animation: float 3s ease-in-out infinite;
          }
          .pulse {
            animation: pulse 2s ease-in-out infinite;
          }
          .glow {
            animation: glow 2s ease-in-out infinite;
          }
        `}
      </style>

      {/* Animated Background Particles */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none' }}>
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="floating"
            style={{
              position: 'absolute',
              width: `${Math.random() * 100 + 50}px`,
              height: `${Math.random() * 100 + 50}px`,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${darkMode ? 'rgba(102, 126, 234, 0.1)' : 'rgba(102, 126, 234, 0.05)'}, transparent)`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${Math.random() * 5 + 3}s`
            }}
          />
        ))}
      </div>

      {/* Top Navigation Bar - Glassmorphism */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 24px',
        background: darkMode 
          ? 'linear-gradient(135deg, rgba(26, 26, 46, 0.8) 0%, rgba(22, 33, 62, 0.8) 100%)'
          : 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(240, 242, 255, 0.9) 100%)',
        backdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: darkMode 
          ? '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
          : '0 8px 32px rgba(102, 126, 234, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        transition: 'all 0.3s ease',
        border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(102, 126, 234, 0.1)',
        borderBottom: '2px solid transparent',
        borderImage: 'linear-gradient(90deg, #667eea, #764ba2, #667eea) 1'
      }}>
        {/* Logo - Animated Gradient */}
        <div className="pulse" style={{
          fontSize: '24px',
          fontWeight: '800',
          background: 'linear-gradient(270deg, #667eea, #764ba2, #E91E63, #667eea)',
          backgroundSize: '400% 400%',
          animation: 'gradientShift 3s ease infinite',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          filter: 'drop-shadow(0 2px 8px rgba(102, 126, 234, 0.3))'
        }}>
          💜 DateConnect
        </div>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Premium Badge - Monetization */}
          <div style={{
            padding: '6px 12px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
            color: '#000',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(255, 215, 0, 0.3)',
            transition: 'all 0.3s',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
            e.target.style.boxShadow = '0 4px 12px rgba(255, 215, 0, 0.5)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = '0 2px 8px rgba(255, 215, 0, 0.3)';
          }}
          >
            ⭐ Premium
          </div>

          {/* Dark Mode Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            style={{
              padding: '8px 12px',
              border: 'none',
              borderRadius: '8px',
              background: darkMode 
                ? 'rgba(255, 255, 255, 0.1)' 
                : 'rgba(102, 126, 234, 0.1)',
              color: darkMode ? '#fff' : '#667eea',
              cursor: 'pointer',
              fontSize: '20px',
              transition: 'all 0.3s',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = darkMode 
                ? 'rgba(255, 255, 255, 0.2)'
                : 'rgba(102, 126, 234, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = darkMode 
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(102, 126, 234, 0.1)';
            }}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          {/* Sign In Button */}
          <button
            onClick={() => onContinue({ action: 'login', skipValidation: true })}
            style={{
              padding: '10px 20px',
              border: darkMode ? '2px solid #667eea' : '2px solid #667eea',
              borderRadius: '8px',
              background: 'transparent',
              color: darkMode ? '#fff' : '#667eea',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'all 0.3s',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#667eea';
              e.target.style.color = 'white';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.color = darkMode ? '#fff' : '#667eea';
            }}
          >
            🔑 Sign In
          </button>
        </div>
      </div>

      {/* Rotating Banner */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '24px 20px',
        textAlign: 'center',
        color: 'white',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <div key={currentSlide} style={{
          maxWidth: '800px',
          margin: '0 auto',
          animation: 'fadeSlide 4s ease-in-out'
        }}>
          <div style={{ fontSize: '40px', marginBottom: '8px' }}>{slides[currentSlide].emoji}</div>
          <div style={{ fontSize: '22px', fontWeight: '700', marginBottom: '4px' }}>
            {slides[currentSlide].text}
          </div>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>
            {slides[currentSlide].subtext}
          </div>
        </div>
      </div>

      {/* Hero Section - Eye-Catching */}
      <div style={{
        position: 'relative',
        maxWidth: '900px',
        margin: '60px auto 40px',
        padding: '0 20px',
        textAlign: 'center',
        zIndex: 1
      }}>
        <div className="bounce" style={{
          fontSize: '80px',
          marginBottom: '20px',
          filter: 'drop-shadow(0 4px 16px rgba(233, 30, 99, 0.3))',
          animationDuration: '2s'
        }}>
          💝
        </div>
        <h1 style={{
          fontSize: '56px',
          fontWeight: '900',
          background: 'linear-gradient(135deg, #667eea 0%, #E91E63 50%, #764ba2 100%)',
          backgroundSize: '200% 200%',
          animation: 'gradientShift 4s ease infinite',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '16px',
          lineHeight: '1.2',
          textShadow: '0 4px 20px rgba(102, 126, 234, 0.3)'
        }}>
          Find Your Soulmate
        </h1>
        <p style={{
          fontSize: '20px',
          color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.6)',
          marginBottom: '12px',
          fontWeight: '500'
        }}>
          Join 100,000+ people finding love every day ✨
        </p>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '24px',
          marginTop: '24px',
          flexWrap: 'wrap'
        }}>
          {['💑 Real Matches', '⚡ Instant Chat', '🔒 100% Safe'].map((feature, i) => (
            <div key={i} className="floating" style={{
              background: darkMode 
                ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.2), rgba(118, 75, 162, 0.2))'
                : 'linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1))',
              padding: '10px 20px',
              borderRadius: '25px',
              fontSize: '14px',
              fontWeight: '600',
              color: darkMode ? '#fff' : '#667eea',
              backdropFilter: 'blur(10px)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(102, 126, 234, 0.2)',
              animationDelay: `${i * 0.2}s`,
              boxShadow: '0 4px 12px rgba(102, 126, 234, 0.15)'
            }}>
              {feature}
            </div>
          ))}
        </div>
      </div>

      {/* Main Form Container - Glassmorphism */}
      <div style={{ 
        maxWidth: '650px',
        margin: '0 auto',
        padding: '0 20px',
        position: 'relative',
        zIndex: 1
      }}>
        <div className="slide-in glow"
          style={{ 
            background: darkMode 
              ? 'linear-gradient(135deg, rgba(26, 26, 46, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%)'
              : 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(240, 242, 255, 0.95) 100%)',
            borderRadius: '24px',
            padding: '40px 32px',
            boxShadow: error
              ? '0 0 0 3px #E53E3E, 0 30px 80px rgba(229, 62, 62, 0.3)'
              : darkMode 
                ? '0 30px 80px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                : '0 30px 80px rgba(102, 126, 234, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
            border: error ? 'none' : (darkMode ? '1px solid rgba(102, 126, 234, 0.2)' : '1px solid rgba(102, 126, 234, 0.15)'),
            backdropFilter: 'blur(20px) saturate(180%)',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden'
          }}>
            
            {error && <div className="error" style={{ marginBottom: '20px', padding: '14px', background: 'rgba(229, 62, 62, 0.15)', borderRadius: '12px', color: darkMode ? '#fff' : '#2d3748', border: '1px solid rgba(229, 62, 62, 0.3)', fontWeight: '500' }}>{error}</div>}

            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ 
                color: error && !gender ? '#E53E3E' : '#667eea', 
                marginBottom: '16px',
                fontSize: '17px',
                fontWeight: '700',
                transition: 'color 0.3s ease'
              }}>
                I am a... {error && !gender && <span style={{ fontSize: '12px' }}>⚠️ Required</span>}
              </h3>
              
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(3, 1fr)', 
                gap: '12px',
                marginBottom: '16px'
              }}>
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  style={{
                    padding: '16px 12px',
                    border: gender === 'male' ? '3px solid #667eea' : '2px solid #e2e8f0',
                    borderRadius: '12px',
                    background: gender === 'male' 
                      ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(102, 126, 234, 0.05))' 
                      : 'white',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    fontSize: '14px',
                    fontWeight: gender === 'male' ? '700' : '500',
                    color: gender === 'male' ? '#667eea' : '#4a5568',
                    boxShadow: gender === 'male' ? '0 4px 12px rgba(102, 126, 234, 0.25)' : '0 2px 4px rgba(0,0,0,0.05)',
                    transform: gender === 'male' ? 'scale(1.02)' : 'scale(1)'
                  }}
                >
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>👨</div>
                  Male
                </button>

                <button
                  type="button"
                  onClick={() => setGender('female')}
                  style={{
                    padding: '16px 12px',
                    border: gender === 'female' ? '3px solid #E91E63' : '2px solid #e2e8f0',
                    borderRadius: '12px',
                    background: gender === 'female' 
                      ? 'linear-gradient(135deg, rgba(233, 30, 99, 0.15), rgba(233, 30, 99, 0.05))' 
                      : 'white',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    fontSize: '14px',
                    fontWeight: gender === 'female' ? '700' : '500',
                    color: gender === 'female' ? '#E91E63' : '#4a5568',
                    boxShadow: gender === 'female' ? '0 4px 12px rgba(233, 30, 99, 0.25)' : '0 2px 4px rgba(0,0,0,0.05)',
                    transform: gender === 'female' ? 'scale(1.02)' : 'scale(1)'
                  }}
                >
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>👩</div>
                  Female
                </button>

                <button
                  type="button"
                  onClick={() => setGender('non-binary')}
                  style={{
                    padding: '16px 12px',
                    border: gender === 'non-binary' ? '3px solid #9C27B0' : '2px solid #e2e8f0',
                    borderRadius: '12px',
                    background: gender === 'non-binary' 
                      ? 'linear-gradient(135deg, rgba(156, 39, 176, 0.15), rgba(156, 39, 176, 0.05))' 
                      : 'white',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    fontSize: '14px',
                    fontWeight: gender === 'non-binary' ? '700' : '500',
                    color: gender === 'non-binary' ? '#9C27B0' : '#4a5568',
                    boxShadow: gender === 'non-binary' ? '0 4px 12px rgba(156, 39, 176, 0.25)' : '0 2px 4px rgba(0,0,0,0.05)',
                    transform: gender === 'non-binary' ? 'scale(1.02)' : 'scale(1)'
                  }}
                >
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>✨</div>
                  Non-Binary
                </button>
              </div>
            </div>

            {/* Age & Country - Side by Side */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1.8fr',
              gap: '16px',
              marginBottom: '24px'
            }}>
              {/* Age Section */}
              <div>
                <h3 style={{ 
                  color: error && (!age || age < 18 || age > 100) ? '#E53E3E' : '#764ba2', 
                  marginBottom: '12px',
                  fontSize: '15px',
                  fontWeight: '700',
                  transition: 'color 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span style={{ fontSize: '20px' }}>🎂</span> Age
                  {error && (!age || age < 18 || age > 100) && <span style={{ fontSize: '11px', color: '#E53E3E' }}>⚠️</span>}
                </h3>
                
                <select
                  className="input"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  style={{
                    fontSize: '15px',
                    textAlign: 'center',
                    padding: '14px 12px',
                    width: '100%',
                    cursor: 'pointer',
                    fontWeight: '600',
                    border: error && (!age || age < 18 || age > 100) 
                      ? '2px solid #E53E3E' 
                      : '2px solid #e2e8f0',
                    borderRadius: '12px',
                    background: darkMode ? 'rgba(255,255,255,0.05)' : 'white',
                    color: darkMode ? '#e2e8f0' : '#2d3748',
                    transition: 'all 0.3s'
                  }}
                >
                  {Array.from({ length: 83 }, (_, i) => i + 18).map(ageOption => (
                    <option key={ageOption} value={ageOption}>
                      {ageOption}
                    </option>
                  ))}
                </select>
              </div>

              {/* Country Section */}
              <div style={{ position: 'relative' }}>
                <h3 style={{ 
                  color: error && !country ? '#E53E3E' : '#667eea', 
                  marginBottom: '12px',
                  fontSize: '15px',
                  fontWeight: '700',
                  transition: 'color 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span style={{ fontSize: '20px' }}>🌍</span> Country
                  {error && !country && <span style={{ fontSize: '11px', color: '#E53E3E' }}>⚠️</span>}
                </h3>
                
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="input"
                    placeholder={autoDetectingCountry ? "Detecting..." : "Search countries..."}
                    value={countrySearch}
                    onChange={handleCountryInputChange}
                    onFocus={() => setShowCountrySuggestions(true)}
                    disabled={autoDetectingCountry}
                    style={{
                      fontSize: '15px',
                      padding: '14px 16px',
                      width: '100%',
                      border: error && !country 
                        ? '2px solid #E53E3E' 
                        : '2px solid #e2e8f0',
                      borderRadius: '12px',
                      fontWeight: '500',
                      background: darkMode ? 'rgba(255,255,255,0.05)' : 'white',
                      color: darkMode ? '#e2e8f0' : '#2d3748',
                      transition: 'all 0.3s'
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
                      background: darkMode ? 'rgba(26, 26, 46, 0.98)' : 'white',
                      border: '2px solid #667eea',
                      borderRadius: '12px',
                      marginTop: '8px',
                      boxShadow: '0 8px 24px rgba(102, 126, 234, 0.3)',
                      zIndex: 1000
                    }}>
                      {filteredCountries.map(countryOption => (
                        <div
                          key={countryOption}
                          onClick={() => handleCountrySelect(countryOption)}
                          style={{
                            padding: '12px 16px',
                            cursor: 'pointer',
                            borderBottom: darkMode 
                              ? '1px solid rgba(255,255,255,0.1)' 
                              : '1px solid #f7fafc',
                            fontSize: '14px',
                            transition: 'background 0.2s',
                            fontWeight: '500',
                            color: darkMode ? '#e2e8f0' : '#2d3748'
                          }}
                          onMouseEnter={(e) => e.target.style.background = 'rgba(102, 126, 234, 0.15)'}
                          onMouseLeave={(e) => e.target.style.background = 'transparent'}
                        >
                          {countryOption}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* City/Region - Full Width */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ 
                color: darkMode ? '#cbd5e0' : '#764ba2', 
                marginBottom: '12px',
                fontSize: '15px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span style={{ fontSize: '20px' }}>📍</span> City/Region <span style={{ fontSize: '12px', fontWeight: '500', opacity: 0.7 }}>(Optional)</span>
              </h3>
              
              <input
                type="text"
                className="input"
                placeholder="e.g., New York, California, London"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                style={{
                  fontSize: '15px',
                  padding: '14px 16px',
                  width: '100%',
                  border: '2px solid #e2e8f0',
                  borderRadius: '12px',
                  fontWeight: '500',
                  background: darkMode ? 'rgba(255,255,255,0.05)' : 'white',
                  color: darkMode ? '#e2e8f0' : '#2d3748',
                  transition: 'all 0.3s'
                }}
              />
              <p style={{ 
                fontSize: '12px', 
                color: darkMode ? 'rgba(203, 213, 224, 0.7)' : '#764ba2', 
                marginTop: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                opacity: 0.8
              }}>
                <span>💡</span> Helps find matches nearby
              </p>
            </div>

            {/* Motivational Banner */}
            <div style={{
              margin: '32px -28px',
              padding: '24px',
              background: 'linear-gradient(90deg, rgba(102, 126, 234, 0.1), rgba(233, 30, 99, 0.1), rgba(102, 126, 234, 0.1))',
              borderTop: '2px solid rgba(102, 126, 234, 0.2)',
              borderBottom: '2px solid rgba(102, 126, 234, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px'
            }}>
              <div style={{ fontSize: '32px' }}>✨</div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '16px', fontWeight: '700', color: '#667eea', marginBottom: '4px' }}>
                  Your Perfect Match Awaits
                </div>
                <div style={{ fontSize: '13px', color: '#718096' }}>
                  Join now and start your journey to finding true love
                </div>
              </div>
              <div style={{ fontSize: '32px' }}>💫</div>
            </div>


            <div style={{ 
              display: 'flex', 
              gap: '12px',
              marginTop: '28px',
              flexDirection: 'column',
              padding: '20px',
              borderRadius: '12px',
              border: error ? '2px solid #E53E3E' : '2px solid transparent',
              background: error ? 'rgba(229, 62, 62, 0.05)' : 'rgba(102, 126, 234, 0.05)',
              transition: 'all 0.3s ease'
            }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => handleContinue('signup')}
                  className="btn btn-primary pulse"
                  style={{
                    flex: 1,
                    padding: '16px 24px',
                    fontSize: '16px',
                    fontWeight: '700',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    backgroundSize: '200% 200%',
                    animation: 'gradientShift 3s ease infinite',
                    color: 'white',
                    boxShadow: '0 8px 24px rgba(102, 126, 234, 0.4)',
                    transform: 'translateY(0)',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 12px 32px rgba(102, 126, 234, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 8px 24px rgba(102, 126, 234, 0.4)';
                  }}
                >
                  🚀 Sign Up Free
                </button>

                <button
                  onClick={() => handleContinue('login')}
                  className="btn btn-secondary"
                  style={{
                    flex: 1,
                    padding: '16px 24px',
                    fontSize: '16px',
                    fontWeight: '700',
                    background: darkMode ? 'rgba(102, 126, 234, 0.1)' : 'rgba(102, 126, 234, 0.05)',
                    color: darkMode ? '#fff' : '#667eea',
                    border: darkMode ? '2px solid rgba(102, 126, 234, 0.5)' : '2px solid #667eea',
                    borderRadius: '12px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    transform: 'translateY(0)',
                    transition: 'all 0.3s ease',
                    backdropFilter: 'blur(10px)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
                    e.target.style.color = 'white';
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 8px 24px rgba(102, 126, 234, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = darkMode ? 'rgba(102, 126, 234, 0.1)' : 'rgba(102, 126, 234, 0.05)';
                    e.target.style.color = darkMode ? '#fff' : '#667eea';
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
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
                    padding: '14px 20px',
                    fontSize: '15px',
                    fontWeight: '600',
                    background: 'white',
                    color: '#764ba2',
                    border: '2px dashed #764ba2',
                    borderRadius: '10px',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.borderStyle = 'solid';
                    e.target.style.background = 'rgba(118, 75, 162, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.borderStyle = 'dashed';
                    e.target.style.background = 'white';
                  }}
                >
                  👤 Continue as Guest
                </button>
              ) : (
                <form onSubmit={handleGuestLogin} style={{ width: '100%' }}>
                  <div style={{ 
                    background: 'white',
                    padding: '20px',
                    borderRadius: '10px',
                    border: '2px solid #764ba2'
                  }}>
                    <p style={{ color: '#4a5568', fontSize: '14px', margin: '0 0 12px 0', textAlign: 'center', fontWeight: '600' }}>
                      Enter your name (Optional)
                    </p>
                    <input
                      type="text"
                      className="input"
                      placeholder="Your name (optional)"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      maxLength={20}
                      style={{ 
                        marginBottom: '12px',
                        border: '2px solid #e2e8f0',
                        borderRadius: '8px',
                        fontWeight: '500'
                      }}
                    />
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button 
                        type="button"
                        onClick={() => { setShowGuestNameInput(false); setGuestName(''); }}
                        className="btn btn-secondary"
                        style={{ 
                          flex: 1,
                          padding: '12px',
                          borderRadius: '8px',
                          fontWeight: '600'
                        }}
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        className="btn btn-primary"
                        style={{ 
                          flex: 1,
                          padding: '12px',
                          borderRadius: '8px',
                          fontWeight: '700',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                        }}
                        disabled={loading}
                      >
                        {loading ? '⏳ Loading...' : '✨ Continue'}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>


            <p style={{ 
              marginTop: '16px', 
              color: darkMode ? '#a0aec0' : '#718096', 
              fontSize: '11px',
              textAlign: 'center'
            }}>
              By continuing, you agree to our Terms & Privacy Policy
            </p>
          </div>

          {/* Features & Social Proof Below Form */}
          <div style={{ marginTop: '40px' }}>
            {/* Premium Upsell - Eye-Catching */}
            <div className="glow" style={{
              position: 'relative',
              overflow: 'hidden',
              marginBottom: '32px'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #E91E63 100%)',
                backgroundSize: '200% 200%',
                animation: 'gradientShift 5s ease infinite',
                borderRadius: '20px',
                padding: '32px 24px',
                textAlign: 'center',
                position: 'relative',
                boxShadow: '0 20px 60px rgba(102, 126, 234, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.2)'
              }}>
                {/* Decorative elements */}
                <div style={{
                  position: 'absolute',
                  top: '-50px',
                  right: '-50px',
                  width: '200px',
                  height: '200px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(255, 255, 255, 0.1), transparent)',
                  filter: 'blur(30px)'
                }} />
                <div style={{
                  position: 'absolute',
                  bottom: '-30px',
                  left: '-30px',
                  width: '150px',
                  height: '150px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(255, 215, 0, 0.2), transparent)',
                  filter: 'blur(40px)'
                }} />
                
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div className="bounce" style={{
                    fontSize: '48px',
                    marginBottom: '12px',
                    filter: 'drop-shadow(0 4px 12px rgba(0, 0, 0, 0.3))'
                  }}>⭐</div>
                  <h3 style={{
                    color: 'white',
                    fontSize: '28px',
                    fontWeight: '800',
                    marginBottom: '16px',
                    textShadow: '0 2px 10px rgba(0, 0, 0, 0.2)'
                  }}>Unlock Premium Features</h3>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '8px',
                    marginBottom: '24px',
                    color: 'white'
                  }}>
                    <div style={{ fontSize: '14px', fontWeight: '600' }}>✨ Unlimited Likes</div>
                    <div style={{ fontSize: '14px', fontWeight: '600' }}>👀 See Who Liked You</div>
                    <div style={{ fontSize: '14px', fontWeight: '600' }}>🚀 Profile Boost</div>
                    <div style={{ fontSize: '14px', fontWeight: '600' }}>🎯 Ad-Free Experience</div>
                  </div>
                  <button className="pulse" style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                    color: '#000',
                    padding: '16px 40px',
                    borderRadius: '30px',
                    border: 'none',
                    fontSize: '18px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    boxShadow: '0 8px 24px rgba(255, 215, 0, 0.5)',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.transform = 'scale(1.08) translateY(-2px)';
                    e.target.style.boxShadow = '0 12px 32px rgba(255, 215, 0, 0.7)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = 'scale(1) translateY(0)';
                    e.target.style.boxShadow = '0 8px 24px rgba(255, 215, 0, 0.5)';
                  }}
                  >
                    💎 Get Premium - $9.99/mo
                  </button>
                  <p style={{
                    color: 'rgba(255, 255, 255, 0.9)',
                    fontSize: '12px',
                    marginTop: '12px',
                    fontWeight: '500'
                  }}>Cancel anytime • 7-day money-back guarantee</p>
                </div>
              </div>
            </div>

            {/* Key Features */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '16px',
            marginBottom: '32px'
          }}>
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🎯</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#667eea', marginBottom: '4px' }}>
                Smart Matching
              </div>
              <div style={{ fontSize: '12px', color: '#718096' }}>
                AI-powered algorithms
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔐</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#E91E63', marginBottom: '4px' }}>
                Safe & Private
              </div>
              <div style={{ fontSize: '12px', color: '#718096' }}>
                Data protected
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>⚡</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#764ba2', marginBottom: '4px' }}>
                Instant Connect
              </div>
              <div style={{ fontSize: '12px', color: '#718096' }}>
                Real-time chat
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>✅</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#10B981', marginBottom: '4px' }}>
                Verified Users
              </div>
              <div style={{ fontSize: '12px', color: '#718096' }}>
                Real people only
              </div>
            </div>
          </div>

          {/* Love Quotes Section */}
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '28px',
            marginBottom: '24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            border: '1px solid rgba(102, 126, 234, 0.2)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '36px', marginBottom: '16px' }}>💕</div>
            <blockquote style={{
              fontSize: '16px',
              fontStyle: 'italic',
              color: '#4a5568',
              marginBottom: '8px',
              lineHeight: '1.6',
              fontWeight: '500'
            }}>
              "Love is composed of a single soul inhabiting two bodies."
            </blockquote>
            <p style={{ fontSize: '13px', color: '#718096' }}>— Aristotle</p>
          </div>

          {/* Trust Indicators */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08), rgba(118, 75, 162, 0.08))',
            borderRadius: '12px',
            padding: '24px',
            textAlign: 'center',
            border: '2px solid rgba(102, 126, 234, 0.15)'
          }}>
            <div style={{ fontSize: '28px', marginBottom: '12px' }}>💝 🌟 💕</div>
            <div style={{ fontSize: '18px', fontWeight: '700', color: '#667eea', marginBottom: '8px' }}>
              Join Thousands Finding Love
            </div>
            <div style={{ fontSize: '13px', color: '#718096', marginBottom: '16px' }}>
              Safe • Secure • Free to Start
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '24px',
              flexWrap: 'wrap'
            }}>
              <div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#667eea' }}>10K+</div>
                <div style={{ fontSize: '12px', color: '#718096' }}>Active Users</div>
              </div>
              <div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#E91E63' }}>5K+</div>
                <div style={{ fontSize: '12px', color: '#718096' }}>Matches Made</div>
              </div>
              <div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#10B981' }}>4.8★</div>
                <div style={{ fontSize: '12px', color: '#718096' }}>User Rating</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
