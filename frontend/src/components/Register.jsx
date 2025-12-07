import React, { useState } from 'react';
import { authAPI } from '../api';

export default function Register({ onRegister, onSwitchToLogin, prefilledData, onBack }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    age: prefilledData?.age || '',
    gender: prefilledData?.gender || '',
    bio: '',
    country: prefilledData?.country || '',
    location: prefilledData?.location || '',
    interests: '',
    profilePicture: '',
    // Safety/Character questions
    relationshipGoal: '',
    respectWomen: '',
    conflictResolution: '',
    verifyIdentity: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showGuestNameInput, setShowGuestNameInput] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [currentStep, setCurrentStep] = useState(0); // Step 0: Community Selection, Step 1: Basic Info, Step 2: Character Questions
  const [selectedCommunity, setSelectedCommunity] = useState(null); // null, 'college_student', 'alumni', 'young_professional', 'general'
  const [countrySearch, setCountrySearch] = useState(prefilledData?.country || '');
  const [showCountrySuggestions, setShowCountrySuggestions] = useState(false);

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
      setFormData({ ...formData, country: '' });
    }
  };

  const handleCountrySelect = (selectedCountry) => {
    setFormData({ ...formData, country: selectedCountry });
    setCountrySearch(selectedCountry);
    setShowCountrySuggestions(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Step 0: Community selection - just move to step 1
    if (currentStep === 0) {
      if (!selectedCommunity) {
        setError('Please select how you want to join');
        return;
      }
      setCurrentStep(1);
      return;
    }

    // Step 1 validation
    if (currentStep === 1) {
      if (!formData.email || !formData.password || !formData.name || !formData.age || !formData.gender || !formData.country) {
        setError('Please fill in all required fields (including country)');
        return;
      }
      setCurrentStep(2); // Move to character questions
      return;
    }

    // Step 2 - Submit registration
    setLoading(true);

    try {
      const response = await authAPI.register({
        ...formData,
        age: parseInt(formData.age),
        interests: formData.interests ? formData.interests.split(',').map(i => i.trim()) : [],
        profile_picture: formData.profilePicture,
        community_type: selectedCommunity
      });
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('loginTime', Date.now().toString());
      onRegister(response.data.user);
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLoginClick = () => {
    setShowGuestNameInput(true);
  };

  const handleGuestLogin = async (e) => {
    e.preventDefault();
    if (!guestName.trim()) {
      setError('Please enter a name');
      return;
    }

    setError('');
    setLoading(true);

    try {
      console.log('Calling guest API with name:', guestName.trim());
      const response = await authAPI.guest({ name: guestName.trim() });
      console.log('Guest login response:', response.data);
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('loginTime', Date.now().toString());
      
      onRegister(response.data.user);
    } catch (err) {
      console.error('Guest login error:', err);
      setError(err.response?.data?.error || 'Guest login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: currentStep === 0 ? '800px' : '500px', margin: '50px auto' }}>
        <button
          onClick={() => {
            if (currentStep === 2) {
              setCurrentStep(1);
            } else if (currentStep === 1) {
              setCurrentStep(0);
            } else {
              onBack();
            }
          }}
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
          ← {currentStep === 2 ? 'Back to Basic Info' : currentStep === 1 ? 'Back to Community Selection' : 'Back'}
        </button>

        {/* Progress Indicator */}
        {currentStep > 0 && (
          <div style={{ marginBottom: '20px', display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <div style={{
              width: '40px',
              height: '4px',
              borderRadius: '2px',
              background: currentStep >= 1 ? '#4A90E2' : '#e2e8f0'
            }} />
            <div style={{
              width: '40px',
              height: '4px',
              borderRadius: '2px',
              background: currentStep >= 2 ? '#4A90E2' : '#e2e8f0'
            }} />
          </div>
        )}

        <h1 style={{ marginBottom: '24px', textAlign: 'center', background: 'linear-gradient(135deg, #4A90E2, #E91E63)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', fontWeight: '700' }}>
          {currentStep === 0 ? 'Choose How to Join' : currentStep === 1 ? 'Create Account' : 'Safety & Character'}
        </h1>

        {currentStep === 2 && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            <p style={{ color: '#4a5568', fontSize: '14px', margin: 0, lineHeight: '1.6' }}>
              🛡️ <strong>Building a Safe Community</strong><br/>
              Help us create a respectful environment where everyone feels secure
            </p>
          </div>
        )}
        
        {error && <div className="error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          {/* Step 0: Community Selection with Advantages */}
          {currentStep === 0 && (
            <div style={{ marginBottom: '24px' }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '20px',
                marginBottom: '20px'
              }}>
                {/* Student Community Card */}
                <div
                  onClick={() => setSelectedCommunity('college_student')}
                  style={{
                    border: selectedCommunity === 'college_student' ? '3px solid #4A90E2' : '2px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '24px',
                    cursor: 'pointer',
                    background: selectedCommunity === 'college_student' 
                      ? 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(102, 126, 234, 0.1))'
                      : '#fff',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    boxShadow: selectedCommunity === 'college_student' ? '0 8px 20px rgba(74, 144, 226, 0.2)' : '0 2px 8px rgba(0,0,0,0.05)'
                  }}
                >
                  {selectedCommunity === 'college_student' && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: '#4A90E2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '14px',
                      fontWeight: 'bold'
                    }}>
                      ✓
                    </div>
                  )}
                  
                  <div style={{ fontSize: '48px', marginBottom: '16px', textAlign: 'center' }}>🎓</div>
                  <h3 style={{ 
                    fontSize: '20px', 
                    fontWeight: '700', 
                    marginBottom: '12px',
                    textAlign: 'center',
                    color: '#2d3748'
                  }}>
                    Student Community
                  </h3>
                  
                  <div style={{ 
                    background: 'linear-gradient(135deg, #667eea, #764ba2)',
                    color: '#fff',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: '600',
                    textAlign: 'center',
                    marginBottom: '16px'
                  }}>
                    ⭐ RECOMMENDED FOR STUDENTS
                  </div>

                  <div style={{ fontSize: '14px', color: '#4a5568', lineHeight: '1.6' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Verified .edu Email</strong> - Meet only real students from your campus</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Campus-Specific Matching</strong> - Connect with students from your university</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Student Events & Activities</strong> - Join campus meetups and group dates</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Student Pricing</strong> - Premium at $9.99/mo (vs $14.99 for general)</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Verified Badge</strong> - Show you're a real verified student</span>
                    </div>
                  </div>
                </div>

                {/* General Community Card */}
                <div
                  onClick={() => setSelectedCommunity('general')}
                  style={{
                    border: selectedCommunity === 'general' ? '3px solid #E91E63' : '2px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '24px',
                    cursor: 'pointer',
                    background: selectedCommunity === 'general' 
                      ? 'linear-gradient(135deg, rgba(233, 30, 99, 0.1), rgba(244, 114, 182, 0.1))'
                      : '#fff',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    boxShadow: selectedCommunity === 'general' ? '0 8px 20px rgba(233, 30, 99, 0.2)' : '0 2px 8px rgba(0,0,0,0.05)'
                  }}
                >
                  {selectedCommunity === 'general' && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: '#E91E63',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '14px',
                      fontWeight: 'bold'
                    }}>
                      ✓
                    </div>
                  )}
                  
                  <div style={{ fontSize: '48px', marginBottom: '16px', textAlign: 'center' }}>👤</div>
                  <h3 style={{ 
                    fontSize: '20px', 
                    fontWeight: '700', 
                    marginBottom: '12px',
                    textAlign: 'center',
                    color: '#2d3748'
                  }}>
                    General Community
                  </h3>
                  
                  <div style={{ 
                    background: '#e2e8f0',
                    color: '#4a5568',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: '600',
                    textAlign: 'center',
                    marginBottom: '16px'
                  }}>
                    FOR EVERYONE
                  </div>

                  <div style={{ fontSize: '14px', color: '#4a5568', lineHeight: '1.6' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>No Verification Required</strong> - Sign up instantly without .edu email</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Open to All Ages</strong> - Meet people from 18 to 100+</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Broader Matching Pool</strong> - Connect with everyone on the platform</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                      <span style={{ color: '#48bb78', fontSize: '16px', flexShrink: 0 }}>✓</span>
                      <span><strong>Standard Features</strong> - All basic dating features included</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: '#718096', fontSize: '16px', flexShrink: 0 }}>•</span>
                      <span style={{ color: '#718096' }}>Premium pricing: $14.99/mo</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="btn"
                disabled={!selectedCommunity}
                style={{
                  width: '100%',
                  opacity: selectedCommunity ? 1 : 0.5,
                  cursor: selectedCommunity ? 'pointer' : 'not-allowed'
                }}
              >
                Continue →
              </button>

              <div style={{
                marginTop: '20px',
                padding: '16px',
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1))',
                borderRadius: '12px',
                border: '1px solid rgba(102, 126, 234, 0.2)',
                textAlign: 'center'
              }}>
                <p style={{ fontSize: '14px', color: '#4a5568', margin: 0, lineHeight: '1.6' }}>
                  💡 <strong>Pro Tip:</strong> Student accounts get campus-exclusive features and lower pricing. 
                  You can always switch to General later if you graduate or prefer broader matching.
                </p>
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <>
              <input
                type="text"
                className="input"
                placeholder="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              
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
                minLength="6"
              />
              
              <select
                className="input"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                required
              >
                <option value="">Select Age</option>
                {Array.from({ length: 83 }, (_, i) => i + 18).map(ageOption => (
                  <option key={ageOption} value={ageOption}>
                    {ageOption} years
                  </option>
                ))}
              </select>
              
              <select
                className="input"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                required
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="non-binary">Gender Neutral</option>
                <option value="other">Other</option>
              </select>

              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Type to search for your country *"
                  value={countrySearch}
                  onChange={handleCountryInputChange}
                  onFocus={() => !prefilledData?.country && setShowCountrySuggestions(true)}
                  required
                  disabled={prefilledData?.country}
                  style={prefilledData?.country ? { background: '#f7fafc', cursor: 'not-allowed' } : {}}
                />
                {showCountrySuggestions && filteredCountries.length > 0 && !prefilledData?.country && (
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

              <input
                type="text"
                className="input"
                placeholder="City/Region (Optional, e.g., New York, California)"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                disabled={prefilledData?.location}
                style={prefilledData?.location ? { background: '#f7fafc', cursor: 'not-allowed' } : {}}
              />

              <textarea
                className="input"
                placeholder="Bio - Tell us about yourself"
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                rows="3"
              />

              <input
                type="text"
                className="input"
                placeholder="Interests (comma separated, e.g., Music, Travel, Sports)"
                value={formData.interests}
                onChange={(e) => setFormData({ ...formData, interests: e.target.value })}
              />

              <input
                type="url"
                className="input"
                placeholder="Profile Picture URL (optional)"
                value={formData.profilePicture}
                onChange={(e) => setFormData({ ...formData, profilePicture: e.target.value })}
              />
            </>
          )}

          {currentStep === 2 && (
            <>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#4a5568' }}>
                  What are you looking for on this platform? *
                </label>
                <select
                  className="input"
                  value={formData.relationshipGoal}
                  onChange={(e) => setFormData({ ...formData, relationshipGoal: e.target.value })}
                  required
                >
                  <option value="">Select an option</option>
                  <option value="serious">Serious relationship</option>
                  <option value="dating">Casual dating</option>
                  <option value="friends">Making friends</option>
                  <option value="unsure">Not sure yet</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#4a5568' }}>
                  Do you commit to treating all users with respect, especially women? *
                </label>
                <select
                  className="input"
                  value={formData.respectWomen}
                  onChange={(e) => setFormData({ ...formData, respectWomen: e.target.value })}
                  required
                >
                  <option value="">Select an option</option>
                  <option value="yes">Yes, absolutely</option>
                  <option value="no">No</option>
                </select>
                {formData.respectWomen === 'no' && (
                  <p style={{ color: '#e53e3e', fontSize: '14px', marginTop: '8px' }}>
                    ⚠️ Respect is mandatory on our platform
                  </p>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#4a5568' }}>
                  How do you typically handle conflicts or disagreements? *
                </label>
                <select
                  className="input"
                  value={formData.conflictResolution}
                  onChange={(e) => setFormData({ ...formData, conflictResolution: e.target.value })}
                  required
                >
                  <option value="">Select an option</option>
                  <option value="calm-discussion">Calm discussion and understanding</option>
                  <option value="compromise">Find a middle ground/compromise</option>
                  <option value="need-space">Take space and revisit later</option>
                  <option value="avoid">Prefer to avoid conflicts</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#4a5568' }}>
                  Are you willing to verify your identity for increased safety? *
                </label>
                <select
                  className="input"
                  value={formData.verifyIdentity}
                  onChange={(e) => setFormData({ ...formData, verifyIdentity: e.target.value })}
                  required
                >
                  <option value="">Select an option</option>
                  <option value="yes">Yes, I'm open to it</option>
                  <option value="maybe">Maybe later</option>
                  <option value="no">No, I prefer to stay anonymous</option>
                </select>
              </div>

              <div style={{
                background: '#F0FFF4',
                border: '1px solid #9AE6B4',
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '20px'
              }}>
                <p style={{ color: '#2F855A', fontSize: '13px', margin: 0, lineHeight: '1.5' }}>
                  ✅ These answers help create a safer community and will be visible on your profile to build trust
                </p>
              </div>
            </>
          )}
          
          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%' }} 
            disabled={loading || (currentStep === 2 && formData.respectWomen === 'no')}
          >
            {loading ? 'Creating Account...' : (currentStep === 1 ? 'Next: Safety Questions →' : 'Complete Sign Up')}
          </button>
        </form>

        {currentStep === 1 && (
          <>
            <div style={{ margin: '16px 0', textAlign: 'center', color: '#718096' }}>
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
                    Enter your name (will appear as "Stranger [Your Name]")
                  </p>
                  <input
                    type="text"
                    className="input"
                    placeholder="Your name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    required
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

            <p style={{ marginTop: '16px', textAlign: 'center', color: '#718096' }}>
              Already have an account?{' '}
              <span 
                onClick={onSwitchToLogin} 
                style={{ color: '#4A90E2', cursor: 'pointer', fontWeight: '600' }}
              >
                Login
              </span>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
