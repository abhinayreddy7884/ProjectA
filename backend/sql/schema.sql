-- Dating Application Database Schema

-- Drop tables if they exist (for clean setup)
DROP TABLE IF EXISTS site_visits CASCADE;
DROP TABLE IF EXISTS friend_requests CASCADE;
DROP TABLE IF EXISTS safety_checkins CASCADE;
DROP TABLE IF EXISTS emergency_contacts CASCADE;
DROP TABLE IF EXISTS blocked_users CASCADE;
DROP TABLE IF EXISTS safety_reports CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table (Scalable for multiple communities)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    age INTEGER NOT NULL,
    gender VARCHAR(50) NOT NULL,
    bio TEXT,
    profile_picture VARCHAR(500),
    location VARCHAR(255),
    
    -- Community & Affiliation (Scalable for expansion)
    community_type VARCHAR(50) DEFAULT 'college_student', -- college_student, young_professional, alumni, general, etc.
    university VARCHAR(255), -- e.g., "Harvard University", "MIT"
    graduation_year INTEGER, -- For students and alumni
    student_verified BOOLEAN DEFAULT FALSE, -- .edu email verification
    occupation VARCHAR(255), -- For young professionals expansion
    company VARCHAR(255), -- For young professionals expansion
    
    interests JSONB DEFAULT '[]',
    preferences JSONB DEFAULT '{}',
    account_type VARCHAR(50) DEFAULT 'free', -- free, premium, gold
    account_status VARCHAR(50) DEFAULT 'active', -- active, flagged, suspended, banned
    subscription_plan VARCHAR(50),
    subscription_expires_at TIMESTAMP, -- Track premium expiration
    flag_count INTEGER DEFAULT 0,
    is_flagged BOOLEAN DEFAULT FALSE,
    banned_until TIMESTAMP, -- When temporary ban expires
    last_login TIMESTAMP,
    total_session_time INTEGER DEFAULT 0, -- in seconds
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Site visits tracking table
CREATE TABLE site_visits (
    id SERIAL PRIMARY KEY,
    visitor_type VARCHAR(50) NOT NULL, -- 'guest' or 'user'
    user_id INTEGER, -- NULL for guests
    session_id VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Safety reports table
CREATE TABLE safety_reports (
    id SERIAL PRIMARY KEY,
    reporter_id INTEGER NOT NULL,
    reported_user_id INTEGER NOT NULL,
    reason VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL, -- harassment, fake_profile, inappropriate_content, etc.
    incident_date TIMESTAMP,
    status VARCHAR(50) DEFAULT 'pending', -- pending, reviewed, resolved, dismissed
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reported_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- User flags table (for spam/scam reporting)
CREATE TABLE user_flags (
    id SERIAL PRIMARY KEY,
    flagger_id INTEGER NOT NULL,
    flagged_user_id INTEGER NOT NULL,
    reason VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (flagger_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (flagged_user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(flagger_id, flagged_user_id)
);

-- Blocked users table
CREATE TABLE blocked_users (
    id SERIAL PRIMARY KEY,
    blocker_id INTEGER NOT NULL,
    blocked_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(blocker_id, blocked_id)
);

-- Emergency contacts table
CREATE TABLE emergency_contacts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    relationship VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Safety check-ins table
CREATE TABLE safety_checkins (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    location VARCHAR(255) NOT NULL,
    scheduled_time TIMESTAMP NOT NULL,
    contact_id INTEGER,
    status VARCHAR(50) DEFAULT 'pending', -- pending, completed, cancelled, emergency
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (contact_id) REFERENCES emergency_contacts(id) ON DELETE SET NULL
);

-- Friend requests table
CREATE TABLE friend_requests (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- pending, accepted, rejected, cancelled
    message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(sender_id, receiver_id)
);

-- Create indexes for better performance
CREATE INDEX idx_site_visits_visitor_type ON site_visits(visitor_type);
CREATE INDEX idx_site_visits_user_id ON site_visits(user_id);
CREATE INDEX idx_site_visits_created_at ON site_visits(created_at);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_account_type ON users(account_type);
CREATE INDEX idx_users_is_flagged ON users(is_flagged);

-- Community-based indexes for scalability
CREATE INDEX idx_users_community_type ON users(community_type);
CREATE INDEX idx_users_university ON users(university);
CREATE INDEX idx_users_student_verified ON users(student_verified);
CREATE INDEX idx_users_age ON users(age);
CREATE INDEX idx_users_location ON users(location);
CREATE INDEX idx_users_subscription_plan ON users(subscription_plan);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_safety_reports_reported_user ON safety_reports(reported_user_id);
CREATE INDEX idx_safety_reports_status ON safety_reports(status);
CREATE INDEX idx_user_flags_flagged_user ON user_flags(flagged_user_id);
CREATE INDEX idx_user_flags_flagger ON user_flags(flagger_id);
CREATE INDEX idx_blocked_users_blocker ON blocked_users(blocker_id);
CREATE INDEX idx_blocked_users_blocked ON blocked_users(blocked_id);
CREATE INDEX idx_emergency_contacts_user ON emergency_contacts(user_id);
CREATE INDEX idx_safety_checkins_user ON safety_checkins(user_id);
CREATE INDEX idx_safety_checkins_status ON safety_checkins(status);
CREATE INDEX idx_friend_requests_sender ON friend_requests(sender_id);
CREATE INDEX idx_friend_requests_receiver ON friend_requests(receiver_id);
CREATE INDEX idx_friend_requests_status ON friend_requests(status);
