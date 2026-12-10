-- Add ability to track which recurring announcement a bulletin announcement came from
-- This allows:
-- 1. Updating bulletin announcements when their source recurring announcement is edited
-- 2. Updating the correct recurring announcement when "Save as Recurring" is clicked on an announcement
-- 3. Proper de-duplication based on source rather than title matching

-- Note: Announcements are stored as JSONB in the bulletins.data column
-- We cannot add a foreign key constraint, but we document the relationship:
-- bulletins.data->'announcements'[n]->>'recurringAnnouncementId' references recurring_announcements.id

-- This migration is a documentation/marker migration since the actual change
-- is in the application code that reads/writes the JSONB structure.
-- The recurring_announcement_id field will be added to the Announcement interface
-- and handled in:
-- - populateWithRecurringAnnouncements() when creating new bulletins
-- - convertToRecurring() when saving announcements as recurring
-- - RecurringAnnouncementsModal when users add recurring announcements to bulletins

-- Verify the recurring_announcements table exists and has proper structure
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'recurring_announcements'
    ) THEN
        RAISE EXCEPTION 'recurring_announcements table does not exist';
    END IF;
    
    -- Verify required columns exist
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'recurring_announcements'
        AND column_name = 'profile_slug'
    ) THEN
        RAISE EXCEPTION 'recurring_announcements.profile_slug column missing';
    END IF;
END $$;

-- Add comment documenting the relationship
COMMENT ON TABLE recurring_announcements IS 
'Recurring announcements that are automatically added to new bulletins. 
Bulletin announcements may reference a recurring announcement via recurringAnnouncementId 
in the JSONB structure.';
