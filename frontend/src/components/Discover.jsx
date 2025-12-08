import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileAPI, friendsAPI, messagesAPI } from '../api';
import io from 'socket.io-client';
import styles from './Discover.module.css';

const API_URL = 'http://localhost:5000';

export default function Discover() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGenderTab, setActiveGenderTab] = useState('all');
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(100);
  const [viewMode, setViewMode] = useState('list'); // 'grid' or 'list'
  const [sendingRequest, setSendingRequest] = useState(null);
  const [mainTab, setMainTab] = useState('discover'); // 'discover', 'inbox', or 'friends'
  
  // Inbox subtabs and pinning
  const [inboxSubTab, setInboxSubTab] = useState('all'); // 'all' or 'friends'
  const [pinnedConversations, setPinnedConversations] = useState(() => {
    const saved = localStorage.getItem('pinnedConversations');
    return saved ? JSON.parse(saved) : [];
  });
  
  // Friends state
  const [friendRequests, setFriendRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  
  // Inbox/Messages state
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const [typingUsers, setTypingUsers] = useState({});
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const currentUser = useMemo(() => JSON.parse(localStorage.getItem('user') || '{}'), []);

  // Helper function to get default profile picture based on gender
  const getDefaultProfilePicture = (gender) => {
    const defaultImages = {
      'male': 'https://ui-avatars.com/api/?name=Male+User&background=4A90E2&color=fff&size=300&bold=true&format=svg',
      'female': 'https://ui-avatars.com/api/?name=Female+User&background=E91E63&color=fff&size=300&bold=true&format=svg',
      'non-binary': 'https://ui-avatars.com/api/?name=User&background=9C27B0&color=fff&size=300&bold=true&format=svg'
    };
    return defaultImages[gender] || 'https://ui-avatars.com/api/?name=User&background=718096&color=fff&size=300&bold=true&format=svg';
  };

  // Helper function to get country flag emoji
  const getCountryFlag = (country) => {
    if (!country) return '🌍';
    
    const countryFlags = {
      'afghanistan': '🇦🇫', 'albania': '🇦🇱', 'algeria': '🇩🇿', 'andorra': '🇦🇩', 'angola': '🇦🇴',
      'argentina': '🇦🇷', 'armenia': '🇦🇲', 'australia': '🇦🇺', 'austria': '🇦🇹', 'azerbaijan': '🇦🇿',
      'bahamas': '🇧🇸', 'bahrain': '🇧🇭', 'bangladesh': '🇧🇩', 'barbados': '🇧🇧', 'belarus': '🇧🇾',
      'belgium': '🇧🇪', 'belize': '🇧🇿', 'benin': '🇧🇯', 'bhutan': '🇧🇹', 'bolivia': '🇧🇴',
      'bosnia and herzegovina': '🇧🇦', 'botswana': '🇧🇼', 'brazil': '🇧🇷', 'brunei': '🇧🇳', 'bulgaria': '🇧🇬',
      'burkina faso': '🇧🇫', 'burundi': '🇧🇮', 'cambodia': '🇰🇭', 'cameroon': '🇨🇲', 'canada': '🇨🇦',
      'cape verde': '🇨🇻', 'central african republic': '🇨🇫', 'chad': '🇹🇩', 'chile': '🇨🇱', 'china': '🇨🇳',
      'colombia': '🇨🇴', 'comoros': '🇰🇲', 'congo': '🇨🇬', 'costa rica': '🇨🇷', 'croatia': '🇭🇷',
      'cuba': '🇨🇺', 'cyprus': '🇨🇾', 'czech republic': '🇨🇿', 'denmark': '🇩🇰', 'djibouti': '🇩🇯',
      'dominica': '🇩🇲', 'dominican republic': '🇩🇴', 'ecuador': '🇪🇨', 'egypt': '🇪🇬', 'el salvador': '🇸🇻',
      'equatorial guinea': '🇬🇶', 'eritrea': '🇪🇷', 'estonia': '🇪🇪', 'ethiopia': '🇪🇹', 'fiji': '🇫🇯',
      'finland': '🇫🇮', 'france': '🇫🇷', 'gabon': '🇬🇦', 'gambia': '🇬🇲', 'georgia': '🇬🇪',
      'germany': '🇩🇪', 'ghana': '🇬🇭', 'greece': '🇬🇷', 'grenada': '🇬🇩', 'guatemala': '🇬🇹',
      'guinea': '🇬🇳', 'guinea-bissau': '🇬🇼', 'guyana': '🇬🇾', 'haiti': '🇭🇹', 'honduras': '🇭🇳',
      'hungary': '🇭🇺', 'iceland': '🇮🇸', 'india': '🇮🇳', 'indonesia': '🇮🇩', 'iran': '🇮🇷',
      'iraq': '🇮🇶', 'ireland': '🇮🇪', 'israel': '🇮🇱', 'italy': '🇮🇹', 'jamaica': '🇯🇲',
      'japan': '🇯🇵', 'jordan': '🇯🇴', 'kazakhstan': '🇰🇿', 'kenya': '🇰🇪', 'kiribati': '🇰🇮',
      'kuwait': '🇰🇼', 'kyrgyzstan': '🇰🇬', 'laos': '🇱🇦', 'latvia': '🇱🇻', 'lebanon': '🇱🇧',
      'lesotho': '🇱🇸', 'liberia': '🇱🇷', 'libya': '🇱🇾', 'liechtenstein': '🇱🇮', 'lithuania': '🇱🇹',
      'luxembourg': '🇱🇺', 'madagascar': '🇲🇬', 'malawi': '🇲🇼', 'malaysia': '🇲🇾', 'maldives': '🇲🇻',
      'mali': '🇲🇱', 'malta': '🇲🇹', 'marshall islands': '🇲🇭', 'mauritania': '🇲🇷', 'mauritius': '🇲🇺',
      'mexico': '🇲🇽', 'micronesia': '🇫🇲', 'moldova': '🇲🇩', 'monaco': '🇲🇨', 'mongolia': '🇲🇳',
      'montenegro': '🇲🇪', 'morocco': '🇲🇦', 'mozambique': '🇲🇿', 'myanmar': '🇲🇲', 'namibia': '🇳🇦',
      'nauru': '🇳🇷', 'nepal': '🇳🇵', 'netherlands': '🇳🇱', 'new zealand': '🇳🇿', 'nicaragua': '🇳🇮',
      'niger': '🇳🇪', 'nigeria': '🇳🇬', 'north korea': '🇰🇵', 'north macedonia': '🇲🇰', 'norway': '🇳🇴',
      'oman': '🇴🇲', 'pakistan': '🇵🇰', 'palau': '🇵🇼', 'palestine': '🇵🇸', 'panama': '🇵🇦',
      'papua new guinea': '🇵🇬', 'paraguay': '🇵🇾', 'peru': '🇵🇪', 'philippines': '🇵🇭', 'poland': '🇵🇱',
      'portugal': '🇵🇹', 'qatar': '🇶🇦', 'romania': '🇷🇴', 'russia': '🇷🇺', 'rwanda': '🇷🇼',
      'saint kitts and nevis': '🇰🇳', 'saint lucia': '🇱🇨', 'saint vincent and the grenadines': '🇻🇨',
      'samoa': '🇼🇸', 'san marino': '🇸🇲', 'sao tome and principe': '🇸🇹', 'saudi arabia': '🇸🇦',
      'senegal': '🇸🇳', 'serbia': '🇷🇸', 'seychelles': '🇸🇨', 'sierra leone': '🇸🇱', 'singapore': '🇸🇬',
      'slovakia': '🇸🇰', 'slovenia': '🇸🇮', 'solomon islands': '🇸🇧', 'somalia': '🇸🇴', 'south africa': '🇿🇦',
      'south korea': '🇰🇷', 'south sudan': '🇸🇸', 'spain': '🇪🇸', 'sri lanka': '🇱🇰', 'sudan': '🇸🇩',
      'suriname': '🇸🇷', 'sweden': '🇸🇪', 'switzerland': '🇨🇭', 'syria': '🇸🇾', 'taiwan': '🇹🇼',
      'tajikistan': '🇹🇯', 'tanzania': '🇹🇿', 'thailand': '🇹🇭', 'timor-leste': '🇹🇱', 'togo': '🇹🇬',
      'tonga': '🇹🇴', 'trinidad and tobago': '🇹🇹', 'tunisia': '🇹🇳', 'turkey': '🇹🇷', 'turkmenistan': '🇹🇲',
      'tuvalu': '🇹🇻', 'uganda': '🇺🇬', 'ukraine': '🇺🇦', 'united arab emirates': '🇦🇪', 'united kingdom': '🇬🇧',
      'united states': '🇺🇸', 'uruguay': '🇺🇾', 'uzbekistan': '🇺🇿', 'vanuatu': '🇻🇺', 'vatican city': '🇻🇦',
      'venezuela': '🇻🇪', 'vietnam': '🇻🇳', 'yemen': '🇾🇪', 'zambia': '🇿🇲', 'zimbabwe': '🇿🇼'
    };
    
    return countryFlags[country.toLowerCase()] || '🌍';
  };

  useEffect(() => {
    fetchMatches();
    
    let lastActivityTime = Date.now();
    let refreshInterval;
    let heartbeatInterval;
    
    // Update last activity time on user interaction
    const updateActivity = () => {
      lastActivityTime = Date.now();
    };
    
    // Track user activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      document.addEventListener(event, updateActivity);
    });
    
    // Auto-refresh only if user was active in last 2 minutes
    refreshInterval = setInterval(() => {
      const timeSinceActivity = Date.now() - lastActivityTime;
      if (timeSinceActivity < 2 * 60 * 1000) { // 2 minutes
        console.log('Auto-refreshing matches (user active)...');
        fetchMatches();
      } else {
        console.log('Skipping auto-refresh (user inactive)');
      }
    }, 60000); // 60 seconds
    
    // Send heartbeat only if user was active in last 2 minutes
    heartbeatInterval = setInterval(async () => {
      const timeSinceActivity = Date.now() - lastActivityTime;
      if (timeSinceActivity < 2 * 60 * 1000) { // 2 minutes
        try {
          const token = localStorage.getItem('token');
          if (token) {
            await fetch('http://localhost:5000/api/auth/heartbeat', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            });
          }
        } catch (err) {
          console.error('Heartbeat failed:', err);
        }
      }
    }, 60000); // 60 seconds
    
    return () => {
      events.forEach(event => {
        document.removeEventListener(event, updateActivity);
      });
      clearInterval(refreshInterval);
      clearInterval(heartbeatInterval);
    };
  }, []);

  // Initialize Socket.IO for inbox
  useEffect(() => {
    if (mainTab !== 'inbox') return;
    
    const newSocket = io(API_URL);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('user_online', { userId: currentUser.id });
    });

    return () => newSocket.close();
  }, [currentUser.id, mainTab]);

  // Socket event listeners for inbox
  useEffect(() => {
    if (!socket) return;

    socket.on('receive_message', (data) => {
      if (selectedConversation && data.conversation_id === selectedConversation.id) {
        setMessages(prev => [...prev, data]);
        scrollToBottom();
      }
      fetchConversations();
    });

    socket.on('user_typing', (data) => {
      if (selectedConversation && data.conversationId === selectedConversation.id) {
        setTypingUsers(prev => ({
          ...prev,
          [data.conversationId]: data.isTyping ? data.userName : null
        }));
      }
    });

    socket.on('message_read_receipt', (data) => {
      if (selectedConversation && data.conversationId === selectedConversation.id) {
        setMessages(prev => prev.map(msg => 
          msg.id === data.messageId ? { ...msg, is_read: true, read_at: data.readAt } : msg
        ));
      }
    });

    return () => {
      socket.off('receive_message');
      socket.off('user_typing');
      socket.off('message_read_receipt');
    };
  }, [socket, selectedConversation]);

  // Fetch conversations when switching to inbox tab
  useEffect(() => {
    if (mainTab === 'inbox') {
      fetchConversations();
    }
  }, [mainTab]);

  // Fetch friends data when switching to friends tab
  useEffect(() => {
    if (mainTab === 'friends') {
      fetchFriendsData();
    }
  }, [mainTab]);

  // Fetch messages when conversation selected
  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
      if (socket) {
        socket.emit('join_conversation', { conversationId: selectedConversation.id });
      }
    }
    return () => {
      if (selectedConversation && socket) {
        socket.emit('leave_conversation', { conversationId: selectedConversation.id });
      }
    };
  }, [selectedConversation, socket]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMatches = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await profileAPI.getMatches(100);
      setMatches(response.data.matches || []);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load matches');
      setMatches([]);
      setLoading(false);
    }
  };

  const fetchConversations = async () => {
    try {
      const response = await messagesAPI.getConversations();
      // Sort by last message time (newest first)
      const sorted = (response.data.conversations || []).sort((a, b) => {
        const timeA = new Date(a.last_message_at || a.created_at).getTime();
        const timeB = new Date(b.last_message_at || b.created_at).getTime();
        return timeB - timeA;
      });
      setConversations(sorted);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
  };

  const handlePinConversation = (convId) => {
    setPinnedConversations(prev => {
      let updated;
      if (prev.includes(convId)) {
        // Unpin
        updated = prev.filter(id => id !== convId);
      } else {
        // Pin (max 2)
        if (prev.length >= 2) {
          alert('Maximum 2 conversations can be pinned. Unpin one first.');
          return prev;
        }
        updated = [...prev, convId];
      }
      localStorage.setItem('pinnedConversations', JSON.stringify(updated));
      return updated;
    });
  };

  const fetchFriendsData = async () => {
    if (currentUser.account_type === 'guest') return;
    
    setLoadingFriends(true);
    try {
      const [requestsRes, sentRes, friendsRes] = await Promise.all([
        friendsAPI.getReceivedRequests(),
        friendsAPI.getSentRequests(),
        friendsAPI.getFriends()
      ]);
      
      setFriendRequests(requestsRes.data.requests || []);
      setSentRequests(sentRes.data.requests || []);
      setFriends(friendsRes.data.friends || []);
    } catch (err) {
      console.error('Failed to load friends data:', err);
    } finally {
      setLoadingFriends(false);
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await friendsAPI.acceptRequest(requestId);
      alert('Friend request accepted!');
      fetchFriendsData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to accept request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await friendsAPI.rejectRequest(requestId);
      alert('Friend request rejected');
      fetchFriendsData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject request');
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await friendsAPI.cancelRequest(requestId);
      alert('Friend request cancelled');
      fetchFriendsData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to cancel request');
    }
  };

  const handleRemoveFriend = async (friendId, name) => {
    const confirmed = confirm(`Are you sure you want to remove ${name} from your friends?`);
    if (!confirmed) return;

    try {
      await friendsAPI.removeFriend(friendId);
      alert(`${name} has been removed from your friends`);
      fetchFriendsData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove friend');
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await messagesAPI.getMessages(conversationId);
      setMessages(response.data.messages);
      
      // Mark unread messages as read
      response.data.messages.forEach(msg => {
        if (!msg.is_read && msg.receiver_id === currentUser.id) {
          messagesAPI.markAsRead(msg.id);
        }
      });
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation) return;

    // Ensure we have the other user's ID
    const otherUserId = selectedConversation.other_user_id || 
                       (selectedConversation.user1_id === currentUser.id 
                         ? selectedConversation.user2_id 
                         : selectedConversation.user1_id);

    // Check message limit: Count messages sent by current user in this conversation
    const myMessages = messages.filter(msg => msg.sender_id === currentUser.id);
    const theirMessages = messages.filter(msg => msg.sender_id === otherUserId);
    
    console.log('My messages:', myMessages.length, 'Their messages:', theirMessages.length);
    
    // User can only send 2 messages initially, then must wait for a response
    // After they respond, user can send messages again (up to 2 more than their count)
    const unansweredMessages = myMessages.length - theirMessages.length;
    
    if (unansweredMessages >= 2) {
      alert('You can only send 2 messages until the other person responds. Please wait for their reply.');
      return;
    }

    console.log('Sending message with conversation:', selectedConversation);
    console.log('Conversation ID:', selectedConversation.id);
    console.log('Other user ID:', otherUserId);
    console.log('Message text:', newMessage.trim());

    if (!otherUserId) {
      alert('Error: Cannot determine recipient');
      return;
    }

    try {
      const response = await messagesAPI.sendMessage(
        selectedConversation.id,
        otherUserId,
        newMessage.trim()
      );

      setMessages(prev => [...prev, response.data.message]);
      setNewMessage('');
      
      if (socket) {
        socket.emit('send_message', {
          conversationId: selectedConversation.id,
          receiverId: otherUserId,
          message: response.data.message
        });
      }

      handleTyping(false);
      
    } catch (err) {
      console.error('Failed to send message:', err);
      console.error('Error details:', err.response?.data);
      const errorMsg = err.response?.data?.error || err.message || 'Failed to send message';
      alert(`Failed to send message: ${errorMsg}`);
    }
  };

  const handleTyping = (isTyping) => {
    if (!socket || !selectedConversation) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    socket.emit(isTyping ? 'typing_start' : 'typing_stop', {
      conversationId: selectedConversation.id,
      receiverId: selectedConversation.other_user_id,
      userName: currentUser.name
    });

    if (isTyping) {
      typingTimeoutRef.current = setTimeout(() => {
        handleTyping(false);
      }, 3000);
    }
  };

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);
    handleTyping(true);
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleSendFriendRequest = async (receiverId, name) => {
    setSendingRequest(receiverId);
    try {
      await friendsAPI.sendRequest(receiverId, `Hi! I'd like to connect with you.`);
      alert(`Friend request sent to ${name}!`);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to send friend request');
    } finally {
      setSendingRequest(null);
    }
  };

  const handleLikeUser = async (userId, name) => {
    try {
      await profileAPI.likeUser(userId);
      alert(`You liked ${name}! ❤️`);
      // Refresh matches to show updated like count
      fetchMatches();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to like user');
    }
  };

  const handleFlagUser = async (userId, name) => {
    const confirmed = confirm(`Are you sure you want to flag ${name}? This user will be blocked from your view.`);
    
    if (!confirmed) return;

    try {
      await profileAPI.flagUser(userId, 'User flagged', '');
      alert(`${name} has been flagged and blocked. You will no longer see their profile.`);
      // Refresh matches to remove the blocked user
      fetchMatches();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to flag user');
    }
  };

  const handleMessageUser = async (userId, name) => {
    try {
      console.log('Opening conversation with user:', userId, name);
      const response = await messagesAPI.getOrCreateConversation(userId);
      console.log('Conversation response:', response.data);
      
      // Extract conversation with proper structure
      const conversationData = response.data.conversation;
      const otherUserData = response.data.otherUser;
      
      // Create conversation object with all needed fields
      const conversationObject = {
        id: conversationData.id,
        user1_id: conversationData.user1_id,
        user2_id: conversationData.user2_id,
        other_user_id: otherUserData.id,
        other_user_name: otherUserData.name,
        other_user_picture: otherUserData.profile_picture,
        other_user_gender: otherUserData.gender,
        created_at: conversationData.created_at
      };
      
      // Switch to inbox tab and select conversation
      setMainTab('inbox');
      setSelectedConversation(conversationObject);
      
      // Refresh conversations to ensure it's in the list
      await fetchConversations();
    } catch (err) {
      console.error('Failed to open conversation:', err);
      console.error('Error details:', err.response?.data);
      const errorMsg = err.response?.data?.error || err.message || 'Unknown error';
      alert(`Failed to open conversation: ${errorMsg}`);
    }
  };

  const filteredMatches = matches.filter(match => {
    // Exclude current user from matches
    if (match.id === currentUser.id) return false;
    
    const genderMatch = activeGenderTab === 'all' || match.gender === activeGenderTab;
    const ageMatch = match.age >= minAge && match.age <= maxAge;
    
    return genderMatch && ageMatch;
  });

  const getGenderCounts = () => {
    return {
      all: matches.length,
      male: matches.filter(m => m.gender === 'male').length,
      female: matches.filter(m => m.gender === 'female').length,
      'non-binary': matches.filter(m => m.gender === 'non-binary').length
    };
  };

  const counts = getGenderCounts();

  const genderButtons = [
    { id: 'all', icon: '🌍', label: 'All', color: 'blue' },
    { id: 'male', icon: '👨', label: 'Male', color: 'blue' },
    { id: 'female', icon: '👩', label: 'Female', color: 'pink' },
    { id: 'non-binary', icon: '✨', label: 'Gender Neutral', color: 'purple' }
  ];

  const agePresets = [
    { min: 18, max: 25, label: '18-25' },
    { min: 26, max: 35, label: '26-35' },
    { min: 36, max: 50, label: '36-50' },
    { min: 51, max: 100, label: '51+' }
  ];

  const getAgeSliderGradient = () => {
    const minPercent = ((minAge - 18) / 82) * 100;
    const maxPercent = ((maxAge - 18) / 82) * 100;
    return `linear-gradient(90deg, #e2e8f0 0%, #4A90E2 ${minPercent}%, #E91E63 ${minPercent}%, #E91E63 ${maxPercent}%, #e2e8f0 ${maxPercent}%)`;
  };

  return (
    <div className={styles.container}>
      {loading && (
        <div className={styles.loadingCard}>
          <div className={styles.loadingIcon}>⏳</div>
          <p className={styles.loadingText}>Finding matches...</p>
        </div>
      )}

      {!loading && (
        <>
      {/* User Profile Banner with Country Flag */}
      {currentUser && currentUser.country && (
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '16px 24px',
          borderRadius: '12px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          color: 'white'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '32px' }}>{getCountryFlag(currentUser.country)}</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
                {currentUser.name}
              </h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', opacity: 0.9 }}>
                📍 {currentUser.country}
              </p>
            </div>
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.2)',
            padding: '8px 16px',
            borderRadius: '20px',
            backdropFilter: 'blur(10px)',
            fontSize: '13px',
            fontWeight: '600'
          }}>
            🟢 {matches.length} Active User{matches.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}

      <div className={styles.header}>
        <h2 className={styles.title}>Discover People</h2>
        
        <div className={styles.headerActions}>
          {/* Refresh Button */}
          <button onClick={fetchMatches} className={styles.refreshButton}>
            🔄 Refresh
          </button>
          
          {/* View Mode Toggle */}
          <div className={styles.viewModeToggle}>
            <button
              onClick={() => setViewMode('grid')}
              className={`${styles.viewToggleButton} ${viewMode === 'grid' ? styles.active : ''}`}
            >
              <span>🖼️</span> Card View
            </button>
            
            <button
              onClick={() => setViewMode('list')}
              className={`${styles.viewToggleButton} ${viewMode === 'list' ? styles.active : ''}`}
            >
              <span>📋</span> List View
            </button>
          </div>
        </div>
      </div>
      
      {/* Gender Tabs */}
      <div className={styles.genderTabsContainer}>
        <p className={styles.genderTabsLabel}>Filter by Gender:</p>
        {genderButtons.map(btn => (
          <button
            key={btn.id}
            onClick={() => setActiveGenderTab(btn.id)}
            className={`${styles.genderTab} ${styles[btn.color]} ${activeGenderTab === btn.id ? styles.active : ''}`}
          >
            {btn.icon} {btn.label} ({counts[btn.id]})
          </button>
        ))}
      </div>

      {/* Age Filter - Compact & Feature-Rich */}
      <div className={`card ${styles.ageFilterCard}`}>
        <div className={styles.ageFilterControls}>
          <span className={styles.ageFilterLabel}>🎂 Age:</span>
          
          {/* Compact Presets */}
          {agePresets.map(preset => (
            <button
              key={preset.label}
              onClick={() => { setMinAge(preset.min); setMaxAge(preset.max); }}
              className={`${styles.agePresetButton} ${minAge === preset.min && maxAge === preset.max ? styles.active : ''}`}
            >
              {preset.label}
            </button>
          ))}
          
          <div className={styles.ageInputGroup}>
            <input 
              type="number" 
              min="18" 
              max="100" 
              value={minAge}
              onChange={(e) => { const val = parseInt(e.target.value) || 18; if (val <= maxAge && val >= 18) setMinAge(val); }}
              className={styles.ageInput}
            />
            <span className={styles.ageSeparator}>—</span>
            <input 
              type="number" 
              min="18" 
              max="100" 
              value={maxAge}
              onChange={(e) => { const val = parseInt(e.target.value) || 100; if (val >= minAge && val <= 100) setMaxAge(val); }}
              className={styles.ageInput}
            />
            <button 
              onClick={() => { setMinAge(18); setMaxAge(100); }}
              className={styles.ageResetButton}
            >
              ↺
            </button>
          </div>
        </div>
        
        {/* Dual Range Slider */}
        <div className={styles.ageSlider} style={{ background: getAgeSliderGradient() }}>
          <input 
            type="range" 
            min="18" 
            max="100" 
            value={minAge}
            onChange={(e) => { const val = parseInt(e.target.value); if (val <= maxAge) setMinAge(val); }}
            className={styles.ageSliderInput}
          />
          <input 
            type="range" 
            min="18" 
            max="100" 
            value={maxAge}
            onChange={(e) => { const val = parseInt(e.target.value); if (val >= minAge) setMaxAge(val); }}
            className={styles.ageSliderInput}
          />
        </div>
      </div>

      {/* Tabs below filters */}
      <div className={styles.mainTabs}>
        <button
          onClick={() => setMainTab('discover')}
          className={`${styles.mainTab} ${mainTab === 'discover' ? styles.active : ''}`}
        >
          🔍 Discover
        </button>
        <button
          onClick={() => setMainTab('friends')}
          className={`${styles.mainTab} ${mainTab === 'friends' ? styles.active : ''}`}
        >
          👥 Friends
        </button>
        <button
          onClick={() => setMainTab('inbox')}
          className={`${styles.mainTab} ${mainTab === 'inbox' ? styles.active : ''}`}
        >
          📬 Inbox {conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0) > 0 && (
            <span style={{
              background: '#E91E63',
              color: 'white',
              borderRadius: '10px',
              padding: '2px 8px',
              fontSize: '11px',
              fontWeight: '700',
              marginLeft: '6px'
            }}>
              {conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0)}
            </span>
          )}
        </button>
      </div>
      
      {/* Show error message if there's an error */}
      {mainTab === 'discover' && error && (
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1), rgba(220, 38, 38, 0.05))',
          border: '2px solid rgba(239, 68, 68, 0.3)',
          padding: '20px',
          textAlign: 'center'
        }}>
          <p style={{ color: '#dc2626', fontWeight: '600', marginBottom: '8px', fontSize: '16px' }}>
            ⚠️ Error Loading Users
          </p>
          <p style={{ color: '#4a5568', fontSize: '14px' }}>{error}</p>
          <button 
            onClick={fetchMatches}
            className="btn btn-primary"
            style={{ marginTop: '12px' }}
          >
            🔄 Retry
          </button>
        </div>
      )}

      {/* Show message when no users exist at all */}
      {mainTab === 'discover' && !error && matches.length === 0 && (
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))',
          border: '2px solid rgba(74, 144, 226, 0.3)',
          padding: '40px',
          textAlign: 'center'
        }}>
          <h3 style={{ 
            fontSize: '24px', 
            marginBottom: '16px',
            background: 'linear-gradient(135deg, #4A90E2, #E91E63)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            👥 No Users Yet
          </h3>
          <p style={{ color: '#4a5568', fontSize: '16px', marginBottom: '12px' }}>
            Be the first to join and start connecting!
          </p>
          <p style={{ color: '#718096', fontSize: '14px' }}>
            There are currently no registered users in the platform.
          </p>
        </div>
      )}

      {/* Show message when filters return no results */}
      {mainTab === 'discover' && !error && matches.length > 0 && filteredMatches.length === 0 && (
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <p style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</p>
          <h3 style={{ fontSize: '20px', color: '#4a5568', marginBottom: '12px' }}>
            No matches found
          </h3>
          <p style={{ color: '#718096', marginBottom: '16px' }}>
            No users found with the current filters. Try adjusting your preferences!
          </p>
          <button 
            onClick={() => {
              setActiveGenderTab('all');
              setMinAge(18);
              setMaxAge(100);
            }}
            className="btn btn-primary"
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* Show matches */}
      {mainTab === 'discover' && !error && filteredMatches.length > 0 && (
        <>
          <p style={{ color: '#718096', marginBottom: '12px', fontSize: '13px' }}>
            Showing {filteredMatches.length} {filteredMatches.length === 1 ? 'person' : 'people'}
          </p>
          
          {viewMode === 'grid' ? (
            /* Grid/Card View - Compact */
            <div className="match-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
              {filteredMatches.map((match) => (
                <div 
                  key={match.id} 
                  className="match-card" 
                  style={{ padding: 0, cursor: 'pointer' }}
                  onClick={() => handleMessageUser(match.id, match.name)}
                >
                  <div style={{ position: 'relative' }}>
                    <img 
                      src={match.profile_picture || getDefaultProfilePicture(match.gender)} 
                      alt={`Profile picture of ${match.name}, ${match.age} year old ${match.gender} from ${match.location || 'unknown location'}`}
                      className="match-image"
                      style={{ height: '180px', objectFit: 'cover', width: '100%', borderRadius: '8px 8px 0 0' }}
                    />
                    {/* Pink overlay based on like count (10% per like, max 50%) - only if no flags */}
                    {match.like_count > 0 && match.flag_count === 0 && (
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: `rgba(233, 30, 99, ${Math.min(match.like_count * 0.10, 0.5)})`,
                        pointerEvents: 'none',
                        borderRadius: '8px 8px 0 0'
                      }} />
                    )}
                    {/* Red overlay based on flag count (20% per flag, max 100%) - takes dominance */}
                    {match.flag_count > 0 && (
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: `rgba(220, 38, 38, ${Math.min(match.flag_count * 0.20, 1)})`,
                        pointerEvents: 'none',
                        borderRadius: '8px 8px 0 0',
                        zIndex: 1
                      }} />
                    )}
                    {match.is_flagged && (
                      <div style={{
                        position: 'absolute',
                        top: '6px',
                        right: '6px',
                        background: 'rgba(220, 38, 38, 0.95)',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '8px',
                        fontSize: '10px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                        zIndex: 2
                      }}>
                        🚩 {match.flag_count}
                      </div>
                    )}
                    {/* Like count badge - shows if user has likes */}
                    {match.like_count > 0 && (
                      <div style={{
                        position: 'absolute',
                        top: '6px',
                        left: '6px',
                        background: 'rgba(233, 30, 99, 0.95)',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '8px',
                        fontSize: '10px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                        zIndex: 2
                      }}>
                        ❤️ {match.like_count}
                      </div>
                    )}
                  </div>
                  <div className="match-info" style={{ padding: '10px' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px', marginBottom: '4px' }}>
                      {getCountryFlag(match.country)} {match.gender === 'male' ? '👨' : match.gender === 'female' ? '👩' : '✨'} {match.name}, {match.age}
                      {match.is_flagged && (
                        <span style={{ fontSize: '12px' }} title={`Flagged ${match.flag_count} times`}>🚩</span>
                      )}
                    </h3>
                    <p style={{ color: '#718096', marginBottom: '4px', fontSize: '11px' }}>
                      📍 {match.location || 'Unknown'}
                    </p>
                    <p style={{ 
                      fontSize: '12px', 
                      color: '#4a5568', 
                      marginBottom: '6px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      lineHeight: '1.3'
                    }}>
                      {match.bio || 'No bio available'}
                    </p>
                    {match.interests && match.interests.length > 0 && (
                      <div style={{ marginBottom: '6px', display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {match.interests.slice(0, 3).map((interest, idx) => (
                          <span 
                            key={idx} 
                            style={{ 
                              background: 'linear-gradient(135deg, #E3F2FD, #FCE4EC)',
                              padding: '2px 6px', 
                              borderRadius: '8px',
                              fontSize: '10px',
                              color: '#4A90E2',
                              fontWeight: '600'
                            }}
                          >
                            {interest}
                          </span>
                        ))}
                        {match.interests.length > 3 && (
                          <span style={{ fontSize: '10px', color: '#718096' }}>+{match.interests.length - 3}</span>
                        )}
                      </div>
                    )}
                    {/* Character Badges */}
                    {(match.relationship_goal || match.respect_commitment === 'yes' || match.identity_verification_willing === 'yes') && (
                      <div style={{ marginBottom: '6px', display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                        {match.relationship_goal && (
                          <span style={{
                            background: '#DCFCE7',
                            color: '#166534',
                            padding: '2px 6px',
                            borderRadius: '8px',
                            fontSize: '9px',
                            fontWeight: '700'
                          }}>
                            {match.relationship_goal === 'serious' ? '🎯 Serious' :
                             match.relationship_goal === 'dating' ? '💫 Dating' :
                             match.relationship_goal === 'friends' ? '👥 Friends' : '🔍 Exploring'}
                          </span>
                        )}
                        {match.respect_commitment === 'yes' && (
                          <span style={{
                            background: '#DBEAFE',
                            color: '#1E40AF',
                            padding: '2px 6px',
                            borderRadius: '8px',
                            fontSize: '9px',
                            fontWeight: '700'
                          }}>
                            ✓ Respectful
                          </span>
                        )}
                        {match.identity_verification_willing === 'yes' && (
                          <span style={{
                            background: '#FEF3C7',
                            color: '#92400E',
                            padding: '2px 6px',
                            borderRadius: '8px',
                            fontSize: '9px',
                            fontWeight: '700'
                          }}>
                            🔐 Verified
                          </span>
                        )}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      <button 
                        className="btn" 
                        style={{ 
                          flex: 1, 
                          minWidth: '60px',
                          background: 'linear-gradient(135deg, #E91E63, #F06292)',
                          color: 'white',
                          fontWeight: '700',
                          border: 'none',
                          fontSize: '11px',
                          padding: '8px 8px',
                          transition: 'all 0.3s ease',
                          boxShadow: '0 2px 8px rgba(233, 30, 99, 0.3)'
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLikeUser(match.id, match.name);
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.transform = 'translateY(-2px)';
                          e.target.style.boxShadow = '0 4px 12px rgba(233, 30, 99, 0.4)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.transform = 'translateY(0)';
                          e.target.style.boxShadow = '0 2px 8px rgba(233, 30, 99, 0.3)';
                        }}
                      >
                        ❤️ Like
                      </button>
                      <button 
                        className="btn" 
                        style={{ 
                          flex: 1, 
                          minWidth: '70px',
                          background: 'linear-gradient(135deg, #4A90E2, #5BA3F5)',
                          color: 'white',
                          fontWeight: '700',
                          border: 'none',
                          fontSize: '11px',
                          padding: '8px 8px',
                          transition: 'all 0.3s ease',
                          boxShadow: '0 2px 8px rgba(74, 144, 226, 0.3)'
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendFriendRequest(match.id, match.name);
                        }}
                        disabled={sendingRequest === match.id}
                        onMouseEnter={(e) => {
                          e.target.style.transform = 'translateY(-2px)';
                          e.target.style.boxShadow = '0 4px 12px rgba(74, 144, 226, 0.4)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.transform = 'translateY(0)';
                          e.target.style.boxShadow = '0 2px 8px rgba(74, 144, 226, 0.3)';
                        }}
                      >
                        {sendingRequest === match.id ? '⏳' : '➕ Add Friend'}
                      </button>
                      <button 
                        className="btn" 
                        style={{ 
                          background: 'white',
                          color: '#dc2626',
                          border: '2px solid #dc2626',
                          fontWeight: '700',
                          padding: '8px 10px',
                          fontSize: '11px',
                          transition: 'all 0.3s ease',
                          boxShadow: '0 2px 8px rgba(220, 38, 38, 0.2)'
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFlagUser(match.id, match.name);
                        }}
                        title="Report this user"
                        onMouseEnter={(e) => {
                          e.target.style.background = '#dc2626';
                          e.target.style.color = 'white';
                          e.target.style.transform = 'translateY(-2px)';
                          e.target.style.boxShadow = '0 4px 12px rgba(220, 38, 38, 0.4)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'white';
                          e.target.style.color = '#dc2626';
                          e.target.style.transform = 'translateY(0)';
                          e.target.style.boxShadow = '0 2px 8px rgba(220, 38, 38, 0.2)';
                        }}
                      >
                        🚩
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* List/File System View */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {filteredMatches.map((match) => (
                <div 
                  key={match.id} 
                  className="card"
                  style={{ 
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    border: '1px solid #e2e8f0'
                  }}
                  onClick={() => handleMessageUser(match.id, match.name)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(74, 144, 226, 0.05), rgba(233, 30, 99, 0.05))';
                    e.currentTarget.style.borderColor = '#4A90E2';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.95)';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }}
                >
                  <img 
                    src={match.profile_picture || getDefaultProfilePicture(match.gender)} 
                    alt={`${match.name}'s profile picture`}
                    style={{
                      width: '45px',
                      height: '45px',
                      borderRadius: '6px',
                      objectFit: 'cover',
                      border: '1px solid #e2e8f0'
                    }}
                  />
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '13px', fontWeight: '600', color: '#2d3748', margin: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {getCountryFlag(match.country)} {match.gender === 'male' ? '👨' : match.gender === 'female' ? '👩' : '✨'} {match.name}, {match.age}
                        {match.is_flagged && (
                          <span style={{ fontSize: '12px' }} title={`Flagged ${match.flag_count} times`}>🚩</span>
                        )}
                      </h3>
                      <span style={{ 
                        fontSize: '11px', 
                        color: '#718096'
                      }}>
                        • 📍 {match.location || 'Unknown'}
                      </span>
                      {match.is_flagged && (
                        <span style={{
                          fontSize: '10px',
                          background: 'rgba(220, 38, 38, 0.1)',
                          color: '#dc2626',
                          padding: '2px 6px',
                          borderRadius: '8px',
                          fontWeight: '700'
                        }}>
                          FLAGGED
                        </span>
                      )}
                    </div>
                    
                    <p style={{ 
                      fontSize: '12px', 
                      color: '#718096', 
                      margin: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {match.bio || 'No bio available'}
                    </p>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <button 
                      className="btn" 
                      style={{ 
                        padding: '8px 14px', 
                        fontSize: '12px', 
                        whiteSpace: 'nowrap',
                        background: 'linear-gradient(135deg, #E91E63, #F06292)',
                        color: 'white',
                        fontWeight: '700',
                        border: 'none',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 2px 8px rgba(233, 30, 99, 0.3)'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLikeUser(match.id, match.name);
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-2px)';
                        e.target.style.boxShadow = '0 4px 12px rgba(233, 30, 99, 0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = '0 2px 8px rgba(233, 30, 99, 0.3)';
                      }}
                    >
                      ❤️ Like
                    </button>
                    <button 
                      className="btn" 
                      style={{ 
                        padding: '8px 14px', 
                        fontSize: '12px', 
                        whiteSpace: 'nowrap',
                        background: 'linear-gradient(135deg, #4A90E2, #5BA3F5)',
                        color: 'white',
                        fontWeight: '700',
                        border: 'none',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 2px 8px rgba(74, 144, 226, 0.3)'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSendFriendRequest(match.id, match.name);
                      }}
                      disabled={sendingRequest === match.id}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-2px)';
                        e.target.style.boxShadow = '0 4px 12px rgba(74, 144, 226, 0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = '0 2px 8px rgba(74, 144, 226, 0.3)';
                      }}
                    >
                      {sendingRequest === match.id ? '⏳' : '➕ Add Friend'}
                    </button>
                    <button 
                      className="btn" 
                      style={{ 
                        padding: '8px 12px',
                        fontSize: '14px',
                        background: 'white',
                        color: '#dc2626',
                        border: '2px solid #dc2626',
                        fontWeight: '700',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 2px 8px rgba(220, 38, 38, 0.2)'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleFlagUser(match.id, match.name);
                      }}
                      title="Report this user"
                      onMouseEnter={(e) => {
                        e.target.style.background = '#dc2626';
                        e.target.style.color = 'white';
                        e.target.style.transform = 'translateY(-2px)';
                        e.target.style.boxShadow = '0 4px 12px rgba(220, 38, 38, 0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = 'white';
                        e.target.style.color = '#dc2626';
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = '0 2px 8px rgba(220, 38, 38, 0.2)';
                      }}
                    >
                      🚩
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      </> )}

      {/* Inbox Tab */}
      {mainTab === 'inbox' && (
        <div style={{ display: 'flex', gap: '20px', height: 'calc(100vh - 250px)' }}>
          {/* Conversations List */}
          <div style={{ 
            width: '320px', 
            background: 'white', 
            borderRadius: '8px', 
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            border: '1px solid #e2e8f0'
          }}>
            {/* Inbox Sub-tabs */}
            <div style={{ 
              display: 'flex', 
              borderBottom: '1px solid #e2e8f0',
              background: '#f7fafc'
            }}>
              <button
                onClick={() => setInboxSubTab('all')}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: 'none',
                  background: inboxSubTab === 'all' ? 'white' : 'transparent',
                  borderBottom: inboxSubTab === 'all' ? '2px solid #4A90E2' : 'none',
                  color: inboxSubTab === 'all' ? '#4A90E2' : '#718096',
                  fontWeight: inboxSubTab === 'all' ? '600' : '500',
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                💬 All Messages
                {conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0) > 0 && (
                  <span style={{
                    background: '#E91E63',
                    color: 'white',
                    borderRadius: '10px',
                    padding: '2px 6px',
                    fontSize: '10px',
                    fontWeight: '700'
                  }}>
                    {conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0)}
                  </span>
                )}
              </button>
              <button
                onClick={() => setInboxSubTab('friends')}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: 'none',
                  background: inboxSubTab === 'friends' ? 'white' : 'transparent',
                  borderBottom: inboxSubTab === 'friends' ? '2px solid #4A90E2' : 'none',
                  color: inboxSubTab === 'friends' ? '#4A90E2' : '#718096',
                  fontWeight: inboxSubTab === 'friends' ? '600' : '500',
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                👥 Friends
                {conversations.filter(c => c.is_friend).reduce((sum, c) => sum + (c.unread_count || 0), 0) > 0 && (
                  <span style={{
                    background: '#E91E63',
                    color: 'white',
                    borderRadius: '10px',
                    padding: '2px 6px',
                    fontSize: '10px',
                    fontWeight: '700'
                  }}>
                    {conversations.filter(c => c.is_friend).reduce((sum, c) => sum + (c.unread_count || 0), 0)}
                  </span>
                )}
              </button>
            </div>

            <div style={{ 
              padding: '8px 16px', 
              borderBottom: '1px solid #e2e8f0',
              background: '#f7fafc',
              fontSize: '12px',
              color: '#718096'
            }}>
              {inboxSubTab === 'all' 
                ? `${conversations.length} conversation${conversations.length !== 1 ? 's' : ''}` 
                : `${conversations.filter(c => c.is_friend).length} friend${conversations.filter(c => c.is_friend).length !== 1 ? 's' : ''}`}
            </div>

            <div style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 360px)' }}>
              {(() => {
                // Filter conversations based on sub-tab
                let filteredConvs = inboxSubTab === 'friends' 
                  ? conversations.filter(c => c.is_friend)
                  : conversations;
                
                // Separate pinned and unpinned
                const pinned = filteredConvs.filter(c => pinnedConversations.includes(c.id));
                const unpinned = filteredConvs.filter(c => !pinnedConversations.includes(c.id));
                
                const allConvs = [...pinned, ...unpinned];
                
                if (allConvs.length === 0) {
                  return (
                    <div style={{ padding: '40px 20px', textAlign: 'center', color: '#718096', fontSize: '14px' }}>
                      <p>{inboxSubTab === 'friends' ? 'No conversations with friends yet' : 'No conversations yet'}</p>
                    </div>
                  );
                }
                
                return allConvs.map((conv) => {
                  const isPinned = pinnedConversations.includes(conv.id);
                  return (
                    <div
                      key={conv.id}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #f0f0f0',
                        background: selectedConversation?.id === conv.id ? '#E3F2FD' : (isPinned ? '#FFFAEB' : 'white'),
                        transition: 'background 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        position: 'relative'
                      }}
                      onMouseEnter={(e) => {
                        if (selectedConversation?.id !== conv.id) {
                          e.currentTarget.style.background = isPinned ? '#FEF3C7' : '#f7fafc';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (selectedConversation?.id !== conv.id) {
                          e.currentTarget.style.background = isPinned ? '#FFFAEB' : 'white';
                        }
                      }}
                    >
                      {isPinned && (
                        <div style={{
                          position: 'absolute',
                          top: '8px',
                          left: '8px',
                          fontSize: '10px'
                        }}>
                          📌
                        </div>
                      )}
                      <img
                        onClick={() => setSelectedConversation(conv)}
                        src={conv.other_user_picture || getDefaultProfilePicture(conv.other_user_gender)}
                        alt={`${conv.other_user_name}'s profile picture - ${conv.unread_count > 0 ? conv.unread_count + ' unread messages' : 'no new messages'}`}
                        style={{ 
                          width: '40px', 
                          height: '40px', 
                          borderRadius: '50%', 
                          objectFit: 'cover',
                          border: '2px solid #e2e8f0',
                          cursor: 'pointer'
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }} onClick={() => setSelectedConversation(conv)}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h4 style={{ 
                            margin: 0, 
                            fontSize: '14px', 
                            fontWeight: '600',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            color: '#2d3748',
                            cursor: 'pointer'
                          }}>
                            {conv.other_user_name}
                          </h4>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            {conv.unread_count > 0 && (
                              <span style={{
                                background: '#E91E63',
                                color: 'white',
                                borderRadius: '10px',
                                padding: '2px 6px',
                                fontSize: '11px',
                                fontWeight: '600'
                              }}>
                                {conv.unread_count}
                              </span>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePinConversation(conv.id);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '14px',
                                padding: '4px',
                                opacity: 0.7,
                                transition: 'opacity 0.2s'
                              }}
                              onMouseEnter={(e) => e.target.style.opacity = 1}
                              onMouseLeave={(e) => e.target.style.opacity = 0.7}
                              title={isPinned ? 'Unpin conversation' : 'Pin conversation (max 2)'}
                            >
                              {isPinned ? '📌' : '📍'}
                            </button>
                          </div>
                        </div>
                        <p style={{ 
                          margin: '4px 0 0 0', 
                          fontSize: '12px', 
                          color: '#718096',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          cursor: 'pointer'
                        }}>
                          {conv.last_message || 'Start conversation...'}
                        </p>
                        <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#a0aec0' }}>
                          {conv.last_message_time ? formatTime(conv.last_message_time) : ''}
                        </p>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Chat Window */}
          <div style={{ 
            flex: 1, 
            background: 'white', 
            borderRadius: '8px', 
            display: 'flex', 
            flexDirection: 'column',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            overflow: 'hidden',
            border: '1px solid #e2e8f0'
          }}>
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div style={{ 
                  padding: '12px 16px', 
                  borderBottom: '1px solid #e2e8f0',
                  background: '#f7fafc',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <img
                    src={selectedConversation.other_user_picture || getDefaultProfilePicture(selectedConversation.other_user_gender)}
                    alt={`Chatting with ${selectedConversation.other_user_name}`}
                    style={{ 
                      width: '36px', 
                      height: '36px', 
                      borderRadius: '50%', 
                      objectFit: 'cover',
                      border: '2px solid #4A90E2'
                    }}
                  />
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: '#2d3748' }}>
                      {selectedConversation.other_user_name}
                    </h3>
                    {typingUsers[selectedConversation.id] && (
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#4A90E2', fontStyle: 'italic' }}>
                        typing...
                      </p>
                    )}
                  </div>
                </div>

                {/* Messages */}
                <div style={{ 
                  flex: 1, 
                  overflowY: 'auto', 
                  padding: '16px',
                  background: '#f7fafc'
                }}>
                  {messages.map((msg) => {
                    const isSender = msg.sender_id === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        style={{
                          display: 'flex',
                          justifyContent: isSender ? 'flex-end' : 'flex-start',
                          marginBottom: '8px'
                        }}
                      >
                        <div style={{
                          maxWidth: '70%',
                          padding: '8px 12px',
                          borderRadius: isSender ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                          background: isSender ? '#4A90E2' : 'white',
                          color: isSender ? 'white' : '#2d3748',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                          fontSize: '14px'
                        }}>
                          <p style={{ margin: 0, wordBreak: 'break-word' }}>{msg.message_text}</p>
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center',
                            marginTop: '4px',
                            gap: '8px'
                          }}>
                            <span style={{ fontSize: '10px', opacity: 0.7 }}>
                              {formatTime(msg.created_at)}
                            </span>
                            {isSender && msg.is_read && (
                              <span style={{ fontSize: '10px', opacity: 0.7 }}>✓✓</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <form onSubmit={handleSendMessage} style={{ 
                  padding: '12px', 
                  borderTop: '1px solid #e2e8f0',
                  background: 'white'
                }}>
                  {(() => {
                    const otherUserId = selectedConversation.other_user_id || 
                                       (selectedConversation.user1_id === currentUser.id 
                                         ? selectedConversation.user2_id 
                                         : selectedConversation.user1_id);
                    const myMessages = messages.filter(msg => msg.sender_id === currentUser.id);
                    const theirMessages = messages.filter(msg => msg.sender_id === otherUserId);
                    const unansweredMessages = myMessages.length - theirMessages.length;
                    const messagesLeft = Math.max(0, 2 - unansweredMessages);
                    const canSend = unansweredMessages < 2;
                    
                    return (
                      <>
                        {!canSend && (
                          <div style={{
                            background: '#FEF3C7',
                            border: '1px solid #F59E0B',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            marginBottom: '8px',
                            fontSize: '12px',
                            color: '#92400E',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}>
                            ⏳ Waiting for {selectedConversation.other_user_name} to reply...
                          </div>
                        )}
                        {canSend && messagesLeft <= 2 && messagesLeft > 0 && (
                          <div style={{
                            background: '#DBEAFE',
                            border: '1px solid #3B82F6',
                            borderRadius: '6px',
                            padding: '6px 12px',
                            marginBottom: '8px',
                            fontSize: '11px',
                            color: '#1E40AF',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}>
                            💬 {messagesLeft} message{messagesLeft !== 1 ? 's' : ''} remaining until they reply
                          </div>
                        )}
                      </>
                    );
                  })()}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="input"
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={handleInputChange}
                      style={{ 
                        flex: 1, 
                        margin: 0,
                        padding: '8px 12px',
                        fontSize: '14px'
                      }}
                    />
                    <button 
                      type="submit" 
                      className="btn btn-primary"
                      disabled={!newMessage.trim()}
                      style={{ 
                        padding: '8px 16px',
                        fontSize: '14px',
                        opacity: newMessage.trim() ? 1 : 0.5
                      }}
                    >
                      Send
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                height: '100%',
                color: '#718096'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '48px', marginBottom: '12px' }}>💬</p>
                  <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Select a conversation</h3>
                  <p style={{ fontSize: '14px' }}>Choose a conversation to start chatting</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Friends Tab */}
      {mainTab === 'friends' && (
        <>
          {currentUser.account_type === 'guest' ? (
            <div className={styles.guestBanner}>
              <div className={styles.guestBannerIcon}>🔒</div>
              <h2 className={styles.guestBannerTitle}>Friends Feature is for Members Only</h2>
              <p className={styles.guestBannerText}>
                Create a free account to connect with friends, send and receive friend requests, and build your network!
              </p>
              <button 
                className={styles.signupButton}
                onClick={() => navigate('/register')}
              >
                Sign Up Now - It's Free!
              </button>
            </div>
          ) : (
            <div className={styles.friendsContainer}>
              {/* Friend Requests Received */}
              <div className={styles.friendsSection}>
                <h3 className={styles.friendsSectionHeader}>
                  📥 Friend Requests ({friendRequests.length})
                </h3>
                {loadingFriends ? (
                  <div className={styles.emptyFriends}>
                    <p>Loading...</p>
                  </div>
                ) : friendRequests.length === 0 ? (
                  <div className={styles.emptyFriends}>
                    <div className={styles.emptyFriendsIcon}>📭</div>
                    <p className={styles.emptyFriendsTitle}>No pending requests</p>
                    <p className={styles.emptyFriendsText}>You don't have any friend requests at the moment</p>
                  </div>
                ) : (
                  friendRequests.map((request) => (
                    <div key={request.id} className={styles.requestCard}>
                      <img
                        src={request.sender_picture || getDefaultProfilePicture(request.sender_gender)}
                        alt={`${request.sender_name}, ${request.sender_age} from ${request.sender_location || 'unknown location'} - friend request`}
                        className={styles.requestAvatar}
                      />
                      <div className={styles.requestInfo}>
                        <div className={styles.requestName}>
                          {request.sender_name}, {request.sender_age}
                        </div>
                        <div className={styles.requestMeta}>
                          📍 {request.sender_location || 'Unknown'} • {formatTime(request.created_at)}
                        </div>
                        {request.message && (
                          <div className={styles.requestMessage}>"{request.message}"</div>
                        )}
                      </div>
                      <div className={styles.requestActions}>
                        <button
                          onClick={() => handleAcceptRequest(request.id)}
                          className={styles.acceptButton}
                        >
                          ✓ Accept
                        </button>
                        <button
                          onClick={() => handleRejectRequest(request.id)}
                          className={styles.rejectButton}
                        >
                          ✕ Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Sent Requests */}
              <div className={styles.friendsSection}>
                <h3 className={styles.friendsSectionHeader}>
                  📤 Sent Requests ({sentRequests.length})
                </h3>
                {loadingFriends ? (
                  <div className={styles.emptyFriends}>
                    <p>Loading...</p>
                  </div>
                ) : sentRequests.length === 0 ? (
                  <div className={styles.emptyFriends}>
                    <div className={styles.emptyFriendsIcon}>📤</div>
                    <p className={styles.emptyFriendsTitle}>No sent requests</p>
                    <p className={styles.emptyFriendsText}>You haven't sent any friend requests yet</p>
                  </div>
                ) : (
                  sentRequests.map((request) => (
                    <div key={request.id} className={styles.requestCard}>
                      <img
                        src={request.receiver_picture || getDefaultProfilePicture(request.receiver_gender)}
                        alt={`${request.receiver_name}, ${request.receiver_age} from ${request.receiver_location || 'unknown location'} - pending friend request`}
                        className={styles.requestAvatar}
                      />
                      <div className={styles.requestInfo}>
                        <div className={styles.requestName}>
                          {request.receiver_name}, {request.receiver_age}
                        </div>
                        <div className={styles.requestMeta}>
                          📍 {request.receiver_location || 'Unknown'} • Sent {formatTime(request.created_at)}
                        </div>
                        <div className={styles.requestMeta}>
                          Status: <strong>{request.status}</strong>
                        </div>
                      </div>
                      <div className={styles.requestActions}>
                        <button
                          onClick={() => handleCancelRequest(request.id)}
                          className={styles.cancelButton}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Friends List */}
              <div className={styles.friendsSection}>
                <h3 className={styles.friendsSectionHeader}>
                  👥 My Friends ({friends.length})
                </h3>
                {loadingFriends ? (
                  <div className={styles.emptyFriends}>
                    <p>Loading...</p>
                  </div>
                ) : friends.length === 0 ? (
                  <div className={styles.emptyFriends}>
                    <div className={styles.emptyFriendsIcon}>👥</div>
                    <p className={styles.emptyFriendsTitle}>No friends yet</p>
                    <p className={styles.emptyFriendsText}>Start connecting by sending friend requests from the Discover tab!</p>
                  </div>
                ) : (
                  friends.map((friend) => (
                    <div key={friend.id} className={styles.friendCard}>
                      <img
                        src={friend.profile_picture || getDefaultProfilePicture(friend.gender)}
                        alt={`${friend.name}, ${friend.age} from ${friend.location || 'unknown location'} - friend`}
                        className={styles.friendAvatar}
                      />
                      <div className={styles.friendInfo}>
                        <div className={styles.friendName}>
                          {friend.name}, {friend.age}
                        </div>
                        <div className={styles.friendMeta}>
                          📍 {friend.location || 'Unknown'} • Friends since {formatTime(friend.friendship_date)}
                        </div>
                      </div>
                      <div className={styles.friendActions}>
                        <button
                          onClick={() => handleMessageUser(friend.id, friend.name)}
                          className={styles.viewProfileButton}
                        >
                          💬 Message
                        </button>
                        <button
                          onClick={() => handleRemoveFriend(friend.id, friend.name)}
                          className={styles.removeFriendButton}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
