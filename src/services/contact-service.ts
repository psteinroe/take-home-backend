import { contactRepository } from '../repositories/contact-repository';
import { IContact } from '../model/contact';
import { retryWithExponentialBackoff } from '../utils/retry-with-exponential-backoff';

import { CONFIG } from '@/config/config';
import { logger } from '@/config/logger';
import { workerTaskCounter, workerTaskDuration } from '../config/prometheus';
import { ContactSchema } from '@/validations/contact-validation';

const { MAX_RETRIES, BATCH_SIZE } = CONFIG;

export class ContactService {
    async processImport(jobId: number, contacts: IContact[]): Promise<{ insertedCount: number }> {
        if (!contacts?.length) return { insertedCount: 0 };

        logger.info(`Processing ${contacts.length} contacts for insertion of jobId: ` + jobId);
        let totalInserted = 0;

        const batchPromises = [];

        for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
            const batch = contacts.slice(i, i + BATCH_SIZE);

            const batchPromise = this.processBatchWithRetry(batch, MAX_RETRIES, jobId);
            batchPromises.push(batchPromise);
        }

        const results = await Promise.allSettled(batchPromises);

        results.forEach(result => {
            if (result.status === 'fulfilled') {
                totalInserted += result.value;
            } else {
                logger.error(`Batch failed of jobId: ${jobId},`, result.reason);
            }
        });

        return { insertedCount: totalInserted };
    }

    private async processBatchWithRetry(batch: IContact[], maxRetries: number, jobId: number): Promise<number> {
        const taskDuration = workerTaskDuration.startTimer();

        try {
            logger.info("Processing batch:" + batch.length);
            const emailsInBatch = batch.map(contact => contact.email);
            const existingEmails = await retryWithExponentialBackoff(
                () => contactRepository.findExistingEmails(emailsInBatch),
                maxRetries
            );
            const newContacts = batch.filter(contact => !existingEmails.has(contact.email));

            const validContacts = newContacts.filter(contact => {
                const result = ContactSchema.safeParse(contact);
                return result.success;
            });

            if (validContacts.length > 0) {
                await retryWithExponentialBackoff(() => contactRepository.insertContacts(validContacts), maxRetries);
            }

            taskDuration({ task: 'processBatch' });
            workerTaskCounter.inc({ task: 'processBatch', jobId: jobId});

            return validContacts.length;
        } catch (error) {
            logger.error('Batch processing failed');
            taskDuration({ task: 'processBatch', jobId: jobId });
            workerTaskCounter.inc({task: 'processBatchFailed', jobId: jobId});
            return 0;
        }
    }
}

export const contactService = new ContactService();
