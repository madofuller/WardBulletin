import { describe, it, expect, beforeEach, vi } from 'vitest';
import { recurringAnnouncementsService } from './recurringAnnouncementsService';
import { supabase } from './supabase';

// Mock Supabase
vi.mock('./supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn()
    }))
  }
}));

describe('recurringAnnouncementsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('convertToRecurring', () => {
    it('should update existing recurring announcement when recurringAnnouncementId is provided', async () => {
      const mockAnnouncement = {
        recurringAnnouncementId: 'existing-id',
        title: 'Updated Title',
        content: 'Updated content',
        audience: 'ward',
        images: []
      };

      const mockUpdatedData = {
        id: 'existing-id',
        ...mockAnnouncement,
        profile_slug: 'test-profile',
        is_active: true,
        created_at: '2026-01-01',
        updated_at: '2026-12-10'
      };

      // Mock the update call
      const mockFrom = vi.fn(() => ({
        update: vi.fn(() => ({
          eq: vi.fn().mockReturnThis(),
          select: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: mockUpdatedData, error: null }))
          }))
        }))
      }));

      (supabase.from as any) = mockFrom;

      const result = await recurringAnnouncementsService.convertToRecurring(
        mockAnnouncement,
        'test-profile'
      );

      expect(result).toEqual(mockUpdatedData);
      expect(mockFrom).toHaveBeenCalledWith('recurring_announcements');
    });

    it('should create new recurring announcement when no recurringAnnouncementId is provided', async () => {
      const mockAnnouncement = {
        title: 'New Announcement',
        content: 'New content',
        audience: 'ward',
        images: []
      };

      const mockCreatedData = {
        id: 'new-id',
        ...mockAnnouncement,
        profile_slug: 'test-profile',
        is_active: true,
        created_at: '2026-12-10',
        updated_at: '2026-12-10'
      };

      // Mock the max sort order query and insert
      const mockFrom = vi.fn((table: string) => {
        if (table === 'recurring_announcements') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockReturnThis(),
              limit: vi.fn(() => Promise.resolve({ data: [], error: null }))
            })),
            insert: vi.fn(() => ({
              select: vi.fn(() => ({
                single: vi.fn(() => Promise.resolve({ data: mockCreatedData, error: null }))
              }))
            }))
          };
        }
        return {};
      });

      (supabase.from as any) = mockFrom;

      const result = await recurringAnnouncementsService.convertToRecurring(
        mockAnnouncement,
        'test-profile'
      );

      expect(result).toBeTruthy();
      expect(mockFrom).toHaveBeenCalledWith('recurring_announcements');
    });

    it('should return null when update fails', async () => {
      const mockAnnouncement = {
        recurringAnnouncementId: 'existing-id',
        title: 'Updated Title',
        content: 'Updated content',
        audience: 'ward'
      };

      const mockFrom = vi.fn(() => ({
        update: vi.fn(() => ({
          eq: vi.fn().mockReturnThis(),
          select: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: null, error: { message: 'Update failed' } }))
          }))
        }))
      }));

      (supabase.from as any) = mockFrom;

      const result = await recurringAnnouncementsService.convertToRecurring(
        mockAnnouncement,
        'test-profile'
      );

      expect(result).toBeNull();
    });

    it('should preserve images when converting', async () => {
      const mockAnnouncement = {
        title: 'Announcement with Images',
        content: 'Content',
        audience: 'ward',
        images: [
          { imageId: 'img1', hideImageOnPrint: false }
        ],
        imageId: 'legacy-img',
        hideImageOnPrint: true
      };

      const mockCreatedData = {
        id: 'new-id',
        title: mockAnnouncement.title,
        content: mockAnnouncement.content,
        audience: mockAnnouncement.audience,
        profile_slug: 'test-profile',
        is_active: true,
        images: [
          { imageId: 'img1', hideImageOnPrint: false },
          { imageId: 'legacy-img', hideImageOnPrint: true }
        ],
        created_at: '2026-12-10',
        updated_at: '2026-12-10'
      };

      const mockFrom = vi.fn((table: string) => {
        if (table === 'recurring_announcements') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn().mockReturnThis(),
              order: vi.fn().mockReturnThis(),
              limit: vi.fn(() => Promise.resolve({ data: [], error: null }))
            })),
            insert: vi.fn(() => ({
              select: vi.fn(() => ({
                single: vi.fn(() => Promise.resolve({ data: mockCreatedData, error: null }))
              }))
            }))
          };
        }
        return {};
      });

      (supabase.from as any) = mockFrom;

      const result = await recurringAnnouncementsService.convertToRecurring(
        mockAnnouncement,
        'test-profile'
      );

      expect(result?.images).toHaveLength(2);
      expect(result?.images).toContainEqual({ imageId: 'img1', hideImageOnPrint: false });
      expect(result?.images).toContainEqual({ imageId: 'legacy-img', hideImageOnPrint: true });
    });
  });

  describe('getAnnouncementsForNewBulletin', () => {
    it('should include recurring announcement IDs for tracking', async () => {
      const mockRecurringAnnouncements = [
        {
          id: 'rec-1',
          profile_slug: 'test-profile',
          title: 'Announcement 1',
          content: 'Content 1',
          audience: 'ward',
          is_active: true,
          sort_order: 0,
          created_at: '2026-01-01',
          updated_at: '2026-01-01'
        },
        {
          id: 'rec-2',
          profile_slug: 'test-profile',
          title: 'Announcement 2',
          content: 'Content 2',
          audience: 'relief_society',
          is_active: true,
          sort_order: 1,
          created_at: '2026-01-02',
          updated_at: '2026-01-02'
        }
      ];

      const mockFrom = vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn(() => Promise.resolve({ data: mockRecurringAnnouncements, error: null }))
      }));

      (supabase.from as any) = mockFrom;

      const result = await recurringAnnouncementsService.getAnnouncementsForNewBulletin('test-profile');

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('rec-1');
      expect(result[1].id).toBe('rec-2');
      expect(result[0].title).toBe('Announcement 1');
      expect(result[1].title).toBe('Announcement 2');
    });
  });
});
