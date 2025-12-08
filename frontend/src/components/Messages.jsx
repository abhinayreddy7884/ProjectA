import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { messagesAPI } from '../api';
import io from 'socket.io-client';

export default function Messages() {
  const location = useLocation();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socket, setSocket] = useState(null);
  const [typingUsers, setTypingUsers] = useState({});
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

  // Helper function for default profile pictures
  const getDefaultProfilePicture = (gender) => {
    const defaultImages = {
      'male': 'https://ui-avatars.com/api/?name=Male+User&background=4A90E2&color=fff&size=100&bold=true&format=svg',
      'female': 'https://ui-avatars.com/api/?name=Female+User&background=E91E63&color=fff&size=100&bold=true&format=svg',
      'non-binary': 'https://ui-avatars.com/api/?name=User&background=9C27B0&color=fff&size=100&bold=true&format=svg'
    };
    return defaultImages[gender] || 'https://ui-avatars.com/api/?name=User&background=718096&color=fff&size=100&bold=true&format=svg';
  };

  // Initialize Socket.IO
  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      newSocket.emit('user_online', { userId: currentUser.id });
    });

    return () => newSocket.close();
  }, [currentUser.id]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('receive_message', (data) => {
      console.log('New message received:', data);
      if (selectedConversation && data.conversation_id === selectedConversation.id) {
        setMessages(prev => [...prev, data]);
        scrollToBottom();
      }
      // Refresh conversations list to show new message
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

  // Fetch conversations on mount
  useEffect(() => {
    fetchConversations();
  }, []);

  // Auto-select conversation if passed via navigation state
  useEffect(() => {
    if (location.state?.conversationId && conversations.length > 0) {
      const conv = conversations.find(c => c.id === location.state.conversationId);
      if (conv) {
        setSelectedConversation(conv);
      }
    }
  }, [location.state, conversations]);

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

  const fetchConversations = async () => {
    try {
      const response = await messagesAPI.getConversations();
      setConversations(response.data.conversations);
      setLoading(false);
    } catch (err) {
      setError('Failed to load conversations');
      setLoading(false);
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

    try {
      const response = await messagesAPI.sendMessage(
        selectedConversation.id,
        selectedConversation.other_user_id,
        newMessage.trim()
      );

      // Add message to local state
      setMessages(prev => [...prev, response.data.message]);
      setNewMessage('');
      
      // Emit via socket for real-time delivery
      if (socket) {
        socket.emit('send_message', {
          conversationId: selectedConversation.id,
          receiverId: selectedConversation.other_user_id,
          message: response.data.message
        });
      }

      // Stop typing indicator
      handleTyping(false);
      
    } catch (err) {
      console.error('Failed to send message:', err);
      alert('Failed to send message');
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

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading messages...</div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '100%', height: 'calc(100vh - 100px)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
        <button 
          onClick={() => navigate(-1)}
          style={{
            background: 'white',
            border: '2px solid #4A90E2',
            color: '#4A90E2',
            padding: '8px 16px',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.3s'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = '#4A90E2';
            e.target.style.color = 'white';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'white';
            e.target.style.color = '#4A90E2';
          }}
        >
          ← Back
        </button>
        <h2 style={{ 
          background: 'linear-gradient(135deg, #4A90E2, #E91E63)', 
          WebkitBackgroundClip: 'text', 
          WebkitTextFillColor: 'transparent', 
          margin: 0 
        }}>
          💬 Messages
        </h2>
      </div>

      <div style={{ display: 'flex', gap: '20px', height: '100%' }}>
        {/* Conversations List */}
        <div style={{ 
          width: '350px', 
          background: 'white', 
          borderRadius: '12px', 
          overflow: 'hidden',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}>
          <div style={{ 
            padding: '16px', 
            borderBottom: '2px solid #f0f0f0',
            background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))'
          }}>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>📬 Inbox ({conversations.length})</h3>
          </div>

          <div style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 200px)' }}>
            {conversations.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#718096' }}>
                <p>No conversations yet</p>
                <p style={{ fontSize: '14px' }}>Start chatting with your matches!</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv)}
                  style={{
                    padding: '16px',
                    borderBottom: '1px solid #f0f0f0',
                    cursor: 'pointer',
                    background: selectedConversation?.id === conv.id 
                      ? 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))' 
                      : 'white',
                    transition: 'background 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}
                  onMouseEnter={(e) => {
                    if (selectedConversation?.id !== conv.id) {
                      e.currentTarget.style.background = '#f7fafc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedConversation?.id !== conv.id) {
                      e.currentTarget.style.background = 'white';
                    }
                  }}
                >
                  <img
                    src={conv.other_user_picture || getDefaultProfilePicture(conv.other_user_gender)}
                    alt={`Conversation with ${conv.other_user_name} - ${conv.unread_count > 0 ? conv.unread_count + ' unread messages' : 'no new messages'}`}
                    style={{ 
                      width: '50px', 
                      height: '50px', 
                      borderRadius: '50%', 
                      objectFit: 'cover',
                      border: '2px solid #e2e8f0'
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ 
                        margin: 0, 
                        fontSize: '16px', 
                        fontWeight: '600',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {conv.other_user_name}
                      </h4>
                      {conv.unread_count > 0 && (
                        <span style={{
                          background: '#E91E63',
                          color: 'white',
                          borderRadius: '12px',
                          padding: '2px 8px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                    <p style={{ 
                      margin: '4px 0 0 0', 
                      fontSize: '14px', 
                      color: '#718096',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {conv.last_message || 'Start conversation...'}
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#a0aec0' }}>
                      {conv.last_message_time ? formatTime(conv.last_message_time) : ''}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Window */}
        <div style={{ 
          flex: 1, 
          background: 'white', 
          borderRadius: '12px', 
          display: 'flex', 
          flexDirection: 'column',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }}>
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div style={{ 
                padding: '16px', 
                borderBottom: '2px solid #f0f0f0',
                background: 'linear-gradient(135deg, rgba(74, 144, 226, 0.1), rgba(233, 30, 99, 0.1))',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <img
                  src={selectedConversation.other_user_picture || getDefaultProfilePicture(selectedConversation.other_user_gender)}
                  alt={`Active conversation with ${selectedConversation.other_user_name}`}
                  style={{ 
                    width: '45px', 
                    height: '45px', 
                    borderRadius: '50%', 
                    objectFit: 'cover',
                    border: '2px solid #4A90E2'
                  }}
                />
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
                    {selectedConversation.other_user_name}
                  </h3>
                  {typingUsers[selectedConversation.id] && (
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#4A90E2', fontStyle: 'italic' }}>
                      typing...
                    </p>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div style={{ 
                flex: 1, 
                overflowY: 'auto', 
                padding: '20px',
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
                        marginBottom: '12px'
                      }}
                    >
                      <div style={{
                        maxWidth: '60%',
                        padding: '12px 16px',
                        borderRadius: isSender ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        background: isSender 
                          ? 'linear-gradient(135deg, #4A90E2, #5BA3F5)' 
                          : 'white',
                        color: isSender ? 'white' : '#2d3748',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                      }}>
                        <p style={{ margin: 0, wordBreak: 'break-word' }}>{msg.message_text}</p>
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          marginTop: '4px',
                          gap: '8px'
                        }}>
                          <span style={{ 
                            fontSize: '11px', 
                            opacity: 0.8
                          }}>
                            {formatTime(msg.created_at)}
                          </span>
                          {isSender && msg.is_read && (
                            <span style={{ fontSize: '11px', opacity: 0.8 }}>✓✓</span>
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
                padding: '16px', 
                borderTop: '1px solid #e2e8f0',
                background: 'white'
              }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <input
                    type="text"
                    className="input"
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={handleInputChange}
                    style={{ flex: 1, margin: 0 }}
                  />
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={!newMessage.trim()}
                    style={{ 
                      padding: '10px 24px',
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
                <p style={{ fontSize: '48px', marginBottom: '16px' }}>💬</p>
                <h3>Select a conversation</h3>
                <p>Choose from your conversations to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
