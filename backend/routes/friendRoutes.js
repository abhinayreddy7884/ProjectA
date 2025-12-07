const express = require('express');
const router = express.Router();

let pgPool, redisClient;

router.setDependencies = (pool, redis) => {
    pgPool = pool;
    redisClient = redis;
};

// POST /api/friends/request - Send friend request
router.post('/request', async (req, res) => {
    const { senderId, receiverId, message } = req.body;

    try {
        if (!senderId || !receiverId) {
            return res.status(400).json({ error: 'Sender and receiver IDs are required' });
        }

        if (senderId === receiverId) {
            return res.status(400).json({ error: 'Cannot send friend request to yourself' });
        }

        // Check if users are blocked
        const blockCheck = await pgPool.query(
            'SELECT id FROM blocked_users WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)',
            [senderId, receiverId]
        );

        if (blockCheck.rows.length > 0) {
            return res.status(403).json({ error: 'Cannot send friend request' });
        }

        // Check if request already exists
        const existingRequest = await pgPool.query(
            'SELECT id, status FROM friend_requests WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1)',
            [senderId, receiverId]
        );

        if (existingRequest.rows.length > 0) {
            const request = existingRequest.rows[0];
            if (request.status === 'accepted') {
                return res.status(409).json({ error: 'You are already friends' });
            } else if (request.status === 'pending') {
                return res.status(409).json({ error: 'Friend request already sent' });
            }
        }

        // Create friend request
        const result = await pgPool.query(
            `INSERT INTO friend_requests (sender_id, receiver_id, message, status, created_at, updated_at)
             VALUES ($1, $2, $3, 'pending', NOW(), NOW())
             RETURNING id, sender_id, receiver_id, status, message, created_at`,
            [senderId, receiverId, message || null]
        );

        res.status(201).json({
            message: 'Friend request sent successfully',
            request: result.rows[0]
        });

    } catch (error) {
        console.error('Send friend request error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/friends/requests/received - Get received friend requests
router.get('/requests/received', async (req, res) => {
    const { userId } = req.query;

    try {
        if (!userId) {
            return res.status(400).json({ error: 'User ID is required' });
        }

        const result = await pgPool.query(
            `SELECT fr.id, fr.sender_id, fr.status, fr.message, fr.created_at,
                    u.name, u.age, u.gender, u.profile_picture, u.bio, u.location
             FROM friend_requests fr
             JOIN users u ON fr.sender_id = u.id
             WHERE fr.receiver_id = $1 AND fr.status = 'pending'
             ORDER BY fr.created_at DESC`,
            [userId]
        );

        res.status(200).json({ requests: result.rows });

    } catch (error) {
        console.error('Get received requests error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/friends/requests/sent - Get sent friend requests
router.get('/requests/sent', async (req, res) => {
    const { userId } = req.query;

    try {
        if (!userId) {
            return res.status(400).json({ error: 'User ID is required' });
        }

        const result = await pgPool.query(
            `SELECT fr.id, fr.receiver_id, fr.status, fr.message, fr.created_at,
                    u.name, u.age, u.gender, u.profile_picture, u.bio, u.location
             FROM friend_requests fr
             JOIN users u ON fr.receiver_id = u.id
             WHERE fr.sender_id = $1 AND fr.status = 'pending'
             ORDER BY fr.created_at DESC`,
            [userId]
        );

        res.status(200).json({ requests: result.rows });

    } catch (error) {
        console.error('Get sent requests error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/friends/request/:id/accept - Accept friend request
router.put('/request/:id/accept', async (req, res) => {
    const { id } = req.params;
    const { userId } = req.body;

    try {
        // Verify the request exists and is for this user
        const requestCheck = await pgPool.query(
            'SELECT sender_id, receiver_id FROM friend_requests WHERE id = $1 AND receiver_id = $2 AND status = $3',
            [id, userId, 'pending']
        );

        if (requestCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Friend request not found' });
        }

        // Accept the request
        const result = await pgPool.query(
            `UPDATE friend_requests 
             SET status = 'accepted', updated_at = NOW()
             WHERE id = $1
             RETURNING id, sender_id, receiver_id, status, updated_at`,
            [id]
        );

        res.status(200).json({
            message: 'Friend request accepted',
            request: result.rows[0]
        });

    } catch (error) {
        console.error('Accept friend request error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/friends/request/:id/reject - Reject friend request
router.put('/request/:id/reject', async (req, res) => {
    const { id } = req.params;
    const { userId } = req.body;

    try {
        // Verify the request exists and is for this user
        const requestCheck = await pgPool.query(
            'SELECT sender_id, receiver_id FROM friend_requests WHERE id = $1 AND receiver_id = $2 AND status = $3',
            [id, userId, 'pending']
        );

        if (requestCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Friend request not found' });
        }

        // Reject the request
        const result = await pgPool.query(
            `UPDATE friend_requests 
             SET status = 'rejected', updated_at = NOW()
             WHERE id = $1
             RETURNING id, sender_id, receiver_id, status, updated_at`,
            [id]
        );

        res.status(200).json({
            message: 'Friend request rejected',
            request: result.rows[0]
        });

    } catch (error) {
        console.error('Reject friend request error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/friends/request/:id - Cancel sent friend request
router.delete('/request/:id', async (req, res) => {
    const { id } = req.params;
    const { userId } = req.query;

    try {
        // Verify the request exists and was sent by this user
        const requestCheck = await pgPool.query(
            'SELECT sender_id FROM friend_requests WHERE id = $1 AND sender_id = $2 AND status = $3',
            [id, userId, 'pending']
        );

        if (requestCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Friend request not found' });
        }

        // Cancel the request
        await pgPool.query(
            `UPDATE friend_requests 
             SET status = 'cancelled', updated_at = NOW()
             WHERE id = $1`,
            [id]
        );

        res.status(200).json({ message: 'Friend request cancelled' });

    } catch (error) {
        console.error('Cancel friend request error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/friends - Get all friends (accepted requests)
router.get('/', async (req, res) => {
    const { userId } = req.query;

    try {
        if (!userId) {
            return res.status(400).json({ error: 'User ID is required' });
        }

        const result = await pgPool.query(
            `SELECT DISTINCT
                CASE 
                    WHEN fr.sender_id = $1 THEN u2.id
                    ELSE u1.id
                END as friend_id,
                CASE 
                    WHEN fr.sender_id = $1 THEN u2.name
                    ELSE u1.name
                END as name,
                CASE 
                    WHEN fr.sender_id = $1 THEN u2.age
                    ELSE u1.age
                END as age,
                CASE 
                    WHEN fr.sender_id = $1 THEN u2.gender
                    ELSE u1.gender
                END as gender,
                CASE 
                    WHEN fr.sender_id = $1 THEN u2.profile_picture
                    ELSE u1.profile_picture
                END as profile_picture,
                CASE 
                    WHEN fr.sender_id = $1 THEN u2.bio
                    ELSE u1.bio
                END as bio,
                CASE 
                    WHEN fr.sender_id = $1 THEN u2.location
                    ELSE u1.location
                END as location,
                fr.updated_at as friends_since
             FROM friend_requests fr
             JOIN users u1 ON fr.sender_id = u1.id
             JOIN users u2 ON fr.receiver_id = u2.id
             WHERE (fr.sender_id = $1 OR fr.receiver_id = $1) AND fr.status = 'accepted'
             ORDER BY fr.updated_at DESC`,
            [userId]
        );

        res.status(200).json({ friends: result.rows });

    } catch (error) {
        console.error('Get friends error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/friends/:friendId - Remove friend
router.delete('/:friendId', async (req, res) => {
    const { friendId } = req.params;
    const { userId } = req.query;

    try {
        if (!userId) {
            return res.status(400).json({ error: 'User ID is required' });
        }

        // Delete the friendship (works both ways)
        const result = await pgPool.query(
            `DELETE FROM friend_requests 
             WHERE ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))
             AND status = 'accepted'
             RETURNING id`,
            [userId, friendId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Friendship not found' });
        }

        res.status(200).json({ message: 'Friend removed successfully' });

    } catch (error) {
        console.error('Remove friend error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
