
-- Migration 021: Add discussion moderation flag

ALTER TABLE discussions
ADD COLUMN is_flagged BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX idx_discussions_flagged
ON discussions(created_at DESC)
WHERE is_flagged = TRUE;
