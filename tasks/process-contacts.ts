import { downloadFileFromStorage } from '../src/workers/utils/download-file';
import { parseContactsFromFile } from '../src/workers/utils/parse-contacts';
import { ImportJobPayload } from '../src/types/contact-import';
import { contactService } from '../src/services/contact-service'
import { Task } from 'graphile-worker';
import { retryWithExponentialBackoff } from '@/utils/retry-with-exponential-backoff';
import { IContact } from '@/model/contact';
import { workerTaskCounter, workerTaskDuration } from '@/config/prometheus';
import { logger } from '@/config/logger';
import { CONFIG } from '@/config/config';

const { MAX_RETRIES } = CONFIG;

export const processImportJob: Task = async (payload) => {
  const { jobId, fileName } = payload as ImportJobPayload;
  logger.info(`Processing import job ${jobId} from source: ${fileName}`);
  workerTaskCounter.inc({ task: 'processImportJob', jobId: jobId });
  const taskDuration = workerTaskDuration.startTimer();

  try {
    const fileData = await downloadFileWithRetry(jobId);

    if (!fileData) {
      throw new Error('File download failed or timed out.');
    }

    const contacts = await parseContactsWithRetry(fileData);

    const insertedContacts = await contactService.processImport(jobId, contacts);
    taskDuration({ task: 'processImportJob', jobId: jobId });

    logger.info(`Inserted ${insertedContacts.insertedCount} contacts for jobId: ${jobId}`);

    logger.info(`Successfully processed ${insertedContacts.insertedCount} contacts for job ${jobId}`);
  } catch (error) {
    logger.error(`Failed to process import job ${jobId}:`);
    throw error;
  }
};

async function downloadFileWithRetry(jobId: number): Promise<Blob> {
  const taskDuration = workerTaskDuration.startTimer();
  try {
    logger.info(`Starting file download for jobId ${jobId}`);
    workerTaskCounter.inc({ task: 'downloadFileStarted', jobId: jobId });
    const fileData = await retryWithExponentialBackoff(() => downloadFileFromStorage(jobId), MAX_RETRIES);

    if (!fileData) {
      throw new Error('File download failed or timed out.');
    }

    logger.info(`File download successful for jobId ${jobId}`);
    taskDuration({ task: 'fileDownloaded', jobId: jobId });
    return fileData;
  } catch (error) {
    logger.error(`Error downloading file for jobId ${jobId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    taskDuration({ task: 'downloadFileFailed', jobId: jobId });
    workerTaskCounter.inc({ task: 'downloadFileFailed', jobId: jobId }); 
    throw new Error(`Download failed for job ${jobId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
  }

async function parseContactsWithRetry(fileData: Blob): Promise<IContact[]> {
    const taskDuration = workerTaskDuration.startTimer();
  try {
    logger.info('Starting to parse contacts from file');
    workerTaskCounter.inc({ task: 'parseContacts' });
    const contacts = await retryWithExponentialBackoff(() => parseContactsFromFile(fileData), MAX_RETRIES);

    logger.info(`Parsed ${contacts.length} contacts successfully`);
    taskDuration({ task: 'parseContacts' });
    return contacts;
  } catch (error) {
    logger.error('Failed to parse contacts from file:');
    taskDuration({ task: 'parseContacts' });
    workerTaskCounter.inc({ task: 'parseContactsFailed' });
    throw new Error(`Failed to parse contacts from file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}