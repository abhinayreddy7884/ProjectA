const express = require('express');
const router = express.Router();

// Dependencies will be set from server.js
let pgPool, redisClient;

// Initialize dependencies
router.setDependencies = (pool, redis) => {
    pgPool = pool;
    redisClient = redis;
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

// POST /api/safety/report - Report a user or incident
router.post('/report', authenticate, async (req, res) => {
    const { reportedUserId, reason, description, category, incidentDate } = req.body;

    try {
        // Validate input
        if (!reportedUserId || !reason || !category) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Insert report into database
        const result = await pgPool.query(
            `INSERT INTO safety_reports 
             (reporter_id, reported_user_id, reason, description, category, incident_date, status, created_at) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) 
             RETURNING id, reporter_id, reported_user_id, reason, category, status, created_at`,
            [req.user.id, reportedUserId, reason, description || null, category, 
             incidentDate || new Date(), 'pending']
        );

        const report = result.rows[0];

        // Store report count in Redis for quick access
        await redisClient.incr(`report_count:${reportedUserId}`);

        // Check if user has been reported multiple times (flagging system)
        const reportCount = await redisClient.get(`report_count:${reportedUserId}`);
        if (parseInt(reportCount) >= 3) {
            // Auto-flag user for review
            await redisClient.set(`user_flagged:${reportedUserId}`, 'true');
            await pgPool.query(
                'UPDATE users SET account_status = $1 WHERE id = $2',
                ['flagged', reportedUserId]
            );
        }

        res.status(201).json({
            message: 'Report submitted successfully',
            report
        });

    } catch (error) {
        console.error('Report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/safety/block - Block a user
router.post('/block', authenticate, async (req, res) => {
    const { blockedUserId } = req.body;

    try {
        if (!blockedUserId) {
            return res.status(400).json({ error: 'User ID required' });
        }

        if (blockedUserId === req.user.id) {
            return res.status(400).json({ error: 'Cannot block yourself' });
        }

        // Check if already blocked
        const existing = await pgPool.query(
            'SELECT id FROM blocked_users WHERE blocker_id = $1 AND blocked_id = $2',
            [req.user.id, blockedUserId]
        );

        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'User already blocked' });
        }

        // Add to blocked list
        await pgPool.query(
            'INSERT INTO blocked_users (blocker_id, blocked_id, created_at) VALUES ($1, $2, NOW())',
            [req.user.id, blockedUserId]
        );

        // Store in Redis for quick lookups
        await redisClient.sAdd(`blocked_by:${req.user.id}`, blockedUserId);

        res.status(200).json({ message: 'User blocked successfully' });

    } catch (error) {
        console.error('Block user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/safety/block/:userId - Unblock a user
router.delete('/block/:userId', authenticate, async (req, res) => {
    const { userId } = req.params;

    try {
        const result = await pgPool.query(
            'DELETE FROM blocked_users WHERE blocker_id = $1 AND blocked_id = $2 RETURNING id',
            [req.user.id, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'User not in blocked list' });
        }

        // Remove from Redis
        await redisClient.sRem(`blocked_by:${req.user.id}`, userId);

        res.status(200).json({ message: 'User unblocked successfully' });

    } catch (error) {
        console.error('Unblock user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/safety/blocked - Get list of blocked users
router.get('/blocked', authenticate, async (req, res) => {
    try {
        const result = await pgPool.query(
            `SELECT u.id, u.name, u.profile_picture, u.gender, bu.created_at as blocked_at 
             FROM blocked_users bu 
             JOIN users u ON bu.blocked_id = u.id 
             WHERE bu.blocker_id = $1 
             ORDER BY bu.created_at DESC`,
            [req.user.id]
        );

        res.status(200).json({ blockedUsers: result.rows });

    } catch (error) {
        console.error('Get blocked users error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/safety/emergency-contact - Add emergency contact
router.post('/emergency-contact', authenticate, async (req, res) => {
    const { name, phone, email, relationship } = req.body;

    try {
        if (!name || !phone) {
            return res.status(400).json({ error: 'Name and phone required' });
        }

        const result = await pgPool.query(
            `INSERT INTO emergency_contacts (user_id, name, phone, email, relationship, created_at) 
             VALUES ($1, $2, $3, $4, $5, NOW()) 
             RETURNING id, name, phone, email, relationship`,
            [req.user.id, name, phone, email || null, relationship || null]
        );

        res.status(201).json({
            message: 'Emergency contact added successfully',
            contact: result.rows[0]
        });

    } catch (error) {
        console.error('Add emergency contact error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/safety/emergency-contacts - Get emergency contacts
router.get('/emergency-contacts', authenticate, async (req, res) => {
    try {
        const result = await pgPool.query(
            'SELECT id, name, phone, email, relationship FROM emergency_contacts WHERE user_id = $1',
            [req.user.id]
        );

        res.status(200).json({ contacts: result.rows });

    } catch (error) {
        console.error('Get emergency contacts error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/safety/emergency-contact/:contactId - Remove emergency contact
router.delete('/emergency-contact/:contactId', authenticate, async (req, res) => {
    const { contactId } = req.params;

    try {
        const result = await pgPool.query(
            'DELETE FROM emergency_contacts WHERE id = $1 AND user_id = $2 RETURNING id',
            [contactId, req.user.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Contact not found' });
        }

        res.status(200).json({ message: 'Emergency contact removed successfully' });

    } catch (error) {
        console.error('Delete emergency contact error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/safety/check-in - Safety check-in for dates
router.post('/check-in', authenticate, async (req, res) => {
    const { location, scheduledTime, contactId } = req.body;

    try {
        if (!location || !scheduledTime) {
            return res.status(400).json({ error: 'Location and scheduled time required' });
        }

        const result = await pgPool.query(
            `INSERT INTO safety_checkins 
             (user_id, location, scheduled_time, contact_id, status, created_at) 
             VALUES ($1, $2, $3, $4, $5, NOW()) 
             RETURNING id, location, scheduled_time, status`,
            [req.user.id, location, scheduledTime, contactId || null, 'pending']
        );

        const checkIn = result.rows[0];

        // Store in Redis with expiry for quick monitoring
        await redisClient.setEx(
            `checkin:${checkIn.id}`,
            86400, // 24 hours
            JSON.stringify(checkIn)
        );

        res.status(201).json({
            message: 'Safety check-in created successfully',
            checkIn
        });

    } catch (error) {
        console.error('Check-in error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/safety/check-in/:checkInId - Update check-in status
router.put('/check-in/:checkInId', authenticate, async (req, res) => {
    const { checkInId } = req.params;
    const { status } = req.body;

    try {
        if (!['completed', 'cancelled', 'emergency'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const result = await pgPool.query(
            `UPDATE safety_checkins 
             SET status = $1, updated_at = NOW() 
             WHERE id = $2 AND user_id = $3 
             RETURNING id, status, updated_at`,
            [status, checkInId, req.user.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Check-in not found' });
        }

        // Update Redis
        const checkIn = result.rows[0];
        await redisClient.setEx(
            `checkin:${checkInId}`,
            86400,
            JSON.stringify(checkIn)
        );

        // If emergency, notify emergency contacts (implementation would go here)
        if (status === 'emergency') {
            // TODO: Trigger emergency notification system
            console.log(`EMERGENCY: User ${req.user.id} triggered emergency alert`);
        }

        res.status(200).json({
            message: 'Check-in status updated successfully',
            checkIn
        });

    } catch (error) {
        console.error('Update check-in error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/safety/tips - Get safety tips
router.get('/tips', authenticate, async (req, res) => {
    const safetyTips = [
        {
            category: 'First Date',
            tips: [
                'Meet in a public place',
                'Tell a friend where you\'re going',
                'Arrange your own transportation',
                'Keep your phone charged',
                'Trust your instincts'
            ]
        },
        {
            category: 'Online Safety',
            tips: [
                'Don\'t share personal information too quickly',
                'Be cautious about what you share on your profile',
                'Watch for red flags in conversations',
                'Verify photos aren\'t fake',
                'Report suspicious behavior'
            ]
        },
        {
            category: 'During the Date',
            tips: [
                'Stay in control of your drink',
                'Have an exit plan',
                'Set up check-in times with friends',
                'Listen to your gut feelings',
                'Don\'t feel obligated to continue if uncomfortable'
            ]
        },
        {
            category: 'After the Date',
            tips: [
                'Let someone know you got home safely',
                'Block users who make you uncomfortable',
                'Report any concerning behavior',
                'Take time to reflect on the experience'
            ]
        }
    ];

    res.status(200).json({ tips: safetyTips });
});

// GET /api/safety/resources - Get safety resources
router.get('/resources', authenticate, async (req, res) => {
    const resources = [
        {
            name: 'National Domestic Violence Hotline',
            phone: '1-800-799-7233',
            website: 'https://www.thehotline.org',
            description: '24/7 support for domestic violence victims'
        },
        {
            name: 'RAINN (Rape, Abuse & Incest National Network)',
            phone: '1-800-656-4673',
            website: 'https://www.rainn.org',
            description: 'Sexual assault support and resources'
        },
        {
            name: 'Crisis Text Line',
            phone: 'Text HOME to 741741',
            website: 'https://www.crisistextline.org',
            description: '24/7 crisis support via text'
        },
        {
            name: 'National Suicide Prevention Lifeline',
            phone: '988',
            website: 'https://988lifeline.org',
            description: '24/7 mental health crisis support'
        }
    ];

    res.status(200).json({ resources });
});

module.exports = router;
