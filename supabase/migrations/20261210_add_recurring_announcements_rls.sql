-- Add RLS policies for recurring_announcements table
-- This fixes silent update failures that prevented edits from persisting

-- Enable RLS on recurring_announcements if not already enabled
ALTER TABLE public.recurring_announcements ENABLE ROW LEVEL SECURITY;

-- Users can view recurring announcements for their own profile or profiles they have access to
CREATE POLICY IF NOT EXISTS "Users can view accessible recurring announcements" 
ON public.recurring_announcements
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.profile_slug = recurring_announcements.profile_slug
    AND users.id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.profile_shares
    WHERE profile_shares.profile_slug = recurring_announcements.profile_slug
    AND profile_shares.shared_with_id = auth.uid()
  )
);

-- Users can create recurring announcements for their own profile
CREATE POLICY IF NOT EXISTS "Users can create recurring announcements for their profile" 
ON public.recurring_announcements
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.profile_slug = recurring_announcements.profile_slug
    AND users.id = auth.uid()
  )
);

-- Users can update recurring announcements for profiles they own or edit
CREATE POLICY IF NOT EXISTS "Users can update accessible recurring announcements" 
ON public.recurring_announcements
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.profile_slug = recurring_announcements.profile_slug
    AND users.id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.profile_shares
    WHERE profile_shares.profile_slug = recurring_announcements.profile_slug
    AND profile_shares.shared_with_id = auth.uid()
    AND profile_shares.role = 'editor'
  )
);

-- Users can delete (soft delete via is_active) recurring announcements for profiles they own or edit
CREATE POLICY IF NOT EXISTS "Users can delete accessible recurring announcements" 
ON public.recurring_announcements
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.profile_slug = recurring_announcements.profile_slug
    AND users.id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.profile_shares
    WHERE profile_shares.profile_slug = recurring_announcements.profile_slug
    AND profile_shares.shared_with_id = auth.uid()
    AND profile_shares.role = 'editor'
  )
);

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recurring_announcements TO authenticated;
