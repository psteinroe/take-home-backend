import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { ContactImportRequestSchema } from '../validations/contact-validation';
import { ContactHandler } from '../handler/contact-handler';
import { logger } from '@/config/logger';
import { badRequest, generalError } from '../utils/response-helper';
import { httpRequestCounter, httpRequestDuration } from '../config/prometheus';

export const contactController = new Hono();

contactController.post(
  '/',
  zValidator('json', ContactImportRequestSchema),
  async (c) => {
    const taskDuration = httpRequestDuration.startTimer();
    const method = c.req.method;

    try {
      logger.info(`Received ${method} request for contact import`);

      const response = await ContactHandler.importContacts(c);
      
      httpRequestCounter.inc({ method, status: 'success' });
      taskDuration({ method, status: 'success' });

      logger.info(`Successfully processed ${method} request`);
      return response;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Error processing ${method} request`);

      httpRequestCounter.inc({ method, status: 'failed' });
      taskDuration({ method, status: 'failed' });

      if (errorMessage.includes('Invalid') || errorMessage.includes('Missing')) {
        return badRequest(c, errorMessage);
      }

      return generalError(c, 'Internal Server Error');
  }
}
);
