-- Migration: Add support for guest users in messaging
-- This allows guest users to be stored temporarily in the users table

-- Add account_type column to users table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='account_type') THEN
        ALTER TABLE users ADD COLUMN account_type VARCHAR(20) DEFAULT 'registered';
    END IF;
END $$;

-- Add is_guest column as boolean for easier querying
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='is_guest') THEN
        ALTER TABLE users ADD COLUMN is_guest BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- Make email nullable for guest users
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- Add unique constraint on email only for non-null values
DROP INDEX IF EXISTS idx_users_email;
CREATE UNIQUE INDEX idx_users_email ON users(email) WHERE email IS NOT NULL;

-- Create index for cleaning up old guest users
CREATE INDEX IF NOT EXISTS idx_users_guest_created ON users(created_at) WHERE is_guest = TRUE;

-- Function to clean up old guest users (older than 24 hours)
CREATE OR REPLACE FUNCTION cleanup_old_guests() RETURNS void AS $$
BEGIN
    DELETE FROM users 
    WHERE is_guest = TRUE 
    AND created_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION cleanup_old_guests() IS 'Deletes guest users older than 24 hours';
