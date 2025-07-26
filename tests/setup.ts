// Test setup file
import { beforeAll } from 'vitest';

beforeAll(() => {
  // Set up test environment variables
  process.env.SUPABASE_URL = 'http://localhost:54321';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
  process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:54322/postgres';
}); 