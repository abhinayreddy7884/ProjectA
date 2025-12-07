const express = require('express');
const http = require('http'); // required for socket.io
const { Server } = require('socket.io'); //web socket server

const cors = require('cors');
require('dotenv').config(); // load env variabless from .env ile

const { Pool } = require('pg');// postgres client
const { createClient } = require('redis'); // redis client
const { initCleanupService } = require('./services/cleanupService'); // cleanup service

// ............CONFIGURATION AND INITIALIZATION............

const app= express();
const httpServer = http.createServer(app); // server for socket.io and express
const PORT = process.env.PORT || 5000;

// Postgresql connection pool configuration
const pgPool = new Pool({ connectionString: process.env.DATABASE_URL });

// Redis client configuration
const redisClient = createClient({ url: `redis://${process.env.REDIS_HOST}:6379` });

// Socket.io server initialization
const io = new Server(httpServer, {
    cors: {
        origin: '*', // allow all origins for simplicity, adjust in production
    },
});

// Middleware
app.use(cors());
app.use(express.json()); // parse JSON request bodies

//... DATABASE AND CACHE CONNECTIONS ............
async function connectDatabaseAndCache() {
    try {
        await pgPool.query('SELECT 1 + 1 AS result'); // simple query to test connection
        console.log('Connected to PostgreSQL database');

        await redisClient.connect();
        console.log('Connected to Redis cache');
    } catch (error) {
        console.error('Error connecting to database or cache:', error);
        process.exit(1); // exit process with failure
    }
}



// ............SOCKET.IO EVENT HANDLERS............
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    
    // User joins their personal room for targeted messages
    socket.on('user_online', (data) => {
        const { userId } = data;
        socket.join(`user_${userId}`);
        console.log(`User ${userId} joined their room`);
        
        // Update online status
        redisClient.set(`user_status:${userId}:online`, 'true');
        redisClient.set(`user_status:${userId}:socket`, socket.id);
        
        // Broadcast online status to friends
        io.emit('user_status_change', { userId, status: 'online' });
    });

    // Student joins the student chat room
    socket.on('join_student_chat', (data) => {
        const { userId, isVerified } = data;
        if (isVerified) {
            socket.join('student_chat_room');
            console.log(`User ${userId} joined student chat room`);
            
            // Notify room of new user (optional)
            socket.to('student_chat_room').emit('user_joined_student_chat', { userId });
        }
    });

    // Student leaves the chat room
    socket.on('leave_student_chat', (data) => {
        const { userId } = data;
        socket.leave('student_chat_room');
        console.log(`User ${userId} left student chat room`);
    });

    // User joins a conversation room
    socket.on('join_conversation', (data) => {
        const { conversationId } = data;
        socket.join(`conversation_${conversationId}`);
        console.log(`Socket ${socket.id} joined conversation ${conversationId}`);
    });

    // User leaves a conversation room
    socket.on('leave_conversation', (data) => {
        const { conversationId } = data;
        socket.leave(`conversation_${conversationId}`);
        console.log(`Socket ${socket.id} left conversation ${conversationId}`);
    });

    // Real-time message sending
    socket.on('send_message', (data) => {
        const { conversationId, receiverId, message } = data;
        console.log(`Message in conversation ${conversationId}: ${message}`);
        
        // Broadcast to specific user
        io.to(`user_${receiverId}`).emit('receive_message', data);
        
        // Also broadcast to conversation room
        socket.to(`conversation_${conversationId}`).emit('receive_message', data);
    });

    // Typing indicators
    socket.on('typing_start', (data) => {
        const { conversationId, receiverId, userName } = data;
        io.to(`user_${receiverId}`).emit('user_typing', { 
            conversationId, 
            userName,
            isTyping: true 
        });
    });

    socket.on('typing_stop', (data) => {
        const { conversationId, receiverId } = data;
        io.to(`user_${receiverId}`).emit('user_typing', { 
            conversationId,
            isTyping: false 
        });
    });

    // Message read receipts
    socket.on('message_read', (data) => {
        const { messageId, senderId, conversationId } = data;
        io.to(`user_${senderId}`).emit('message_read_receipt', {
            messageId,
            conversationId,
            readAt: new Date()
        });
    });

    // User status updates
    socket.on('update_status', async (data) => {
        await redisClient.set(`user_status:${data.userId}:status`, data.status);
        console.log(`Status updated for user ${data.userId} to ${data.status}`);
        io.emit('status_updated', data);
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        // Note: We can't easily get userId here without tracking it
        // Consider maintaining a socket.userId property set during user_online
    });
});
    
    // API ENDPOINTS ............
    app.get('/', (req, res) => {
        res.status(200).json({ message: 'Server is running',status: 'OK' ,database: 'connected'});
    });

    // Load route modules
    const authRoutes = require('./routes/authRoutes');
    const profileRoutes = require('./routes/profileRoutes');
    const safetyRoutes = require('./routes/safetyRoutes');
    const friendRoutes = require('./routes/friendRoutes');
    const messageRoutes = require('./routes/messageRoutes');
    const studentRoutes = require('./routes/studentRoutes');

    // Inject dependencies into routes
    authRoutes.setDependencies(pgPool, redisClient);
    profileRoutes.setDependencies(pgPool, redisClient);
    safetyRoutes.setDependencies(pgPool, redisClient);
    friendRoutes.setDependencies(pgPool, redisClient);
    messageRoutes.setDependencies(pgPool, redisClient, io);
    studentRoutes.setDependencies(pgPool, redisClient, io);

    // Mount routes
    app.use('/api/auth', authRoutes);
    app.use('/api/profile', profileRoutes);
    app.use('/api/safety', safetyRoutes);
    app.use('/api/friends', friendRoutes);
    app.use('/api/messages', messageRoutes);
    app.use('/api/student', studentRoutes);

//................START SERVER............

// connect to database and cache, then start server
connectDatabaseAndCache().then(() => {
    httpServer.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
        
        // Initialize cleanup service after server starts
        initCleanupService(pgPool);
    });
});
