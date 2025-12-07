const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runMigration() {
    try {
        console.log('Reading migration file...');
        const migrationPath = path.join(__dirname, 'migrations', 'add_messaging.sql');
        const sql = fs.readFileSync(migrationPath, 'utf8');
        
        console.log('Executing migration...');
        await pool.query(sql);
        
        console.log('✅ Migration completed successfully!');
        console.log('Created tables: conversations, messages, typing_indicators');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

runMigration();
