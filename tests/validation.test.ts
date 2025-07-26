import { describe, it, expect } from 'vitest';
import { 
  validateContact, 
  validateImportRequest, 
  validateContactsArray,
  ContactSchema,
  ImportRequestSchema 
} from '../api/validation';

describe('Contact Validation', () => {
  describe('validateContact', () => {
    it('should validate a valid contact', () => {
      const validContact = { name: 'John Doe', email: 'john@example.com' };
      const result = validateContact(validContact);
      
      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        name: 'John Doe',
        email: 'john@example.com'
      });
    });

    it('should reject contact with missing name', () => {
      const invalidContact = { email: 'john@example.com' };
      const result = validateContact(invalidContact);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors![0].field).toBe('name');
      expect(result.errors![0].message).toBe('Name is required');
    });

    it('should reject contact with missing email', () => {
      const invalidContact = { name: 'John Doe' };
      const result = validateContact(invalidContact);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors![0].field).toBe('email');
      expect(result.errors![0].message).toBe('Email is required');
    });

    it('should reject contact with invalid email format', () => {
      const invalidContact = { name: 'John Doe', email: 'invalid-email' };
      const result = validateContact(invalidContact);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors![0].field).toBe('email');
      expect(result.errors![0].message).toBe('Invalid email format');
    });

    it('should reject contact with empty name', () => {
      const invalidContact = { name: '', email: 'john@example.com' };
      const result = validateContact(invalidContact);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors![0].field).toBe('name');
      expect(result.errors![0].message).toBe('Name is required');
    });

    it('should trim whitespace from name and email', () => {
      const contact = { name: '  John Doe  ', email: '  john@example.com  ' };
      const result = validateContact(contact);
      
      expect(result.success).toBe(true);
      if (result.success && result.data) {
        expect(result.data.name).toBe('John Doe');
        expect(result.data.email).toBe('john@example.com');
      }
    });
  });

  describe('validateContactsArray', () => {
    it('should validate an array of valid contacts', () => {
      const validContacts = [
        { name: 'John Doe', email: 'john@example.com' },
        { name: 'Jane Smith', email: 'jane@example.com' }
      ];
      const result = validateContactsArray(validContacts);
      
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data![0].name).toBe('John Doe');
      expect(result.data![1].name).toBe('Jane Smith');
    });

    it('should reject array with invalid contacts and provide detailed errors', () => {
      const invalidContacts = [
        { name: 'John Doe', email: 'john@example.com' },
        { name: 'Jane Smith', email: 'invalid-email' },
        { name: '', email: 'bob@example.com' }
      ];
      const result = validateContactsArray(invalidContacts);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(2);
      
      const errorFields = result.errors!.map(e => e.field);
      expect(errorFields).toContain('data[1].email');
      expect(errorFields).toContain('data[2].name');
    });

    it('should handle empty array', () => {
      const result = validateContactsArray([]);
      
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });
  });

  describe('validateImportRequest', () => {
    it('should validate a valid import request', () => {
      const validRequest = {
        source: 'test-source',
        data: [
          { name: 'John Doe', email: 'john@example.com' },
          { name: 'Jane Smith', email: 'jane@example.com' }
        ]
      };
      const result = validateImportRequest(validRequest);
      
      expect(result.success).toBe(true);
      expect(result.data!.source).toBe('test-source');
      expect(result.data!.data).toHaveLength(2);
    });

    it('should reject request with missing source', () => {
      const invalidRequest = {
        data: [{ name: 'John Doe', email: 'john@example.com' }]
      };
      const result = validateImportRequest(invalidRequest);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors![0].field).toBe('source');
      expect(result.errors![0].message).toBe('Source is required');
    });

    it('should reject request with empty data array', () => {
      const invalidRequest = {
        source: 'test-source',
        data: []
      };
      const result = validateImportRequest(invalidRequest);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors![0].field).toBe('data');
      expect(result.errors![0].message).toBe('At least one contact is required');
    });

    it('should reject request with invalid contact in array', () => {
      const invalidRequest = {
        source: 'test-source',
        data: [
          { name: 'John Doe', email: 'john@example.com' },
          { name: 'Jane Smith', email: 'invalid-email' }
        ]
      };
      const result = validateImportRequest(invalidRequest);
      
      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors![0].field).toBe('data.1.email');
      expect(result.errors![0].message).toBe('Invalid email format');
    });

  });

  describe('Zod Schemas', () => {
    it('should parse valid contact with ContactSchema', () => {
      const validContact = { name: 'John Doe', email: 'john@example.com' };
      const result = ContactSchema.safeParse(validContact);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('John Doe');
        expect(result.data.email).toBe('john@example.com');
      }
    });

    it('should parse valid import request with ImportRequestSchema', () => {
      const validRequest = {
        source: 'test-source',
        data: [{ name: 'John Doe', email: 'john@example.com' }]
      };
      const result = ImportRequestSchema.safeParse(validRequest);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.source).toBe('test-source');
        expect(result.data.data).toHaveLength(1);
      }
    });
  });
}); 