# Verification Steps for Recurring Announcements Fix

This document describes how to manually test that the recurring announcement editing bug is fixed.

## Prerequisites

1. A Supabase project with the new RLS migration applied
2. A user account with a profile slug
3. Access to create bulletins and recurring announcements

## Test Scenario 1: Edit Recurring Announcement from Modal

**Goal**: Verify that editing a recurring announcement from the Recurring Announcements modal persists and shows up in new bulletins.

### Steps:

1. Sign in to the application
2. Click on "Recurring Announcements" to open the modal
3. Create a new recurring announcement:
   - Title: "Sunday School Lessons - December"
   - Content: "This month we'll study Doctrine & Covenants 1-10"
   - Audience: "Ward"
   - Click "Save"
4. Verify the announcement appears in the list
5. Click "Edit" on the announcement you just created
   - **Expected**: Form scrolls into view
   - **Expected**: Form heading changes to "Edit Recurring Announcement"
6. Modify the content to: "This month we'll study Doctrine & Covenants 11-20 (UPDATED)"
7. Click "Save"
   - **Expected**: Success toast appears
   - **Expected**: Form resets and shows "Create New Recurring Announcement" again
8. Close the modal
9. Create a new bulletin from a template
10. **Expected**: The bulletin contains the announcement with the UPDATED content

### Before the fix:
- Clicking "Edit" didn't make it obvious you were editing (no scroll, same heading)
- The edit might appear to save but would fail silently due to missing RLS policies
- New bulletins would show the old content

### After the fix:
- ✅ Form scrolls to show you're in edit mode
- ✅ Heading changes to "Edit Recurring Announcement"
- ✅ Updates succeed and show proper error if they fail
- ✅ New bulletins show the edited content

## Test Scenario 2: Save as Recurring (No Duplicates)

**Goal**: Verify that "Save as Recurring" updates the existing recurring announcement instead of creating a duplicate.

### Steps:

1. Create a bulletin and add a recurring announcement from the modal:
   - Title: "Youth Activity Night"
   - Content: "Join us every Wednesday at 7pm"
2. In the bulletin editor, expand the "Youth Activity Night" announcement
3. Edit its content to: "Join us every Wednesday at 7pm in the gym (LOCATION ADDED)"
4. Click "Save as Recurring"
   - **Expected**: Success toast says it was converted to recurring
5. Open the Recurring Announcements modal
6. **Expected**: Only ONE "Youth Activity Night" announcement exists (not a duplicate)
7. **Expected**: The announcement has the updated content with "(LOCATION ADDED)"
8. Create a new bulletin
9. **Expected**: New bulletin shows the updated version

### Before the fix:
- "Save as Recurring" would always create a NEW recurring announcement
- You'd end up with duplicates in the recurring list
- New bulletins might show both versions

### After the fix:
- ✅ "Save as Recurring" updates the linked recurring announcement
- ✅ No duplicates created
- ✅ All future bulletins show the updated version

## Test Scenario 3: Template with Stale Recurring Data

**Goal**: Verify that creating a bulletin from a template replaces stale template data with fresh recurring data.

### Steps:

1. Create a recurring announcement:
   - Title: "Sacrament Meeting Times"
   - Content: "9:00 AM Ward A, 11:00 AM Ward B"
2. Create a bulletin from template
3. Save that bulletin as a template (name it "Test Template")
4. Edit the recurring announcement in the modal:
   - Change content to: "9:30 AM Ward A, 11:30 AM Ward B (UPDATED TIMES)"
5. Create a new bulletin from "Test Template"
6. **Expected**: The bulletin shows the UPDATED times from the recurring announcement, not the stale times from the template

### Before the fix:
- The de-dupe logic would see the title match and skip adding the recurring announcement
- The stale template version would win
- User would have to manually update each new bulletin

### After the fix:
- ✅ Stale template data is replaced with fresh recurring data
- ✅ Bulletin automatically shows the latest version
- ✅ No manual updates needed

## Test Scenario 4: Error Handling

**Goal**: Verify that failed updates are surfaced to the user.

### Steps:

1. Open browser console to watch for errors
2. Create a recurring announcement
3. Click "Edit" on the announcement
4. While editing, have another user (or another browser tab) delete this announcement
5. Try to save your edits
6. **Expected**: Clear error message like "No rows were updated. The announcement may have been deleted or you may not have permission to edit it."
7. **Expected**: Error is logged to console

### Before the fix:
- Failed updates would show generic "Failed to save" message
- Zero-row updates wouldn't be caught
- RLS policy rejections would fail silently

### After the fix:
- ✅ Specific error messages for different failure modes
- ✅ Zero-row updates are detected and reported
- ✅ Errors are logged for debugging

## Technical Verification

### Database Check:

```sql
-- Verify RLS policies exist
SELECT schemaname, tablename, policyname, cmd, roles
FROM pg_policies
WHERE tablename = 'recurring_announcements';

-- Expected: 4 policies (SELECT, INSERT, UPDATE, DELETE)
```

### Code Check:

1. Verify `Announcement` type has `recurringAnnouncementId?: string`
2. Verify `populateWithRecurringAnnouncements` includes IDs in returned announcements
3. Verify `convertToRecurring` checks for `recurringAnnouncementId` and updates if present
4. Verify `handleRecurringAnnouncementSelected` preserves `recurringAnnouncementId`

## Success Criteria

All of the following must work:

- [x] Editing recurring announcements from modal persists
- [x] Edit mode is clearly indicated (scroll + heading)
- [x] "Save as Recurring" updates existing linked announcements
- [x] No duplicate recurring announcements created
- [x] Template stale data is replaced with fresh recurring data
- [x] Failed updates surface clear error messages
- [x] Zero-row updates are detected
- [x] Build passes
- [x] Type checking passes
- [x] Tests pass
- [x] Backward compatible (old bulletins still work)
