-- Student Verification Migration
-- Adds student verification tables for .edu email verification

-- Add student verification columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_student_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS student_email VARCHAR(255),
ADD COLUMN IF NOT EXISTS college_name VARCHAR(255);

-- Student verification requests table
CREATE TABLE IF NOT EXISTS student_verifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_email VARCHAR(255) NOT NULL,
    verification_code VARCHAR(6) NOT NULL,
    verified BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP NOT NULL,
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Student chat room messages
CREATE TABLE IF NOT EXISTS student_chat_messages (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_student_verifications_user ON student_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_student_verifications_email ON student_verifications(student_email);
CREATE INDEX IF NOT EXISTS idx_student_chat_messages_created ON student_chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_student_verified ON users(is_student_verified);

-- Comments
COMMENT ON TABLE student_verifications IS 'Stores student email verification requests and codes';
COMMENT ON TABLE student_chat_messages IS 'Messages in the students-only chat room';
COMMENT ON COLUMN users.is_student_verified IS 'Whether user has verified their student status with .edu email';
COMMENT ON COLUMN users.student_email IS 'The verified .edu email address';
COMMENT ON COLUMN users.college_name IS 'College/University name extracted from email';
