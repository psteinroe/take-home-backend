import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../../../config/supabase', () => {
  const mockSelect = vi.fn((columns?: string) => {
    const mockIn = vi.fn((column: string, values: any[]) => ({
      data: [], 
      error: null, 
    }));
    return { in: mockIn };
  });

  const mockUpsert = vi.fn((data: any) => ({
    select: vi.fn().mockReturnValue({ error: null })
  }));

  const mockFrom = vi.fn((relation: string) => ({
    select: mockSelect,
    upsert: mockUpsert,
  }));

  return {
    default: {
      from: mockFrom,
    },
  };
});

describe('ContactRepository Tests', () => {
  let contactRepository: any;
  let mockFrom: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    contactRepository = (await import('../../../repositories/contact-repository')).contactRepository;
    
    const supabase = (await import('../../../config/supabase')).default;
    mockFrom = supabase.from;
  });

  it('should call from() with "contacts" table name', async () => {
    const mockQueryBuilder = {
      select: vi.fn().mockReturnValue({
        in: vi.fn().mockReturnValue({
          data: [{ email: 'test@example.com' }],
          error: null,
        }),
      }),
    };

    mockFrom.mockReturnValue(mockQueryBuilder); 

    await contactRepository.findExistingEmails(['test@example.com']);

    expect(mockFrom).toHaveBeenCalledWith('contacts');
  });
});