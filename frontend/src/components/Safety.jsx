import React, { useState, useEffect } from 'react';
import { safetyAPI } from '../api';

export default function Safety() {
  const [activeTab, setActiveTab] = useState('tips');
  const [tips, setTips] = useState([]);
  const [resources, setResources] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
    if (activeTab === 'tips') fetchTips();
    if (activeTab === 'resources') fetchResources();
    if (activeTab === 'emergency') fetchEmergencyContacts();
    if (activeTab === 'blocked') fetchBlockedUsers();
  }, [activeTab]);

  const fetchTips = async () => {
    try {
      const response = await safetyAPI.getTips();
      setTips(response.data.tips);
    } catch (err) {
      setError('Failed to load safety tips');
    }
  };

  const fetchResources = async () => {
    try {
      const response = await safetyAPI.getResources();
      setResources(response.data.resources);
    } catch (err) {
      setError('Failed to load resources');
    }
  };

  const fetchEmergencyContacts = async () => {
    try {
      const response = await safetyAPI.getEmergencyContacts();
      setEmergencyContacts(response.data.contacts);
    } catch (err) {
      setError('Failed to load emergency contacts');
    }
  };

  const fetchBlockedUsers = async () => {
    try {
      const response = await safetyAPI.getBlocked();
      setBlockedUsers(response.data.blockedUsers);
    } catch (err) {
      setError('Failed to load blocked users');
    }
  };

  const [contactForm, setContactForm] = useState({ name: '', phone: '', email: '', relationship: '' });

  const handleAddContact = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await safetyAPI.addEmergencyContact(contactForm);
      setSuccess('Emergency contact added successfully!');
      setContactForm({ name: '', phone: '', email: '', relationship: '' });
      fetchEmergencyContacts();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add contact');
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!confirm('Are you sure you want to remove this contact?')) return;

    try {
      await safetyAPI.deleteEmergencyContact(contactId);
      setSuccess('Contact removed successfully!');
      fetchEmergencyContacts();
    } catch (err) {
      setError('Failed to remove contact');
    }
  };

  const handleUnblock = async (userId) => {
    try {
      await safetyAPI.unblock(userId);
      setSuccess('User unblocked successfully!');
      fetchBlockedUsers();
    } catch (err) {
      setError('Failed to unblock user');
    }
  };

  return (
    <div className="container">
      <h2 style={{ background: 'linear-gradient(135deg, #4A90E2, #E91E63)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', marginBottom: '24px', fontWeight: '700', fontSize: '28px' }}>Safety Center</h2>

      <div className="card" style={{ marginBottom: '0' }}>
        <div style={{ display: 'flex', gap: '16px', borderBottom: '2px solid #e2e8f0', marginBottom: '24px' }}>
          {['tips', 'resources', 'emergency', 'blocked'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 24px',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                borderBottom: activeTab === tab ? '3px solid #4A90E2' : 'none',
                color: activeTab === tab ? '#4A90E2' : '#718096',
                fontWeight: activeTab === tab ? '600' : '400',
              }}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        {activeTab === 'tips' && (
          <div>
            {tips.map((tipCategory, idx) => (
              <div key={idx} style={{ marginBottom: '24px' }}>
                <h3 style={{ background: 'linear-gradient(135deg, #4A90E2, #E91E63)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', marginBottom: '12px', fontWeight: '600' }}>{tipCategory.category}</h3>
                <ul style={{ listStyle: 'disc', paddingLeft: '24px' }}>
                  {tipCategory.tips.map((tip, tipIdx) => (
                    <li key={tipIdx} style={{ marginBottom: '8px', color: '#4a5568' }}>
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'resources' && (
          <div>
            {resources.map((resource, idx) => (
              <div key={idx} className="card" style={{ background: '#f7fafc', marginBottom: '16px' }}>
                <h3 style={{ background: 'linear-gradient(135deg, #4A90E2, #E91E63)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', marginBottom: '8px', fontWeight: '600' }}>{resource.name}</h3>
                <p style={{ color: '#4a5568', marginBottom: '8px' }}>{resource.description}</p>
                <p style={{ fontWeight: '600', marginBottom: '4px' }}>📞 {resource.phone}</p>
                <a 
                  href={resource.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ color: '#4A90E2', textDecoration: 'none', fontWeight: '600' }}
                >
                  🌐 Visit Website
                </a>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'emergency' && (
          <div>
            <h3 style={{ marginBottom: '16px' }}>Emergency Contacts</h3>
            
            <form onSubmit={handleAddContact} style={{ marginBottom: '24px' }}>
              <input
                type="text"
                className="input"
                placeholder="Name"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                required
              />
              <input
                type="tel"
                className="input"
                placeholder="Phone Number"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                required
              />
              <input
                type="email"
                className="input"
                placeholder="Email (optional)"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              />
              <input
                type="text"
                className="input"
                placeholder="Relationship (e.g., Friend, Family)"
                value={contactForm.relationship}
                onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })}
              />
              <button type="submit" className="btn btn-primary">Add Contact</button>
            </form>

            {emergencyContacts.length === 0 ? (
              <p style={{ color: '#718096', textAlign: 'center' }}>No emergency contacts added yet</p>
            ) : (
              emergencyContacts.map((contact) => (
                <div key={contact.id} className="card" style={{ background: '#f7fafc', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4>{contact.name}</h4>
                    <p style={{ color: '#718096' }}>📞 {contact.phone}</p>
                    {contact.email && <p style={{ color: '#718096' }}>📧 {contact.email}</p>}
                    {contact.relationship && <p style={{ color: '#718096' }}>Relationship: {contact.relationship}</p>}
                  </div>
                  <button 
                    onClick={() => handleDeleteContact(contact.id)}
                    className="btn btn-danger"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'blocked' && (
          <div>
            <h3 style={{ marginBottom: '16px' }}>Blocked Users</h3>
            {blockedUsers.length === 0 ? (
              <p style={{ color: '#718096', textAlign: 'center' }}>No blocked users</p>
            ) : (
              blockedUsers.map((user) => (
                <div key={user.id} className="card" style={{ background: '#f7fafc', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <img 
                      src={user.profile_picture || getDefaultProfilePicture(user.gender)} 
                      alt={`Blocked user ${user.name} - blocked on ${new Date(user.blocked_at).toLocaleDateString()}`}
                      style={{ width: '50px', height: '50px', borderRadius: '50%' }}
                    />
                    <div>
                      <h4>{user.name}</h4>
                      <p style={{ color: '#718096', fontSize: '14px' }}>
                        Blocked on {new Date(user.blocked_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleUnblock(user.id)}
                    className="btn btn-secondary"
                  >
                    Unblock
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
