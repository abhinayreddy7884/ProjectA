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
        req.isGuest = req.user.account_type === 'guest';
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(500).json({ error: 'Authentication failed' });
    }
};

// GET /api/profile - Get user profile
router.get('/', authenticate, async (req, res) => {
    try {
        // Handle guest users
        if (req.isGuest) {
            const guestProfile = {
                id: req.user.id,
                email: null,
                name: req.user.name || 'Guest User',
                age: req.user.age || 0,
                gender: req.user.gender || 'unknown',
                bio: 'Browsing as a guest. Register for full access!',
                profile_picture: null,
                location: null,
                interests: [],
                preferences: {},
                account_type: 'guest',
                subscription_plan: null,
                created_at: req.user.created_at,
                total_session_time: 0,
                last_login: null,
                flag_count: 0,
                is_flagged: false,
                current_session_time: 0,
                total_time_with_current: 0
            };
            return res.status(200).json({ profile: guestProfile });
        }

        const result = await pgPool.query(
            `SELECT id, email, name, age, gender, bio, profile_picture, location, 
                    interests, preferences, account_type, subscription_plan, created_at,
                    total_session_time, last_login, flag_count, is_flagged 
             FROM users WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Profile not found' });
        }

        const profile = result.rows[0];
        
        // Parse JSON fields safely
        try {
            profile.interests = profile.interests && profile.interests.trim() !== '' ? JSON.parse(profile.interests) : [];
        } catch (e) {
            profile.interests = [];
        }
        
        try {
            profile.preferences = profile.preferences && profile.preferences.trim() !== '' ? JSON.parse(profile.preferences) : {};
        } catch (e) {
            profile.preferences = {};
        }

        // Get current session duration
        const loginTimeStr = await redisClient.get(`user_status:${req.user.id}:login_time`);
        const currentSessionTime = loginTimeStr ? Math.floor((Date.now() - parseInt(loginTimeStr)) / 1000) : 0;
        profile.current_session_time = currentSessionTime;
        profile.total_time_with_current = (profile.total_session_time || 0) + currentSessionTime;

        res.status(200).json({ profile });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/profile - Update user profile
router.put('/', authenticate, async (req, res) => {
    const { name, age, gender, bio, location, interests, preferences, profile_picture } = req.body;

    try {
        // Prevent guests from updating profile
        if (req.isGuest) {
            return res.status(403).json({ error: 'Guests cannot update profiles. Please register for full access.' });
        }

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (name !== undefined) {
            updates.push(`name = $${paramCount++}`);
            values.push(name);
        }
        if (age !== undefined) {
            updates.push(`age = $${paramCount++}`);
            values.push(age);
        }
        if (gender !== undefined) {
            updates.push(`gender = $${paramCount++}`);
            values.push(gender);
        }
        if (bio !== undefined) {
            updates.push(`bio = $${paramCount++}`);
            values.push(bio);
        }
        if (location !== undefined) {
            updates.push(`location = $${paramCount++}`);
            values.push(location);
        }
        if (interests !== undefined) {
            updates.push(`interests = $${paramCount++}`);
            values.push(JSON.stringify(interests));
        }
        if (preferences !== undefined) {
            updates.push(`preferences = $${paramCount++}`);
            values.push(JSON.stringify(preferences));
        }
        if (profile_picture !== undefined) {
            updates.push(`profile_picture = $${paramCount++}`);
            values.push(profile_picture);
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        values.push(req.user.id);
        
        const result = await pgPool.query(
            `UPDATE users SET ${updates.join(', ')}, updated_at = NOW() 
             WHERE id = $${paramCount} 
             RETURNING id, email, name, age, gender, bio, location, interests, preferences, profile_picture`,
            values
        );

        const updatedProfile = result.rows[0];
        if (updatedProfile.interests && updatedProfile.interests !== '') {
            try {
                updatedProfile.interests = JSON.parse(updatedProfile.interests);
            } catch (e) {
                updatedProfile.interests = [];
            }
        } else {
            updatedProfile.interests = [];
        }
        if (updatedProfile.preferences && updatedProfile.preferences !== '') {
            try {
                updatedProfile.preferences = JSON.parse(updatedProfile.preferences);
            } catch (e) {
                updatedProfile.preferences = {};
            }
        } else {
            updatedProfile.preferences = {};
        }

        // Update session in Redis
        const token = req.headers.authorization?.replace('Bearer ', '');
        const sessionData = { ...req.user, ...updatedProfile };
        await redisClient.setEx(`session:${token}`, 86400, JSON.stringify(sessionData));

        res.status(200).json({
            message: 'Profile updated successfully',
            profile: updatedProfile
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/profile/:userId - Get another user's public profile
router.get('/:userId', authenticate, async (req, res) => {
    const { userId } = req.params;

    try {
        const result = await pgPool.query(
            `SELECT id, name, age, gender, bio, profile_picture, location, interests, flag_count, is_flagged, total_session_time 
             FROM users WHERE id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const profile = result.rows[0];
        if (profile.interests) profile.interests = JSON.parse(profile.interests);

        res.status(200).json({ profile });

    } catch (error) {
        console.error('Get user profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/profile - Delete user account
router.delete('/', authenticate, async (req, res) => {
    const { password } = req.body;

    try {
        if (!password) {
            return res.status(400).json({ error: 'Password required to delete account' });
        }

        // Verify password
        const result = await pgPool.query(
            'SELECT password_hash FROM users WHERE id = $1',
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const bcrypt = require('bcrypt');
        const passwordMatch = await bcrypt.compare(password, result.rows[0].password_hash);

        if (!passwordMatch) {
            return res.status(401).json({ error: 'Invalid password' });
        }

        // Delete user account
        await pgPool.query('DELETE FROM users WHERE id = $1', [req.user.id]);

        // Delete session from Redis
        const token = req.headers.authorization?.replace('Bearer ', '');
        await redisClient.del(`session:${token}`);

        res.status(200).json({ message: 'Account deleted successfully' });

    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/profile/upload-photo - Upload profile photo
router.post('/upload-photo', authenticate, async (req, res) => {
    const { photoUrl } = req.body;

    try {
        if (!photoUrl) {
            return res.status(400).json({ error: 'Photo URL required' });
        }

        await pgPool.query(
            'UPDATE users SET profile_picture = $1, updated_at = NOW() WHERE id = $2',
            [photoUrl, req.user.id]
        );

        res.status(200).json({
            message: 'Profile photo updated successfully',
            photoUrl
        });

    } catch (error) {
        console.error('Upload photo error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/profile/matches - Get potential matches based on preferences
router.get('/matches/suggestions', authenticate, async (req, res) => {
    try {
        const { limit = 10 } = req.query;

        let minAge = 18;
        let maxAge = 100;
        let genderPref = 'any';

        // For guest users, use default preferences; for regular users, fetch from database
        if (!req.isGuest) {
            const userResult = await pgPool.query(
                'SELECT age, gender, preferences, location FROM users WHERE id = $1',
                [req.user.id]
            );

            if (userResult.rows.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            const user = userResult.rows[0];
            const prefs = typeof user.preferences === 'string' ? 
                JSON.parse(user.preferences) : user.preferences || {};

            minAge = prefs.minAge || 18;
            maxAge = prefs.maxAge || 100;
            genderPref = prefs.genderPreference || 'any';
        }

        // Build query to get matches (exclude guest users from database - they'll be added from Redis)
        let query = `
            SELECT id, name, age, gender, bio, profile_picture, location, interests, flag_count, is_flagged, like_count, total_session_time, last_login 
            FROM users 
            WHERE age BETWEEN $1 AND $2
            AND (is_guest = FALSE OR is_guest IS NULL)
        `;
        const params = [minAge, maxAge];

        // Exclude current user if not a guest
        if (!req.isGuest) {
            query += ` AND id != $${params.length + 1}`;
            params.push(req.user.id);
            
            // Exclude blocked users
            query += ` AND id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = $${params.length + 1})`;
            params.push(req.user.id);
        }

        if (genderPref !== 'any') {
            query += ` AND gender = $${params.length + 1}`;
            params.push(genderPref);
        }

        query += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
        params.push(parseInt(limit));

        console.log('Match query:', query); // Debug log
        console.log('Query params:', params); // Debug log

        const result = await pgPool.query(query, params);

        console.log('Matches found:', result.rows.length); // Debug log

        const matches = result.rows.map(match => {
            let interests = [];
            try {
                interests = match.interests && match.interests.trim() !== '' ? JSON.parse(match.interests) : [];
            } catch (e) {
                interests = [];
            }
            return {
                ...match,
                interests
            };
        });

        // First, get all active users from Redis sessions to determine who's actually online
        const FIVE_MINUTES = 5 * 60 * 1000;
        const activeUserIds = new Set();
        
        try {
            const sessionKeys = await redisClient.keys('session:*');
            const now = Date.now();
            
            for (const key of sessionKeys) {
                const sessionData = await redisClient.get(key);
                if (sessionData) {
                    const session = JSON.parse(sessionData);
                    const sessionAge = now - (session.loginTime || 0);
                    
                    // Track all active users (within last 5 minutes) 
                    if (sessionAge < FIVE_MINUTES && session.id !== req.user.id) {
                        activeUserIds.add(session.id);
                    }
                }
            }
            
            console.log('Active users from Redis:', activeUserIds.size);
        } catch (err) {
            console.error('Error fetching Redis sessions:', err);
        }

        // Filter database matches to only show users who are active in Redis
        const activeMatches = matches.filter(match => activeUserIds.has(match.id));
        
        console.log('Active matches from database:', activeMatches.length);

        // Track user IDs already added to prevent duplicates
        const existingUserIds = new Set(activeMatches.map(m => m.id));

        // Now add guest users from Redis (only guests who aren't in database results)
        try {
            const sessionKeys = await redisClient.keys('session:*');
            const now = Date.now();
            
            for (const key of sessionKeys) {
                const sessionData = await redisClient.get(key);
                if (sessionData) {
                    const session = JSON.parse(sessionData);
                    const sessionAge = now - (session.loginTime || 0);
                    
                    // Only add guests that are active, not current user, and not already in the list
                    if (session.account_type === 'guest' && 
                        session.id !== req.user.id && 
                        sessionAge < FIVE_MINUTES &&
                        !existingUserIds.has(session.id)) {
                        
                        activeMatches.push({
                            id: session.id,
                            name: session.name || 'Stranger Guest',
                            age: session.age || 0,
                            gender: session.gender || 'unknown',
                            bio: 'Browsing as a guest',
                            profile_picture: null,
                            location: null,
                            interests: [],
                            flag_count: 0,
                            is_flagged: false,
                            like_count: 0,
                            total_session_time: 0,
                            last_login: session.created_at || new Date().toISOString(),
                            is_guest: true
                        });
                        existingUserIds.add(session.id);
                    }
                }
            }
            
            console.log('Guest users added:', activeMatches.filter(m => m.is_guest).length);
        } catch (err) {
            console.error('Error adding guest users:', err);
        }

        console.log('Total matches before filter:', matches.length);
        console.log('Active matches after filter:', activeMatches.length);

        res.status(200).json({ matches: activeMatches });

    } catch (error) {
        console.error('Get matches error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/profile/flag/:userId - Flag a user as spam/scam
router.post('/flag/:userId', authenticate, async (req, res) => {
    const { userId } = req.params;
    const { reason, description } = req.body;

    try {
        if (!reason) {
            return res.status(400).json({ error: 'Reason required' });
        }

        if (userId == req.user.id) {
            return res.status(400).json({ error: 'Cannot flag yourself' });
        }

        // Check if user already flagged this person
        const existingFlag = await pgPool.query(
            'SELECT id FROM user_flags WHERE flagger_id = $1 AND flagged_user_id = $2',
            [req.user.id, userId]
        );

        if (existingFlag.rows.length > 0) {
            return res.status(400).json({ error: 'You have already flagged this user' });
        }

        // Insert flag
        await pgPool.query(
            'INSERT INTO user_flags (flagger_id, flagged_user_id, reason, description) VALUES ($1, $2, $3, $4)',
            [req.user.id, userId, reason, description || '']
        );

        // Update user's flag count and ban if needed
        const flagResult = await pgPool.query(
            `UPDATE users 
             SET flag_count = flag_count + 1, 
                 is_flagged = CASE WHEN flag_count + 1 >= 3 THEN true ELSE is_flagged END,
                 account_status = CASE WHEN flag_count + 1 >= 5 THEN 'banned' ELSE account_status END,
                 banned_until = CASE WHEN flag_count + 1 >= 5 THEN NOW() + INTERVAL '1 day' ELSE banned_until END
             WHERE id = $1
             RETURNING flag_count, is_flagged, account_status`,
            [userId]
        );

        // Block the flagged user from the flagger's view
        await pgPool.query(
            'INSERT INTO blocked_users (blocker_id, blocked_id, reason) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
            [req.user.id, userId, `Flagged for: ${reason}`]
        );

        const flagCount = flagResult.rows[0].flag_count;
        const status = flagResult.rows[0].account_status;
        
        console.log(`User ${userId} flagged. Total flags: ${flagCount}, Status: ${status}`);

        res.status(200).json({ 
            message: status === 'banned' 
                ? `User has been banned for 1 day due to multiple flags (${flagCount} total)`
                : 'User flagged and blocked successfully',
            flagCount: flagCount,
            isFlagged: flagResult.rows[0].is_flagged,
            status: status
        });

    } catch (error) {
        console.error('Flag user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/profile/like/:userId - Like a user
router.post('/like/:userId', authenticate, async (req, res) => {
    const { userId } = req.params;

    try {
        if (userId == req.user.id) {
            return res.status(400).json({ error: 'Cannot like yourself' });
        }

        // Check if user already liked this person
        const existingLike = await pgPool.query(
            'SELECT id FROM user_likes WHERE liker_id = $1 AND liked_user_id = $2',
            [req.user.id, userId]
        );

        if (existingLike.rows.length > 0) {
            return res.status(400).json({ error: 'You have already liked this user' });
        }

        // Insert like
        await pgPool.query(
            'INSERT INTO user_likes (liker_id, liked_user_id) VALUES ($1, $2)',
            [req.user.id, userId]
        );

        // Update user's like count
        const likeResult = await pgPool.query(
            'UPDATE users SET like_count = like_count + 1 WHERE id = $1 RETURNING like_count',
            [userId]
        );

        console.log(`User ${userId} liked. Total likes: ${likeResult.rows[0].like_count}`);

        res.status(200).json({ 
            message: 'User liked successfully',
            likeCount: likeResult.rows[0].like_count
        });

    } catch (error) {
        console.error('Like user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
