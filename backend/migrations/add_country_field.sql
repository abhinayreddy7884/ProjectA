-- Add country column to users table
-- This makes country a mandatory field while location becomes optional

ALTER TABLE users ADD COLUMN IF NOT EXISTS country VARCHAR(100);

-- Update existing users with a default country if they have location data
UPDATE users 
SET country = 'Unknown' 
WHERE country IS NULL OR country = '';

-- Make country NOT NULL after setting defaults
ALTER TABLE users ALTER COLUMN country SET NOT NULL;

-- Add index for country for faster filtering
CREATE INDEX IF NOT EXISTS idx_users_country ON users(country);
