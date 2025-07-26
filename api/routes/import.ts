import { Hono } from 'hono';
import { ImportRequest, ImportResponse } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { SupabaseStorageService } from '../../services/storageService';
import { JobQueueService } from '../../services/jobQueueService';
import { createClient } from '@supabase/supabase-js';
import { validateImportRequest } from '../validation';

const importRoute = new Hono();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);
const storageService = new SupabaseStorageService(supabase);
const jobQueueService = new JobQueueService(process.env.DATABASE_URL!);

importRoute.post('/', async (c) => {
  try {
    const body = await c.req.json<ImportRequest>();

    // Validate the request data
    const validationResult = validateImportRequest(body);
    if (!validationResult.success) {
      return c.json({ 
        error: 'Validation failed', 
        details: validationResult.errors 
      }, 400);
    }

    const validatedData = validationResult.data!;
    const jobId = `import-${uuidv4()}`;
    const bucket = 'imports';
    const path = `${jobId}.json`;

    const uploadResult = await storageService.uploadJson(bucket, path, validatedData.data);
    if (!uploadResult.success) {
      return c.json({ error: uploadResult.error || 'Failed to upload data' }, 500);
    }

    // Enqueue job in Graphile Worker
    const queueResult = await jobQueueService.enqueueImportJob(jobId, validatedData.source, path);
    console.log('Queue result:', queueResult);
    if (!queueResult.success) {
      return c.json({ error: queueResult.error || 'Failed to enqueue job' }, 500);
    }
    const response: ImportResponse = { jobId };
    console.log('Success, returning:', response);
    return c.json(response, 200);
  } catch (err: any) {
    console.error('Unexpected error:', err);
    return c.json({ error: err.message || 'Unexpected error' }, 500);
  }
});

export default importRoute;
