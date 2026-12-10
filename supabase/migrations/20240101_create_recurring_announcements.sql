-- Create recurring_announcements table
-- This table was created manually in production but never had a formal migration

CREATE TABLE IF NOT EXISTS public.recurring_announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    audience TEXT NOT NULL DEFAULT 'ward',
    custom_audience_label TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    images JSONB
);

-- Create index on profile_slug for performance
CREATE INDEX IF NOT EXISTS idx_recurring_announcements_profile_slug 
ON public.recurring_announcements(profile_slug);

-- Create index on is_active for filtering
CREATE INDEX IF NOT EXISTS idx_recurring_announcements_is_active 
ON public.recurring_announcements(is_active);

-- Create index on sort_order for ordering
CREATE INDEX IF NOT EXISTS idx_recurring_announcements_sort_order 
ON public.recurring_announcements(sort_order);
