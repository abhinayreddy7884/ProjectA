const express = require('express');
const router = express.Router();

// Dependencies will be set from server.js
let pgPool, redisClient, io;

// Initialize dependencies
router.setDependencies = (pool, redis, socketIo) => {
    pgPool = pool;
    redisClient = redis;
    io = socketIo;
};

// Middleware to verify authentication
const authenticate = async (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    try {
        const session = await redisClient.get(`session:${token}`);
        if (!session) {
            return res.status(401).json({ error: 'Invalid or expired session' });
        }
        req.user = JSON.parse(session);
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(500).json({ error: 'Authentication failed' });
    }
};

// GET /api/messages/conversations - Get all conversations for user
router.get('/conversations', authenticate, async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pgPool.query(`
            SELECT 
                c.id,
                c.user1_id,
                c.user2_id,
                c.last_message_at,
                c.created_at,
                CASE 
                    WHEN c.user1_id = $1 THEN u2.id
                    ELSE u1.id
                END as other_user_id,
                CASE 
                    WHEN c.user1_id = $1 THEN u2.name
                    ELSE u1.name
                END as other_user_name,
                CASE 
                    WHEN c.user1_id = $1 THEN u2.profile_picture
                    ELSE u1.profile_picture
                END as other_user_picture,
                CASE 
                    WHEN c.user1_id = $1 THEN u2.gender
                    ELSE u1.gender
                END as other_user_gender,
                m.message_text as last_message,
                m.sender_id as last_message_sender,
                m.created_at as last_message_time,
                (SELECT COUNT(*) FROM messages 
                 WHERE conversation_id = c.id 
                 AND receiver_id = $1 
                 AND is_read = FALSE) as unread_count
            FROM conversations c
            JOIN users u1 ON c.user1_id = u1.id
            JOIN users u2 ON c.user2_id = u2.id
            LEFT JOIN LATERAL (
                SELECT message_text, sender_id, created_at
                FROM messages
                WHERE conversation_id = c.id
                ORDER BY created_at DESC
                LIMIT 1
            ) m ON true
            WHERE c.user1_id = $1 OR c.user2_id = $1
            ORDER BY c.last_message_at DESC
        `, [userId]);

        res.status(200).json({ conversations: result.rows });

    } catch (error) {
        console.error('Get conversations error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/messages/conversation/:userId - Get or create conversation with user
router.get('/conversation/:otherUserId', authenticate, async (req, res) => {
    try {
        const userId = req.user.id;
        const otherUserId = parseInt(req.params.otherUserId);

        if (userId === otherUserId) {
            return res.status(400).json({ error: 'Cannot message yourself' });
        }

        // Ensure consistent ordering
        const [user1, user2] = userId < otherUserId ? [userId, otherUserId] : [otherUserId, userId];

        // Check if conversation exists
        let conversation = await pgPool.query(
            'SELECT * FROM conversations WHERE user1_id = $1 AND user2_id = $2',
            [user1, user2]
        );

        // Create conversation if it doesn't exist
        if (conversation.rows.length === 0) {
            conversation = await pgPool.query(
                `INSERT INTO conversations (user1_id, user2_id, created_at) 
                 VALUES ($1, $2, NOW()) 
                 RETURNING *`,
                [user1, user2]
            );
        }

        // Get other user info
        const otherUser = await pgPool.query(
            'SELECT id, name, profile_picture, gender FROM users WHERE id = $1',
            [otherUserId]
        );

        res.status(200).json({
            conversation: conversation.rows[0],
            otherUser: otherUser.rows[0]
        });

    } catch (error) {
        console.error('Get/create conversation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/messages/:conversationId - Get messages in conversation
router.get('/:conversationId', authenticate, async (req, res) => {
    try {
        const conversationId = parseInt(req.params.conversationId);
        const userId = req.user.id;
        const { limit = 50, offset = 0 } = req.query;

        // Verify user is part of conversation
        const conversation = await pgPool.query(
            'SELECT * FROM conversations WHERE id = $1 AND (user1_id = $2 OR user2_id = $2)',
            [conversationId, userId]
        );

        if (conversation.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Get messages
        const messages = await pgPool.query(`
            SELECT 
                m.id,
                m.conversation_id,
                m.sender_id,
                m.receiver_id,
                m.message_text,
                m.message_type,
                m.is_read,
                m.read_at,
                m.created_at,
                u.name as sender_name,
                u.profile_picture as sender_picture
            FROM messages m
            JOIN users u ON m.sender_id = u.id
            WHERE m.conversation_id = $1
            ORDER BY m.created_at DESC
            LIMIT $2 OFFSET $3
        `, [conversationId, limit, offset]);

        res.status(200).json({ messages: messages.rows.reverse() }); // Reverse to show oldest first

    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/messages/send - Send a message
router.post('/send', authenticate, async (req, res) => {
    try {
        const { conversationId, receiverId, messageText, messageType = 'text' } = req.body;
        const senderId = req.user.id;

        if (!conversationId || !receiverId || !messageText) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Verify user is part of conversation
        const conversation = await pgPool.query(
            'SELECT * FROM conversations WHERE id = $1 AND (user1_id = $2 OR user2_id = $2)',
            [conversationId, senderId]
        );

        if (conversation.rows.length === 0) {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Insert message
        const result = await pgPool.query(`
            INSERT INTO messages (conversation_id, sender_id, receiver_id, message_text, message_type, created_at)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING *
        `, [conversationId, senderId, receiverId, messageText, messageType]);

        const message = result.rows[0];

        // Get sender info for real-time broadcast
        const sender = await pgPool.query(
            'SELECT id, name, profile_picture FROM users WHERE id = $1',
            [senderId]
        );

        // Emit real-time message via Socket.IO
        if (io) {
            io.to(`user_${receiverId}`).emit('new_message', {
                ...message,
                sender_name: sender.rows[0].name,
                sender_picture: sender.rows[0].profile_picture
            });
        }

        res.status(201).json({ message });

    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/messages/:messageId/read - Mark message as read
router.put('/:messageId/read', authenticate, async (req, res) => {
    try {
        const messageId = parseInt(req.params.messageId);
        const userId = req.user.id;

        // Update message
        const result = await pgPool.query(`
            UPDATE messages
            SET is_read = TRUE, read_at = NOW()
            WHERE id = $1 AND receiver_id = $2
            RETURNING *
        `, [messageId, userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Message not found' });
        }

        // Emit read receipt via Socket.IO
        if (io) {
            io.to(`user_${result.rows[0].sender_id}`).emit('message_read', {
                messageId,
                conversationId: result.rows[0].conversation_id,
                readAt: result.rows[0].read_at
            });
        }

        res.status(200).json({ message: result.rows[0] });

    } catch (error) {
        console.error('Mark read error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/messages/typing - Update typing indicator
router.post('/typing', authenticate, async (req, res) => {
    try {
        const { conversationId, isTyping } = req.body;
        const userId = req.user.id;

        // Emit typing indicator via Socket.IO
        if (io) {
            const conversation = await pgPool.query(
                'SELECT user1_id, user2_id FROM conversations WHERE id = $1',
                [conversationId]
            );

            if (conversation.rows.length > 0) {
                const otherUserId = conversation.rows[0].user1_id === userId 
                    ? conversation.rows[0].user2_id 
                    : conversation.rows[0].user1_id;

                io.to(`user_${otherUserId}`).emit('typing_indicator', {
                    conversationId,
                    userId,
                    isTyping,
                    userName: req.user.name
                });
            }
        }

        res.status(200).json({ success: true });

    } catch (error) {
        console.error('Typing indicator error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/messages/:messageId - Delete a message
router.delete('/:messageId', authenticate, async (req, res) => {
    try {
        const messageId = parseInt(req.params.messageId);
        const userId = req.user.id;

        // Delete message (only sender can delete)
        const result = await pgPool.query(
            'DELETE FROM messages WHERE id = $1 AND sender_id = $2 RETURNING *',
            [messageId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Message not found or access denied' });
        }

        res.status(200).json({ message: 'Message deleted' });

    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
