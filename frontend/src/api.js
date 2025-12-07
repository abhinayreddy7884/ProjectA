import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  console.log('API Request:', config.method.toUpperCase(), config.url, config.data); // Debug log
  return config;
});

// Add response interceptor for debugging
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.config.url, response.data); // Debug log
    return response;
  },
  (error) => {
    console.error('API Error:', error.config?.url, error.response?.data || error.message); // Debug log
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  guest: (data) => api.post('/auth/guest', data || {}),
  logout: (token) => api.post('/auth/logout', { token }),
  verify: () => api.get('/auth/verify'),
};

// Profile API
export const profileAPI = {
  getProfile: () => api.get('/profile'),
  updateProfile: (data) => api.put('/profile', data),
  getUser: (userId) => api.get(`/profile/${userId}`),
  deleteAccount: (password) => api.delete('/profile', { data: { password } }),
  uploadPhoto: (photoUrl) => api.post('/profile/upload-photo', { photoUrl }),
  getMatches: (limit = 10) => api.get(`/profile/matches/suggestions?limit=${limit}`),
  flagUser: (userId, reason, description) => api.post(`/profile/flag/${userId}`, { reason, description }),
  likeUser: (userId) => api.post(`/profile/like/${userId}`),
};

// Safety API
export const safetyAPI = {
  report: (data) => api.post('/safety/report', data),
  block: (blockedUserId) => api.post('/safety/block', { blockedUserId }),
  unblock: (userId) => api.delete(`/safety/block/${userId}`),
  getBlocked: () => api.get('/safety/blocked'),
  addEmergencyContact: (data) => api.post('/safety/emergency-contact', data),
  getEmergencyContacts: () => api.get('/safety/emergency-contacts'),
  deleteEmergencyContact: (contactId) => api.delete(`/safety/emergency-contact/${contactId}`),
  createCheckIn: (data) => api.post('/safety/check-in', data),
  updateCheckIn: (checkInId, status) => api.put(`/safety/check-in/${checkInId}`, { status }),
  getTips: () => api.get('/safety/tips'),
  getResources: () => api.get('/safety/resources'),
};

// Friends API
export const friendsAPI = {
  sendRequest: (receiverId, message) => api.post('/friends/request', { 
    senderId: JSON.parse(localStorage.getItem('user')).id,
    receiverId,
    message 
  }),
  getReceivedRequests: () => {
    const userId = JSON.parse(localStorage.getItem('user')).id;
    return api.get(`/friends/requests/received?userId=${userId}`);
  },
  getSentRequests: () => {
    const userId = JSON.parse(localStorage.getItem('user')).id;
    return api.get(`/friends/requests/sent?userId=${userId}`);
  },
  acceptRequest: (requestId) => {
    const userId = JSON.parse(localStorage.getItem('user')).id;
    return api.put(`/friends/request/${requestId}/accept`, { userId });
  },
  rejectRequest: (requestId) => {
    const userId = JSON.parse(localStorage.getItem('user')).id;
    return api.put(`/friends/request/${requestId}/reject`, { userId });
  },
  cancelRequest: (requestId) => {
    const userId = JSON.parse(localStorage.getItem('user')).id;
    return api.delete(`/friends/request/${requestId}?userId=${userId}`);
  },
  getFriends: () => {
    const userId = JSON.parse(localStorage.getItem('user')).id;
    return api.get(`/friends?userId=${userId}`);
  },
  removeFriend: (friendId) => {
    const userId = JSON.parse(localStorage.getItem('user')).id;
    return api.delete(`/friends/${friendId}?userId=${userId}`);
  },
};

// Messages API
export const messagesAPI = {
  getConversations: () => api.get('/messages/conversations'),
  getOrCreateConversation: (otherUserId) => api.get(`/messages/conversation/${otherUserId}`),
  getMessages: (conversationId, limit = 50, offset = 0) => 
    api.get(`/messages/${conversationId}?limit=${limit}&offset=${offset}`),
  sendMessage: (conversationId, receiverId, messageText, messageType = 'text') => 
    api.post('/messages/send', { conversationId, receiverId, messageText, messageType }),
  markAsRead: (messageId) => api.put(`/messages/${messageId}/read`),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`),
  sendTypingIndicator: (conversationId, isTyping) => 
    api.post('/messages/typing', { conversationId, isTyping }),
};

export default api;
