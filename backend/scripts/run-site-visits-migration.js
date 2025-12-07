const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigration() {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    
    try {
        console.log('Connecting to database...');
        await pool.query('SELECT 1');
        console.log('Connected to database');
        
        const migrationPath = path.join(__dirname, 'migrations', 'add_site_visits_table.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        console.log('Running migration: add_site_visits_table.sql');
        await pool.query(migrationSQL);
        console.log('✓ Migration completed successfully!');
        
        // Verify table was created
        const result = await pool.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'site_visits'
            );
        `);
        
        if (result.rows[0].exists) {
            console.log('✓ site_visits table verified');
        } else {
            console.error('✗ site_visits table not found after migration');
        }
        
    } catch (error) {
        console.error('Migration error:', error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

runMigration();
