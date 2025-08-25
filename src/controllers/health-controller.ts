import { Hono } from 'hono';
import { logger } from '@/config/logger';

export const healthController = new Hono();

healthController.get('/', async (c) => {
  try {
    logger.info('Health check passed');
    return c.json({ status: 'healthy' }, 200);
  } catch (error) {
    logger.error('Health check failed');
    return c.json({ status: 'unhealthy', error: 'Service check failed' }, 500);
  }
});
