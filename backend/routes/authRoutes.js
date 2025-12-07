const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { triggerManualCleanup } = require('../services/cleanupService');
const router = express.Router();

// You'll need to pass these from server.js or import them
// For now, we'll expect them to be passed when mounting the router
let pgPool, redisClient;

// Initialize dependencies (call this from server.js)
router.setDependencies = (pool, redis) => {
    pgPool = pool;
    redisClient = redis;
};

// GET /api/auth/admin-stats - Get total visitor count and registered members (admin only)
router.get('/admin-stats', async (req, res) => {
    try {
        // Count total site visits
        const visitsResult = await pgPool.query('SELECT COUNT(*) as total_visitors FROM site_visits');
        const totalVisitors = parseInt(visitsResult.rows[0].total_visitors) || 0;
        
        // Count registered members (non-guest users with emails)
        const membersResult = await pgPool.query(
            "SELECT COUNT(*) as total_members FROM users WHERE account_type != 'guest' AND email IS NOT NULL"
        );
        const totalMembers = parseInt(membersResult.rows[0].total_members) || 0;
        
        // Count guest users
        const guestsResult = await pgPool.query(
            "SELECT COUNT(*) as total_guests FROM users WHERE account_type = 'guest'"
        );
        const totalGuests = parseInt(guestsResult.rows[0].total_guests) || 0;
        
        // Get breakdown by visitor type
        const visitorBreakdown = await pgPool.query(`
            SELECT 
                visitor_type,
                COUNT(*) as count
            FROM site_visits
            GROUP BY visitor_type
        `);
        
        // Get recent visits (last 24 hours)
        const recentVisits = await pgPool.query(`
            SELECT COUNT(*) as recent_visits
            FROM site_visits
            WHERE created_at > NOW() - INTERVAL '24 hours'
        `);
        
        res.status(200).json({ 
            totalVisitors,
            totalMembers,
            totalGuests,
            visitorBreakdown: visitorBreakdown.rows,
            recentVisits: parseInt(recentVisits.rows[0].recent_visits) || 0,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Get admin stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/register - Register new user
router.post('/register', async (req, res) => {
    const { email, password, name, age, gender, preferences, bio, location, interests, profile_picture, relationshipGoal, respectWomen, conflictResolution, verifyIdentity } = req.body;

    try {
        // Validate input
        if (!email || !password || !name || !age || !gender) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Generate character bio from safety questions
        let characterBio = '';
        if (relationshipGoal || respectWomen || conflictResolution || verifyIdentity) {
            const goalMap = {
                'serious': 'Looking for a serious relationship',
                'dating': 'Interested in casual dating',
                'friends': 'Here to make friends',
                'unsure': 'Exploring what I\'m looking for'
            };
            const conflictMap = {
                'calm-discussion': 'I handle conflicts through calm discussion and understanding',
                'compromise': 'I believe in finding middle ground and compromise',
                'need-space': 'I prefer to take space and revisit issues later',
                'avoid': 'I tend to avoid conflicts when possible'
            };
            const verifyMap = {
                'yes': 'Open to identity verification',
                'maybe': 'May verify identity later',
                'no': 'Prefer to stay anonymous'
            };

            const parts = [];
            if (relationshipGoal) parts.push(goalMap[relationshipGoal] || relationshipGoal);
            if (respectWomen === 'yes') parts.push('Committed to treating everyone with respect');
            if (conflictResolution) parts.push(conflictMap[conflictResolution] || conflictResolution);
            if (verifyIdentity) parts.push(verifyMap[verifyIdentity] || verifyIdentity);
            
            characterBio = parts.join('. ') + '.';
        }

        // Check if user already exists
        const existingUser = await pgPool.query(
            'SELECT id FROM users WHERE email = $1',
            [email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({ error: 'User already exists' });
        }

        // Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Prepare interests JSON
        const interestsJSON = interests && Array.isArray(interests) && interests.length > 0 
            ? JSON.stringify(interests) 
            : null;

        // Insert new user
        const result = await pgPool.query(
            `INSERT INTO users (email, password_hash, name, age, gender, bio, location, interests, profile_picture, preferences, relationship_goal, respect_commitment, conflict_resolution, identity_verification_willing, character_bio, created_at) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW()) 
             RETURNING id, email, name, age, gender, bio, location, profile_picture, relationship_goal, respect_commitment, conflict_resolution, identity_verification_willing, character_bio`,
            [
                email, 
                hashedPassword, 
                name, 
                age, 
                gender, 
                bio || null, 
                location || null, 
                interestsJSON,
                profile_picture || null,
                JSON.stringify(preferences || {}),
                relationshipGoal || null,
                respectWomen || null,
                conflictResolution || null,
                verifyIdentity || null,
                characterBio || null
            ]
        );

        const newUser = result.rows[0];

        // Parse interests for response
        try {
            newUser.interests = interests || [];
        } catch (e) {
            newUser.interests = [];
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: newUser.id, email: newUser.email },
            process.env.JWT_SECRET || 'your-secret-key-change-in-production',
            { expiresIn: '7d' }
        );

        // Store session in Redis
        await redisClient.setEx(`session:${token}`, 604800, JSON.stringify(newUser)); // 7 days expiry

        res.status(201).json({
            message: 'User registered successfully',
            user: newUser,
            token: token
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/login - User login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Validate input
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        // Find user
        const result = await pgPool.query(
            'SELECT id, email, name, age, gender, password_hash, account_type FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // Verify password
        const passwordMatch = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Update last login time in database
        await pgPool.query(
            'UPDATE users SET last_login = NOW() WHERE id = $1',
            [user.id]
        );

        // Remove password hash from response
        delete user.password_hash;

        // Create session with login timestamp
        const loginTime = Date.now();
        const sessionToken = `session_${user.id}_${loginTime}`;
        const sessionData = { ...user, loginTime };
        await redisClient.setEx(`session:${sessionToken}`, 86400, JSON.stringify(sessionData)); // 24h expiry

        // Store login timestamp in Redis for session tracking
        await redisClient.set(`user_status:${user.id}:login_time`, loginTime.toString());
        
        // Track site visit
        await pgPool.query(
            'INSERT INTO site_visits (visitor_type, user_id, session_id, ip_address) VALUES ($1, $2, $3, $4)',
            ['user', user.id, sessionToken, req.ip || 'unknown']
        );

        res.status(200).json({
            message: 'Login successful',
            user,
            token: sessionToken,
            loginTime
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/guest - Guest login (limited access)
router.post('/guest', async (req, res) => {
    try {
        const { name, age, gender } = req.body;
        
        // Generate random 7-character name if not provided
        let guestName;
        if (name && name.trim()) {
            guestName = `Stranger ${name.trim()}`;
        } else {
            // Generate random 7-character alphanumeric string
            const randomString = Array.from({ length: 7 }, () => {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
                return chars.charAt(Math.floor(Math.random() * chars.length));
            }).join('');
            guestName = `Stranger ${randomString}`;
        }
        
        // Insert guest user into database for messaging support
        const guestAge = age || 25;
        const guestGender = gender || 'non-binary';
        
        const result = await pgPool.query(
            `INSERT INTO users (email, password_hash, name, age, gender, is_guest, account_type, created_at, last_login) 
             VALUES (NULL, NULL, $1, $2, $3, TRUE, 'guest', NOW(), NOW()) 
             RETURNING id, name, age, gender, created_at`,
            [guestName, guestAge, guestGender]
        );
        
        const guestUser = result.rows[0];
        const loginTime = Date.now();
        
        // Add additional guest properties
        guestUser.email = null;
        guestUser.account_type = 'guest';
        guestUser.loginTime = loginTime;
        guestUser.is_guest = true;

        // Store guest session in Redis (shorter expiry)
        const sessionToken = `session_guest_${guestUser.id}_${loginTime}`;
        await redisClient.setEx(`session:${sessionToken}`, 3600, JSON.stringify(guestUser)); // 1h expiry

        // Track guest site visit
        await pgPool.query(
            'INSERT INTO site_visits (visitor_type, user_id, session_id, ip_address) VALUES ($1, $2, $3, $4)',
            ['guest', guestUser.id, sessionToken, req.ip || 'unknown']
        );

        res.status(200).json({
            message: 'Guest session created',
            user: guestUser,
            token: sessionToken,
            loginTime,
            limitations: 'Guest account. Register for permanent access and more features.'
        });

    } catch (error) {
        console.error('Guest login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/logout - User logout
router.post('/logout', async (req, res) => {
    const { token } = req.body;

    try {
        if (!token) {
            return res.status(400).json({ error: 'Token required' });
        }

        // Get session data to calculate session time
        const sessionData = await redisClient.get(`session:${token}`);
        
        if (sessionData) {
            const session = JSON.parse(sessionData);
            const userId = session.id;
            const loginTime = session.loginTime || Date.now();
            const sessionDuration = Math.floor((Date.now() - loginTime) / 1000); // in seconds

            // Handle guest users
            if (session.account_type === 'guest' || session.is_guest) {
                // For guest users, delete from database and set last_login to NULL
                await pgPool.query(
                    'UPDATE users SET last_login = NULL WHERE id = $1',
                    [userId]
                );
            } else {
                // For regular users, update total session time and clear last_login to mark as offline
                await pgPool.query(
                    'UPDATE users SET total_session_time = total_session_time + $1, last_login = NULL WHERE id = $2',
                    [sessionDuration, userId]
                );
            }

            // Clean up Redis
            await redisClient.del(`user_status:${userId}:login_time`);
            await redisClient.del(`user_status:${userId}:online`);
            await redisClient.del(`user_status:${userId}:socket`);
        }

        // Delete session from Redis
        await redisClient.del(`session:${token}`);

        res.status(200).json({ message: 'Logged out successfully' });

    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/auth/verify - Verify session token
router.get('/verify', async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');

    try {
        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        // Check session in Redis
        const session = await redisClient.get(`session:${token}`);

        if (!session) {
            return res.status(401).json({ error: 'Invalid or expired session' });
        }

        const user = JSON.parse(session);

        res.status(200).json({
            valid: true,
            user
        });

    } catch (error) {
        console.error('Verify error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/upgrade - Upgrade guest to paid account
router.post('/upgrade', async (req, res) => {
    const { userId, email, password, paymentDetails } = req.body;

    try {
        // Validate guest user
        if (!userId.startsWith('guest_')) {
            return res.status(400).json({ error: 'Only guest users can upgrade' });
        }

        // Validate payment (placeholder - integrate actual payment gateway)
        if (!paymentDetails || !paymentDetails.plan) {
            return res.status(400).json({ error: 'Payment details required' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create permanent user account
        const result = await pgPool.query(
            `INSERT INTO users (email, password_hash, name, account_type, subscription_plan, created_at) 
             VALUES ($1, $2, $3, $4, $5, NOW()) 
             RETURNING id, email, name, account_type, subscription_plan`,
            [email, hashedPassword, 'User', 'paid', paymentDetails.plan]
        );

        const upgradedUser = result.rows[0];

        // Delete old guest session
        const oldToken = `session_${userId}`;
        await redisClient.del(`session:${oldToken}`);

        // Create new session
        const newToken = `session_${upgradedUser.id}_${Date.now()}`;
        await redisClient.setEx(`session:${newToken}`, 86400, JSON.stringify(upgradedUser));

        res.status(200).json({
            message: 'Account upgraded successfully',
            user: upgradedUser,
            token: newToken
        });

    } catch (error) {
        console.error('Upgrade error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/heartbeat - Update user activity
router.post('/heartbeat', async (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    try {
        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const session = await redisClient.get(`session:${token}`);
        if (!session) {
            return res.status(401).json({ error: 'Invalid session' });
        }

        const user = JSON.parse(session);
        
        // Update last_login for regular users (not guests)
        if (user.account_type !== 'guest' && user.id) {
            await pgPool.query(
                'UPDATE users SET last_login = NOW() WHERE id = $1',
                [user.id]
            );
        } else if (user.account_type === 'guest') {
            // Update guest session's loginTime to keep them active
            user.loginTime = Date.now();
            await redisClient.setEx(`session:${token}`, 3600, JSON.stringify(user)); // Reset 1h expiry
        }

        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Heartbeat error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/cleanup - Manually trigger cleanup job
router.post('/cleanup', async (req, res) => {
    try {
        const result = await triggerManualCleanup();
        res.status(200).json(result);
    } catch (error) {
        console.error('Manual cleanup error:', error);
        res.status(500).json({ error: 'Cleanup failed' });
    }
});

module.exports = router;