import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { uploadService } from '../../../services/upload-service';
import { addJob } from '../../../workers/utils/worker-utils';
import supabase from '../../../config/supabase';

vi.mock('../../../config/supabase', () => ({
  default: {
    storage: {
      from: vi.fn().mockReturnValue({
        upload: vi.fn()
      })
    }
  }
}));

vi.mock('../../../workers/utils/workerUtils', () => ({
  addJob: vi.fn()
}));

describe('UploadService', () => {
  const mockContacts = [
    { name: 'John Doe', email: 'john@example.com', source: 'upload' },
    { name: 'Jane Smith', email: 'jane@example.com', source: 'upload' }
  ];

  const mockSupabaseResponse = {
    error: null,
    data: { path: 'imports/import-1234567890.json' }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    vi.mocked(supabase.storage.from).mockReturnValue({
      upload: vi.fn().mockResolvedValue(mockSupabaseResponse)
    } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('uploadContactsToStorage', () => {
    it('should include jobId in the uploaded filename', async () => {
      vi.spyOn(Date, 'now').mockReturnValue(1234567890);

      const result = await uploadService.handleContactUpload(mockContacts);

      expect(supabase.storage.from('imports').upload).toHaveBeenCalledWith(
        'import-1234567890.json',
        expect.any(String),
        expect.any(Object)
      );
    });

    it('should upload valid JSON content', async () => {
      await uploadService.handleContactUpload(mockContacts);

      const uploadCall = vi.mocked(supabase.storage.from('imports').upload).mock.calls[0];
      const uploadedContent = uploadCall[1] as string;
      
      expect(() => JSON.parse(uploadedContent)).not.toThrow();
      const parsedContent = JSON.parse(uploadedContent);
      expect(parsedContent).toEqual(mockContacts);
    });

    it('should pass correct content type to Supabase', async () => {
      await uploadService.handleContactUpload(mockContacts);

      expect(supabase.storage.from('imports').upload).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        { contentType: 'application/json' }
      );
    });
  });
});