-- Add character profile fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS relationship_goal VARCHAR(50),
ADD COLUMN IF NOT EXISTS respect_commitment VARCHAR(10),
ADD COLUMN IF NOT EXISTS conflict_resolution VARCHAR(50),
ADD COLUMN IF NOT EXISTS identity_verification_willing VARCHAR(10),
ADD COLUMN IF NOT EXISTS character_bio TEXT;

-- Create index for filtering by relationship goal
CREATE INDEX IF NOT EXISTS idx_users_relationship_goal ON users(relationship_goal);

-- Add comments
COMMENT ON COLUMN users.relationship_goal IS 'User relationship goal: serious, dating, friends, unsure';
COMMENT ON COLUMN users.respect_commitment IS 'Commitment to respect: yes, no';
COMMENT ON COLUMN users.conflict_resolution IS 'How user handles conflicts: calm-discussion, compromise, need-space, avoid';
COMMENT ON COLUMN users.identity_verification_willing IS 'Willing to verify identity: yes, maybe, no';
COMMENT ON COLUMN users.character_bio IS 'Auto-generated bio from character questions';
