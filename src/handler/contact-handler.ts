import { Context } from 'hono';
import { uploadService } from '../services/upload-service';
import { accepted, badRequest, generalError } from '../utils/response-helper';
import { IContact } from '../model/contact';
import { logger } from '@/config/logger';
import { httpRequestCounter, httpRequestDuration } from '../config/prometheus';
import { ContactImportRequest } from '@/types/contact-import';
import { ContactSchema } from '@/validations/contact-validation';

export class ContactHandler {
  static async importContacts(c: Context) {
    const taskDuration = httpRequestDuration.startTimer();
    const method = c.req.method;

    try {
      const body = await c.req.json<ContactImportRequest>();
      const { source, data } = body;

      if (!source || !data || data.length === 0) {
        logger.warn('Missing required fields: source or data ');
        return badRequest(c, 'Missing required fields: source or data');
      }

      const contactsWithSource: IContact[] = data.map(contact => ({
        name: contact.name,
        email: contact.email,
        source: source
      }));

      const validContacts = contactsWithSource.filter(contact => {
      const result = ContactSchema.safeParse(contact);
      return result.success;
    });

      const response = await uploadService.handleContactUpload(validContacts);

      logger.info(`Contacts imported successfully for jobId: ${response.jobId}`);
      httpRequestCounter.inc({ method, status: 'success' });

      taskDuration({ method, status: 'success' });
      return accepted(c, { jobId: `import-${response.jobId}` });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      logger.error('Contact import error:' + errorMessage);

      if (error instanceof SyntaxError) {
        httpRequestCounter.inc({ method, status: 'failed' });
        taskDuration({ method, status: 'failed' });
        return badRequest(c, 'Invalid JSON format');
      }

      if (errorMessage.includes('Invalid') || errorMessage.includes('Missing')) {
        httpRequestCounter.inc({ method, status: 'failed' });
        taskDuration({ method, status: 'failed' });
        return badRequest(c, errorMessage);
      }

      httpRequestCounter.inc({ method, status: 'failed' });
      taskDuration({ method, status: 'failed' });
      return generalError(c, 'An error occurred during the contact upload process');
    }
  }
}

