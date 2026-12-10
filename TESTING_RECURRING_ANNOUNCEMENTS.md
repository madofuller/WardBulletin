# Testing Plan: Recurring Announcements Fix

## Bug Description
When editing a recurring announcement, the changes don't persist to future bulletins. Instead, the old content from copied announcements in templates takes precedence.

## Root Cause
1. Title-based de-duplication in `populateWithRecurringAnnouncements` skipped recurring announcements if an announcement with the same title already existed in the template
2. No link between bulletin announcements and their source recurring announcements
3. "Save as Recurring" always created duplicates instead of updating

## Fix Summary
- Added `recurringAnnouncementId` field to track announcement source
- Changed de-duplication from title-based to ID-based
- Existing announcements are now updated with latest content when creating new bulletins
- "Save as Recurring" updates existing recurring announcements instead of creating duplicates
- Improved UX to clearly show edit mode

## Manual Testing Scenarios

### Scenario 1: Edit Recurring Announcement and Verify in Next Week's Bulletin
**Setup:**
1. Sign in and create a profile
2. Go to Recurring Announcements modal
3. Create a new recurring announcement:
   - Title: "Sunday School Lessons"
   - Content: "December lessons: Lesson 1, Lesson 2, Lesson 3"
   - Audience: Ward
4. Save it

**Test Steps:**
1. Create a new bulletin (New Bulletin button)
2. The "Sunday School Lessons" announcement should appear with December lessons
3. Save this bulletin as a template
4. Go back to Recurring Announcements modal
5. Click "Edit" on "Sunday School Lessons"
6. Verify:
   - Form heading says "Edit Recurring Announcement" (not "Create New")
   - Form scrolls into view
   - Submit button says "Update Recurring Announcement"
   - Cancel button appears (not "Reset")
7. Update the content to: "January lessons: Lesson 4, Lesson 5, Lesson 6"
8. Click "Update Recurring Announcement"
9. Verify success toast shows
10. Create a new bulletin from the template
11. Verify the "Sunday School Lessons" announcement shows January lessons (not December)

**Expected Result:**
✅ The edited content (January lessons) appears in the new bulletin, not the stale template content (December lessons)

### Scenario 2: Save as Recurring Updates Existing Instead of Creating Duplicate
**Setup:**
1. Create a recurring announcement "Youth Activity" with content "Movie night at 7pm"
2. Add it to a bulletin from the Recurring Announcements modal

**Test Steps:**
1. In the bulletin, edit the "Youth Activity" announcement content to "Game night at 7pm"
2. Click "Save as Recurring" on this announcement
3. Go to Recurring Announcements modal
4. Verify there is only ONE "Youth Activity" recurring announcement
5. Verify its content is "Game night at 7pm"
6. Create a new bulletin
7. Verify the "Youth Activity" announcement shows "Game night at 7pm"

**Expected Result:**
✅ Only one recurring announcement exists (no duplicate)
✅ The recurring announcement was updated with the new content
✅ New bulletins get the updated content

### Scenario 3: Template with Multiple Recurring Announcements
**Setup:**
1. Create three recurring announcements:
   - "Ward News" - "Old news content"
   - "Activities" - "Old activities"
   - "Youth Events" - "Old events"
2. Create a bulletin with all three
3. Save as template
4. Edit all three recurring announcements with new content

**Test Steps:**
1. Create a new bulletin from the template
2. Verify all three announcements appear with UPDATED content (not old)
3. Verify no duplicate announcements were created

**Expected Result:**
✅ All announcements show the latest edited content
✅ No duplicates

### Scenario 4: Standalone Announcements
**Setup:**
1. Create a recurring announcement with:
   - Audience: Standalone
   - Custom Label: "Temple News"
   - Content: "Temple closed for cleaning"

**Test Steps:**
1. Add to bulletin
2. Edit the recurring announcement to: "Temple open regular hours"
3. Create new bulletin
4. Verify "Temple News" section shows "Temple open regular hours"

**Expected Result:**
✅ Standalone announcements also update correctly

### Scenario 5: Error Handling
**Test Steps:**
1. Create a recurring announcement
2. In another browser/incognito window, delete that recurring announcement
3. Try to edit it in the first browser
4. Verify an error message appears (not silent failure)

**Expected Result:**
✅ User sees clear error message about the failed update

## Automated Test Coverage

### Unit Tests (src/lib/recurringAnnouncementsService.test.ts)
- ✅ Updates existing recurring announcement when announcement has recurringAnnouncementId
- ✅ Checks for existing by title when no recurringAnnouncementId
- ✅ Creates new when none exists
- ✅ Includes recurringAnnouncementId in announcements for new bulletin

### Integration Points to Verify
- [ ] RLS policies allow updates (check in Supabase dashboard)
- [ ] Migration runs successfully on existing database
- [ ] Existing bulletins without recurringAnnouncementId still work (backward compatibility)
- [ ] Public bulletins still render correctly

## Regression Testing
- [ ] Can still create new recurring announcements
- [ ] Can still delete recurring announcements
- [ ] Can still reorder recurring announcements
- [ ] Image attachments still work
- [ ] All audience types work (ward, relief society, youth, etc.)
- [ ] Standalone announcements with custom labels work
- [ ] Templates without recurring announcements work
- [ ] Bulletins created before this fix still load and save

## Performance Considerations
- No additional database queries added to the common path
- ID-based lookups are more efficient than title-based string comparisons
- Existing indexes on recurring_announcements.id support the new queries

## Backward Compatibility
- Old bulletins without `recurringAnnouncementId` will continue to work
- They will be treated as new announcements that may create duplicates one time
- After "Save as Recurring" is clicked once, they will have the ID and work correctly
- No data migration needed for existing bulletin data (JSONB is flexible)

## Known Limitations
- If a user manually copies the title of a recurring announcement to create a new one, the system will update the existing recurring announcement on "Save as Recurring" (by title match). This is better than creating a duplicate.
- Very old bulletins created before this fix that have been saved as templates may show stale content one time, but will update correctly after the first use post-fix.
