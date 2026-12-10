import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock the supabase client
vi.mock('./supabase', () => ({
  supabase: {
    from: vi.fn()
  }
}));

import { recurringAnnouncementsService } from './recurringAnnouncementsService';
import { supabase } from './supabase';

describe('recurringAnnouncementsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('convertToRecurring', () => {
    it('should update existing recurring announcement when announcement has recurringAnnouncementId', async () => {
      const mockUpdate = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  id: 'recurring-123',
                  title: 'Updated Title',
                  content: 'Updated Content',
                  profile_slug: 'test-ward',
                  audience: 'ward',
                  is_active: true
                },
                error: null
              })
            })
          })
        })
      });

      (supabase.from as any).mockReturnValue({
        update: mockUpdate
      });

      const announcement = {
        id: 'announcement-456',
        recurringAnnouncementId: 'recurring-123',
        title: 'Updated Title',
        content: 'Updated Content',
        audience: 'ward',
        images: []
      };

      const result = await recurringAnnouncementsService.convertToRecurring(announcement, 'test-ward');

      expect(result).toBeTruthy();
      expect(result?.id).toBe('recurring-123');
      expect(mockUpdate).toHaveBeenCalled();
    });

    it('should check for existing recurring announcement by title when no recurringAnnouncementId', async () => {
      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: {
                  id: 'recurring-existing',
                  title: 'Sunday School',
                  content: 'Old Content',
                  profile_slug: 'test-ward',
                  audience: 'ward',
                  is_active: true
                },
                error: null
              })
            })
          })
        })
      });

      const mockUpdate = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: {
                id: 'recurring-existing',
                title: 'Sunday School',
                content: 'New Content',
                profile_slug: 'test-ward',
                audience: 'ward',
                is_active: true
              },
              error: null
            })
          })
        })
      });

      let callCount = 0;
      (supabase.from as any).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return { select: mockSelect };
        } else {
          return { update: mockUpdate };
        }
      });

      const announcement = {
        id: 'announcement-789',
        title: 'Sunday School',
        content: 'New Content',
        audience: 'ward',
        images: []
      };

      const result = await recurringAnnouncementsService.convertToRecurring(announcement, 'test-ward');

      expect(result).toBeTruthy();
      expect(result?.id).toBe('recurring-existing');
      expect(result?.content).toBe('New Content');
      expect(mockUpdate).toHaveBeenCalled();
    });

    it('should create new recurring announcement when none exists', async () => {
      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: null,
                error: null
              })
            })
          })
        })
      });

      const mockInsert = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: {
              id: 'recurring-new',
              title: 'New Announcement',
              content: 'New Content',
              profile_slug: 'test-ward',
              audience: 'ward',
              is_active: true,
              sort_order: 0
            },
            error: null
          })
        })
      });

      let callCount = 0;
      (supabase.from as any).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return { select: mockSelect };
        } else if (callCount === 2) {
          // Max sort order query
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({
                    data: null,
                    error: null
                  })
                })
              })
            })
          };
        } else {
          return { insert: mockInsert };
        }
      });

      const announcement = {
        id: 'announcement-new',
        title: 'New Announcement',
        content: 'New Content',
        audience: 'ward',
        images: []
      };

      const result = await recurringAnnouncementsService.convertToRecurring(announcement, 'test-ward');

      expect(result).toBeTruthy();
      expect(result?.id).toBe('recurring-new');
      expect(mockInsert).toHaveBeenCalled();
    });
  });

  describe('getAnnouncementsForNewBulletin', () => {
    it('should include recurringAnnouncementId in returned announcements', async () => {
      const mockData = [
        {
          id: 'recurring-1',
          title: 'Ward Announcements',
          content: 'Content 1',
          profile_slug: 'test-ward',
          audience: 'ward',
          is_active: true,
          created_at: '2024-01-01',
          updated_at: '2024-01-01'
        }
      ];

      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({
                data: mockData,
                error: null
              })
            })
          })
        })
      });

      (supabase.from as any).mockReturnValue({
        select: mockSelect
      });

      const result = await recurringAnnouncementsService.getAnnouncementsForNewBulletin('test-ward');

      expect(result).toHaveLength(1);
      expect(result[0].recurringAnnouncementId).toBe('recurring-1');
      expect(result[0].title).toBe('Ward Announcements');
    });
  });
});
