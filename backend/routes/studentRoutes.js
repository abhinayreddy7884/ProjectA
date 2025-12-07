const express = require('express');
const router = express.Router();

let pgPool, redisClient, io;

// Initialize dependencies
router.setDependencies = (pool, redis, socketIo) => {
    pgPool = pool;
    redisClient = redis;
    io = socketIo;
};

// Middleware to check authentication
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    const jwt = require('jsonwebtoken');
    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Middleware to check student verification
const requireStudentVerification = async (req, res, next) => {
    try {
        const result = await pgPool.query(
            'SELECT is_student_verified FROM users WHERE id = $1',
            [req.user.id]
        );

        if (result.rows.length === 0 || !result.rows[0].is_student_verified) {
            return res.status(403).json({ error: 'Student verification required' });
        }

        next();
    } catch (error) {
        console.error('Student verification check error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Helper function to extract college name from email
function extractCollegeName(email) {
    const domain = email.split('@')[1];
    if (!domain) return 'Unknown';
    
    // Remove .edu and split by dots
    const parts = domain.replace('.edu', '').split('.');
    
    // Capitalize each part
    return parts
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

// Helper function to send verification email
async function sendVerificationEmail(email, code) {
    // TODO: Implement actual email sending (SendGrid, Mailgun, etc.)
    // For now, just log it
    console.log(`Verification email sent to ${email}: Your code is ${code}`);
    
    // In production, use a service like SendGrid:
    /*
    const sgMail = require('@sendgrid/mail');
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    
    const msg = {
        to: email,
        from: 'verify@yourapp.com',
        subject: 'Verify Your Student Email',
        text: `Your verification code is: ${code}`,
        html: `<strong>Your verification code is: ${code}</strong><br>This code expires in 15 minutes.`,
    };
    
    await sgMail.send(msg);
    */
}

// POST /api/student/verify-request - Request student verification
router.post('/verify-request', authenticateToken, async (req, res) => {
    const { email } = req.body;

    try {
        // Validate email
        if (!email || typeof email !== 'string') {
            return res.status(400).json({ error: 'Valid email required' });
        }

        // Check if it's a .edu email
        if (!email.toLowerCase().endsWith('.edu')) {
            return res.status(400).json({ error: 'Must be a .edu email address' });
        }

        // Check if email is already verified by another user
        const existingVerification = await pgPool.query(
            'SELECT id FROM users WHERE student_email = $1 AND id != $2',
            [email.toLowerCase(), req.user.id]
        );

        if (existingVerification.rows.length > 0) {
            return res.status(409).json({ error: 'This email is already verified by another user' });
        }

        // Generate 6-digit verification code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Set expiration (15 minutes from now)
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        // Delete any existing verification request for this user
        await pgPool.query('DELETE FROM student_verifications WHERE user_id = $1', [req.user.id]);

        // Insert new verification request
        await pgPool.query(
            `INSERT INTO student_verifications (user_id, student_email, verification_code, expires_at)
             VALUES ($1, $2, $3, $4)`,
            [req.user.id, email.toLowerCase(), code, expiresAt]
        );

        // Send verification email
        await sendVerificationEmail(email, code);

        res.status(200).json({ 
            message: 'Verification code sent to your email',
            expiresAt: expiresAt.toISOString()
        });

    } catch (error) {
        console.error('Verify request error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/student/verify-confirm - Confirm verification code
router.post('/verify-confirm', authenticateToken, async (req, res) => {
    const { code } = req.body;

    try {
        // Validate code
        if (!code || typeof code !== 'string') {
            return res.status(400).json({ error: 'Verification code required' });
        }

        // Get verification request
        const verification = await pgPool.query(
            `SELECT * FROM student_verifications 
             WHERE user_id = $1 AND verification_code = $2 AND verified = FALSE`,
            [req.user.id, code]
        );

        if (verification.rows.length === 0) {
            return res.status(400).json({ error: 'Invalid verification code' });
        }

        const verificationData = verification.rows[0];

        // Check if expired
        if (new Date() > new Date(verificationData.expires_at)) {
            return res.status(400).json({ error: 'Verification code expired. Please request a new one.' });
        }

        // Extract college name from email
        const collegeName = extractCollegeName(verificationData.student_email);

        // Update verification as verified
        await pgPool.query(
            'UPDATE student_verifications SET verified = TRUE, verified_at = NOW() WHERE id = $1',
            [verificationData.id]
        );

        // Update user as verified student
        await pgPool.query(
            `UPDATE users 
             SET is_student_verified = TRUE, student_email = $1, college_name = $2 
             WHERE id = $3`,
            [verificationData.student_email, collegeName, req.user.id]
        );

        res.status(200).json({ 
            message: 'Student verification successful!',
            collegeName: collegeName
        });

    } catch (error) {
        console.error('Verify confirm error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/student/status - Check verification status
router.get('/status', authenticateToken, async (req, res) => {
    try {
        const result = await pgPool.query(
            'SELECT is_student_verified, student_email, college_name FROM users WHERE id = $1',
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.status(200).json({
            isVerified: result.rows[0].is_student_verified || false,
            studentEmail: result.rows[0].student_email || null,
            collegeName: result.rows[0].college_name || null
        });

    } catch (error) {
        console.error('Get student status error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/student/chat/messages - Get recent chat messages (verified students only)
router.get('/chat/messages', authenticateToken, requireStudentVerification, async (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    try {
        const messages = await pgPool.query(
            `SELECT 
                scm.id,
                scm.user_id,
                scm.user_name,
                scm.message,
                scm.created_at,
                u.college_name
             FROM student_chat_messages scm
             JOIN users u ON scm.user_id = u.id
             ORDER BY scm.created_at DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );

        res.status(200).json({
            messages: messages.rows.reverse(), // Reverse to show oldest first
            total: messages.rows.length
        });

    } catch (error) {
        console.error('Get chat messages error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/student/chat/message - Send chat message (verified students only)
router.post('/chat/message', authenticateToken, requireStudentVerification, async (req, res) => {
    const { message } = req.body;

    try {
        // Validate message
        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return res.status(400).json({ error: 'Message cannot be empty' });
        }

        if (message.length > 1000) {
            return res.status(400).json({ error: 'Message too long (max 1000 characters)' });
        }

        // Get user info
        const userResult = await pgPool.query(
            'SELECT name, college_name FROM users WHERE id = $1',
            [req.user.id]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const { name, college_name } = userResult.rows[0];

        // Insert message
        const result = await pgPool.query(
            `INSERT INTO student_chat_messages (user_id, user_name, message, created_at)
             VALUES ($1, $2, $3, NOW())
             RETURNING id, user_id, user_name, message, created_at`,
            [req.user.id, name, message.trim()]
        );

        const newMessage = {
            ...result.rows[0],
            college_name: college_name
        };

        // Broadcast to all connected students via Socket.IO
        if (io) {
            io.to('student_chat_room').emit('new_student_message', newMessage);
        }

        res.status(201).json({
            message: 'Message sent',
            data: newMessage
        });

    } catch (error) {
        console.error('Send chat message error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/student/stats - Get student chat statistics
router.get('/stats', authenticateToken, requireStudentVerification, async (req, res) => {
    try {
        // Count verified students
        const studentsCount = await pgPool.query(
            'SELECT COUNT(*) as count FROM users WHERE is_student_verified = TRUE'
        );

        // Count messages in last 24 hours
        const recentMessages = await pgPool.query(
            `SELECT COUNT(*) as count FROM student_chat_messages 
             WHERE created_at > NOW() - INTERVAL '24 hours'`
        );

        // Get top colleges
        const topColleges = await pgPool.query(
            `SELECT college_name, COUNT(*) as count 
             FROM users 
             WHERE is_student_verified = TRUE AND college_name IS NOT NULL
             GROUP BY college_name 
             ORDER BY count DESC 
             LIMIT 10`
        );

        res.status(200).json({
            totalStudents: parseInt(studentsCount.rows[0].count) || 0,
            recentMessages: parseInt(recentMessages.rows[0].count) || 0,
            topColleges: topColleges.rows
        });

    } catch (error) {
        console.error('Get student stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
