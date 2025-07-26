import { SupabaseClient } from '@supabase/supabase-js';

export class SupabaseStorageService {
  private client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  async uploadJson(bucket: string, path: string, data: unknown): Promise<{ success: boolean; error?: string }> {
    try {
      const jsonString = JSON.stringify(data);
      const { error } = await this.client.storage.from(bucket).upload(path, jsonString, {
        contentType: 'application/json',
        upsert: true,
      });
      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
} 