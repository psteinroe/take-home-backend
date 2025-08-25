import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Hono } from 'hono';
import { contactController } from '../../controllers/contact-controller';

const mockUploadContactsToStorage = vi.fn();

vi.mock('../services/upload-service', () => ({
  uploadService: {
    uploadContactsToStorage: mockUploadContactsToStorage
  }
}));

vi.mock('../utils/responseHelper', () => ({
  accepted: vi.fn((c, data) => 
    c.json({ success: true, data }, 202)
  ),
  badRequest: vi.fn((c, message) => 
    c.json({ success: false, error: message }, 400)
  ),
  generalError: vi.fn((c, message) => 
    c.json({ success: false, error: message }, 500)
  )
}));

describe('Contact Controller - /upload-contacts Integration Tests', () => {
  let app: Hono;

  beforeEach(() => {
    app = new Hono();
    app.route('/upload-contacts', contactController);
    vi.clearAllMocks();
    mockUploadContactsToStorage.mockReset();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('POST /upload-contacts', () => {
    const validRequestPayload = {
      source: 'postman-test',
      data: [
        {
          name: 'John Doe',
          email: 'john.doe@example.com'
        },
        {
          name: 'Jane Smith',
          email: 'jane.smith@example.com'
        }
      ]
    };

    it('should reject request with missing source field', async () => {
      const invalidPayload = {
        data: [
          { name: 'John Doe', email: 'john.doe@example.com' }
        ]
      };
      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should reject request with empty source string', async () => {
      const invalidPayload = {
        source: '',
        data: [
          { name: 'John Doe', email: 'john.doe@example.com' }
        ]
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should reject request with missing data field', async () => {
      const invalidPayload = {
        source: 'postman-test'
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should reject request with empty data array', async () => {
      const invalidPayload = {
        source: 'postman-test',
        data: []
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should reject contact with invalid email format', async () => {
      const invalidPayload = {
        source: 'postman-test',
        data: [
          {
            name: 'John Doe',
            email: 'not-a-valid-email'
          }
        ]
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should reject contact with empty name', async () => {
      const invalidPayload = {
        source: 'postman-test',
        data: [
          {
            name: '',
            email: 'john.doe@example.com'
          }
        ]
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should reject contact with missing name field', async () => {
      const invalidPayload = {
        source: 'postman-test',
        data: [
          {
            email: 'john.doe@example.com'
          }
        ]
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should reject contact with missing email field', async () => {
      const invalidPayload = {
        source: 'postman-test',
        data: [
          {
            name: 'John Doe'
          }
        ]
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should handle malformed JSON request', async () => {
      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{ "source": "test", "data": [invalid json}',
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should handle mixed valid and invalid contacts in array', async () => {
      const mixedPayload = {
        source: 'mixed-test',
        data: [
          {
            name: 'Valid Contact',
            email: 'valid@example.com'
          },
          {
            name: 'Invalid Contact',
            email: 'invalid-email-format'
          }
        ]
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mixedPayload),
      });

      expect(response.status).toBe(202);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });

    it('should handle non-string source field', async () => {
      const invalidPayload = {
        source: 123,
        data: [
          { name: 'John Doe', email: 'john.doe@example.com' }
        ]
      };

      const response = await app.request('/upload-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });

      expect(response.status).toBe(400);
      expect(mockUploadContactsToStorage).not.toHaveBeenCalled();
    });
  });
});