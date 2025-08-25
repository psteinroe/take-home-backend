export const CONFIG = {
  MAX_RETRIES: Number(process.env.MAX_RETRIES) || 3,
  BATCH_SIZE: Number(process.env.BATCH_SIZE) || 100, 
  STORAGE_BUCKET: process.env.SUPABASE_STORAGE_BUCKET || 'imports',
  DEFAULT_TIMEOUT: Number(process.env.DEFAULT_TIMEOUT) || 10000,
};
