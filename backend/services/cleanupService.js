// Cleanup Service - Periodic deletion of old messages and data
// This runs at scheduled intervals to reduce database costs

let pgPool;
let cleanupInterval;

// Initialize the cleanup service
function initCleanupService(pool) {
    pgPool = pool;
    
    // Run cleanup every 24 hours
    const intervalMs = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    
    console.log('🧹 Cleanup service initialized - running every 24 hours');
    
    // Run immediately on startup
    runCleanup();
    
    // Schedule periodic cleanup every 24 hours
    cleanupInterval = setInterval(runCleanup, intervalMs);
}

// Main cleanup function
async function runCleanup() {
    console.log('🧹 Starting cleanup job...');
    const startTime = Date.now();
    
    try {
        // 1. Delete messages for users who are logged out (last_login is NULL or older than 24 hours)
        const messagesDeleted = await deleteMessagesForLoggedOutUsers();
        
        // 2. Delete conversations with no messages
        const conversationsDeleted = await deleteEmptyConversations();
        
        // 3. Delete old typing indicators
        const typingDeleted = await deleteOldTypingIndicators();
        
        // 4. Delete old guest users (older than 24 hours)
        const guestsDeleted = await deleteOldGuests();
        
        // 5. Delete old site visits (optional - keep for analytics or delete old ones)
        const visitsDays = process.env.VISITS_RETENTION_DAYS || 30;
        const visitsDeleted = await deleteOldSiteVisits(visitsDays);
        
        const duration = Date.now() - startTime;
        
        console.log(`✅ Cleanup completed in ${duration}ms:`);
        console.log(`   - Messages deleted (logged out users): ${messagesDeleted}`);
        console.log(`   - Conversations deleted: ${conversationsDeleted}`);
        console.log(`   - Typing indicators deleted: ${typingDeleted}`);
        console.log(`   - Guest users deleted: ${guestsDeleted}`);
        console.log(`   - Site visits deleted: ${visitsDeleted}`);
        
    } catch (error) {
        console.error('❌ Cleanup job failed:', error);
    }
}

// Delete messages for users who are logged out (last_login is NULL or no activity in 24h)
async function deleteMessagesForLoggedOutUsers() {
    try {
        // Find users who are logged out (last_login is NULL or older than 24 hours)
        const loggedOutUsers = await pgPool.query(
            `SELECT id FROM users 
             WHERE last_login IS NULL 
             OR last_login < NOW() - INTERVAL '24 hours'`
        );
        
        if (loggedOutUsers.rows.length === 0) {
            return 0;
        }
        
        const userIds = loggedOutUsers.rows.map(row => row.id);
        
        // Delete all messages where both sender and receiver are logged out
        const result = await pgPool.query(
            `DELETE FROM messages 
             WHERE sender_id = ANY($1) OR receiver_id = ANY($1)`,
            [userIds]
        );
        
        return result.rowCount;
    } catch (error) {
        console.error('Error deleting messages for logged out users:', error);
        return 0;
    }
}

// Delete conversations that have no messages
async function deleteEmptyConversations() {
    try {
        const result = await pgPool.query(
            `DELETE FROM conversations 
             WHERE id NOT IN (SELECT DISTINCT conversation_id FROM messages)`
        );
        return result.rowCount;
    } catch (error) {
        console.error('Error deleting empty conversations:', error);
        return 0;
    }
}

// Delete all typing indicators (they're temporary anyway)
async function deleteOldTypingIndicators() {
    try {
        const result = await pgPool.query(
            `DELETE FROM typing_indicators 
             WHERE updated_at < NOW() - INTERVAL '5 minutes'`
        );
        return result.rowCount;
    } catch (error) {
        console.error('Error deleting typing indicators:', error);
        return 0;
    }
}

// Delete guest users older than 24 hours
async function deleteOldGuests() {
    try {
        const result = await pgPool.query(
            `DELETE FROM users 
             WHERE account_type = 'guest' 
             AND created_at < NOW() - INTERVAL '24 hours'`
        );
        return result.rowCount;
    } catch (error) {
        console.error('Error deleting old guests:', error);
        return 0;
    }
}

// Delete old site visits for analytics cleanup
async function deleteOldSiteVisits(days) {
    try {
        const result = await pgPool.query(
            `DELETE FROM site_visits 
             WHERE created_at < NOW() - INTERVAL '${days} days'`
        );
        return result.rowCount;
    } catch (error) {
        console.error('Error deleting old site visits:', error);
        return 0;
    }
}

// Manual cleanup trigger (for admin endpoint)
async function triggerManualCleanup() {
    console.log('🔧 Manual cleanup triggered');
    await runCleanup();
    return { success: true, message: 'Cleanup completed' };
}

// Stop the cleanup service
function stopCleanupService() {
    if (cleanupInterval) {
        clearInterval(cleanupInterval);
        console.log('🛑 Cleanup service stopped');
    }
}

module.exports = {
    initCleanupService,
    triggerManualCleanup,
    stopCleanupService
};
