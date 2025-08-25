import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { contactService } from '../../../services/contact-service';
import { contactRepository } from '../../../repositories/contact-repository';

describe('ContactService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    vi.spyOn(contactRepository, 'findExistingEmails').mockResolvedValue(new Set());
    vi.spyOn(contactRepository, 'insertContacts').mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('bulkInsertContacts', () => {
    it('should process contacts successfully', async () => {
      const jobId = 123;
      const mockContacts = [
        { name: 'Test 1', email: 'test1@example.com', source: 'test' },
        { name: 'Test 2', email: 'test2@example.com', source: 'test' }
      ];

      vi.spyOn(contactRepository, 'findExistingEmails').mockResolvedValue(new Set(['test1@example.com']));

      const result = await contactService.processImport(jobId, mockContacts);

      expect(contactRepository.findExistingEmails).toHaveBeenCalled();
      expect(contactRepository.insertContacts).toHaveBeenCalledWith([
        { name: 'Test 2', email: 'test2@example.com', source: 'test' }
      ]);
      expect(result.insertedCount).toBe(1);
    });

    it('should handle no duplicates', async () => {
      const jobId = 124;
      const mockContacts = [
        { name: 'Test 1', email: 'test1@example.com', source: 'test' }
      ];

      const result = await contactService.processImport(jobId, mockContacts);

      expect(result.insertedCount).toBe(1);
    });

    it('should return 0 for empty contacts array', async () => {
      const jobId = 125;
      const result = await contactService.processImport(jobId, []);
      expect(result.insertedCount).toBe(0);
      expect(contactRepository.findExistingEmails).not.toHaveBeenCalled();
      expect(contactRepository.insertContacts).not.toHaveBeenCalled();
    });

    it('should handle all duplicates', async () => {
      const jobId = 126;
      const mockContacts = [
        { name: 'Test 1', email: 'test1@example.com', source: 'test' },
        { name: 'Test 2', email: 'test2@example.com', source: 'test' }
      ];

      vi.spyOn(contactRepository, 'findExistingEmails').mockResolvedValue(
        new Set(['test1@example.com', 'test2@example.com'])
      );

      const result = await contactService.processImport(jobId, mockContacts);

      expect(contactRepository.insertContacts).not.toHaveBeenCalled();
      expect(result.insertedCount).toBe(0);
    });

    it('should handle repository errors by returning 0', async () => {
      const jobId = 127;
      const mockContacts = [
        { name: 'Test 1', email: 'test1@example.com', source: 'test' }
      ];

      vi.spyOn(contactRepository, 'findExistingEmails').mockRejectedValue(new Error('Database error'));

      const result = await contactService.processImport(jobId, mockContacts);
    
      expect(result.insertedCount).toBe(0);
    }, 10000);

    it('should handle insert errors by returning 0', async () => {
      const jobId = 128;
      const mockContacts = [
        { name: 'Test 1', email: 'test1@example.com', source: 'test' }
      ];

      vi.spyOn(contactRepository, 'findExistingEmails').mockResolvedValue(new Set());
      vi.spyOn(contactRepository, 'insertContacts').mockRejectedValue(new Error('Insert failed'));

      const result = await contactService.processImport(jobId, mockContacts);
    
      expect(result.insertedCount).toBe(0); 
    }, 10000);

    it('should demonstrate retry behavior', async () => {
      const jobId = 129;
      const mockContacts = [
        { name: 'Test 1', email: 'test1@example.com', source: 'test' }
      ];

      const findMock = vi.spyOn(contactRepository, 'findExistingEmails')
        .mockRejectedValueOnce(new Error('First fail'))
        .mockRejectedValueOnce(new Error('Second fail'))
        .mockResolvedValue(new Set());

      const result = await contactService.processImport(jobId, mockContacts);
      
      console.log('Number of findExistingEmails calls:', findMock.mock.calls.length);
      expect(result.insertedCount).toBe(1); 
    }, 15000); 
  });
});