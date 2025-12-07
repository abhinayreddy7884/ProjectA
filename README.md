# Dating Application - ProjectA

A full-stack dating application with real-time messaging, friend requests, safety features, and activity tracking.

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- PostgreSQL 13+
- Redis 6+
- Docker (optional)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/abhinayreddy7884/ProjectA.git
cd ProjectA
```

2. **Backend Setup**
```bash
cd backend
npm install
cp .env.example .env  # Configure your environment variables
```

3. **Frontend Setup**
```bash
cd frontend
npm install
```

4. **Database Setup**
```bash
# Create PostgreSQL database
createdb dating_app

# Run schema
psql -d dating_app -f backend/sql/schema.sql

# Run migrations
psql -d dating_app -f backend/migrations/add_site_visits_table.sql
psql -d dating_app -f backend/migrations/add_guest_users_support.sql
psql -d dating_app -f backend/migrations/add_messaging.sql
```

5. **Start Services**
```bash
# Start Redis
redis-server

# Start Backend (Terminal 1)
cd backend
npm start

# Start Frontend (Terminal 2)
cd frontend
npm run dev
```

### Docker Setup (Alternative)
```bash
docker-compose up
```

## 📁 Project Structure

```
ProjectA/
├── backend/
│   ├── middleware/        # Auth middleware
│   ├── migrations/        # Database migrations
│   ├── routes/           # API routes
│   ├── scripts/          # Migration runner scripts
│   ├── services/         # Background services (cleanup)
│   ├── sql/              # Database schema files
│   ├── __tests__/        # Unit tests
│   ├── server.js         # Express app entry point
│   ├── package.json
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── api.js        # API client
│   │   ├── App.jsx       # Main app component
│   │   └── main.jsx      # Entry point
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
├── docs/                 # All documentation
│   ├── FEATURES_DOCUMENTATION.md
│   ├── ACTIVITY_LOGIC.md
│   └── MESSAGING_COMPLETE.md
├── docker-compose.yml
├── package.json          # Root package.json
└── README.md

```

## 🎯 Features

### ✅ Core Features
- User Registration & Authentication
- Guest Mode (anonymous browsing)
- Profile Management
- Discovery with Advanced Filtering
- Real-Time Messaging (Socket.IO)
- Friend Requests System
- Like System
- Safety Features (Reporting, Blocking)

### 🔒 Safety Features
- User Reporting & Flagging
- Automatic Ban System
- Emergency Contacts
- Safety Check-ins
- Block/Unblock Users

### ⚡ Real-Time Features
- Live Messaging
- Typing Indicators
- Read Receipts
- Online Status Tracking

### 📊 Activity Tracking
- 5-Minute Online Window
- Auto-Logout (15 min inactivity)
- Session Time Tracking
- Site Visit Analytics

## 🔧 Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dating_app

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Server
PORT=5000
NODE_ENV=development

# Auth
JWT_SECRET=your-secret-key-change-in-production

# Cleanup
VISITS_RETENTION_DAYS=30
```

## 📚 Documentation

All documentation is located in the `/docs` folder:

- **[FEATURES_DOCUMENTATION.md](docs/FEATURES_DOCUMENTATION.md)** - Complete feature list and API documentation
- **[ACTIVITY_LOGIC.md](docs/ACTIVITY_LOGIC.md)** - User visibility and activity tracking rules
- **[MESSAGING_COMPLETE.md](docs/MESSAGING_COMPLETE.md)** - Messaging system setup guide

## 🧪 Testing

```bash
cd backend
npm test
```

## 📦 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/guest` - Guest login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/heartbeat` - Activity heartbeat

### Profile
- `GET /api/profile` - Get own profile
- `PUT /api/profile` - Update profile
- `GET /api/profile/matches/suggestions` - Get matches

### Friends
- `POST /api/friends/request` - Send friend request
- `GET /api/friends` - Get friends list
- `PUT /api/friends/request/:id/accept` - Accept request

### Messages
- `GET /api/messages/conversations` - Get conversations
- `POST /api/messages/send` - Send message
- `GET /api/messages/:conversationId` - Get messages

### Safety
- `POST /api/safety/report` - Report user
- `POST /api/safety/block` - Block user
- `GET /api/safety/tips` - Get safety tips

[See full API documentation](docs/FEATURES_DOCUMENTATION.md#api-endpoints)

## 🛠️ Tech Stack

**Frontend:**
- React 18
- React Router
- Socket.IO Client
- Vite
- CSS Modules

**Backend:**
- Node.js & Express
- PostgreSQL
- Redis
- Socket.IO
- JWT Authentication
- bcrypt

**DevOps:**
- Docker & Docker Compose
- Git

## 🚀 Deployment

### Production Checklist
- [ ] Set up PostgreSQL (AWS RDS / managed service)
- [ ] Set up Redis (AWS ElastiCache / managed service)
- [ ] Deploy backend (AWS / DigitalOcean / Heroku)
- [ ] Deploy frontend (Vercel / Netlify)
- [ ] Configure domain & SSL/TLS
- [ ] Set up image hosting (Cloudinary / S3)
- [ ] Configure email service
- [ ] Add Privacy Policy & Terms of Service

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👤 Author

**Abhinay Reddy**
- GitHub: [@abhinayreddy7884](https://github.com/abhinayreddy7884)

## 🙏 Acknowledgments

- Socket.IO for real-time communication
- PostgreSQL for robust database
- Redis for fast caching
- React & Vite for modern frontend development

---

**Status:** 95% Ready for Production Launch 🚀
