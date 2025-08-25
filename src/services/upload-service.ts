import { jobService } from '../services/job-service';
import { IContact } from '../model/contact';
import { timeoutPromise } from '../utils/timeout-with-promise';
import { logger } from '@/config/logger'; 
import { fileUploadCounter, fileUploadDuration, workerTaskCounter, workerTaskDuration } from '../config/prometheus';
import { CONFIG } from '@/config/config';
import { retryWithExponentialBackoff } from '@/utils/retry-with-exponential-backoff';
import supabase from '@/config/supabase';

const { DEFAULT_TIMEOUT } = CONFIG;


export class UploadService {

  async handleContactUpload(contacts: IContact[]): Promise<{ jobId: number }> {
    const taskDuration = workerTaskDuration.startTimer();
    const jobId = Date.now();
    try {
      if (!contacts?.length) {
        const errorMessage = 'Invalid contacts data: must be a non-empty array';
        logger.error(errorMessage);
        throw new Error(errorMessage);
      }

      const fileName = `import-${jobId}.json`;

      const response = { jobId };

      logger.info(`Starting file upload and job creation for jobId: ${jobId}`);

      this.startFileUploadAndJobCreation(jobId, fileName, contacts);

      taskDuration({ task: 'handleContactUpload', jobId: jobId });
      workerTaskCounter.inc({ task: 'handleContactUpload', jobId: jobId });

      return response;
    } catch (error) {
      logger.error('Error during file upload contacts to storage of jobId: ' + jobId);
      taskDuration({ task: 'handleContactUploadFailed'});
      workerTaskCounter.inc({ task: 'handleContactUploadFailed', jobId: jobId });
      throw new Error('Invalid contacts data: must be a non-empty array of jobId: ' + jobId);
    }
  }

  private async startFileUploadAndJobCreation(jobId: number, fileName: string, contacts: IContact[]): Promise<void> {
    try {
      const uploadResult = await Promise.race([this.uploadContactsToStorageWithRetry(jobId, contacts), timeoutPromise(DEFAULT_TIMEOUT)]);

      if (!uploadResult) {
        const errorMessage = `File upload failed. Job creation will not proceed of jobId: ${jobId}`;
        logger.error(errorMessage);
        throw new Error(errorMessage);
      }

      await jobService.addJobToQueue(jobId, fileName);

      logger.info(`Job created successfully for jobId: ${jobId}`);
    } catch (error) {
      logger.error('Error during file upload or job creation of jobId:' + jobId);
    }
  }

  private async uploadContactsToStorageWithRetry(jobId: number, contacts: IContact[]): Promise<string> {
    if (!contacts?.length) {
      const errorMessage = 'Invalid contacts data: must be a non-empty array';
      logger.error(errorMessage + jobId);
      throw new Error(errorMessage);
    }

    const fileName = `import-${jobId}.json`;
    const taskDuration = fileUploadDuration.startTimer();

    try {
      fileUploadCounter.inc({ status: 'attempted', jobId: jobId });
      const uploadedFileName = await retryWithExponentialBackoff(() => this.uploadFileToStorage(fileName, contacts));

      logger.info(`File uploaded successfully for jobId: ${jobId}`);
      fileUploadCounter.inc({ status: 'success', jobId: jobId});
      taskDuration({ status: 'success' });
      return uploadedFileName; 
    } catch (error) {
      logger.error('Error in uploadContactsToStorage of jobId: ' + jobId);
      fileUploadCounter.inc({ status: 'failed', jobId: jobId}); 
      taskDuration({ status: 'failed' });
      throw new Error(`Failed to upload file for jobId ${jobId}: ${(error instanceof Error ? error.message : 'Unknown error')}`);
    }
  }

  private async uploadFileToStorage(fileName: string, contacts: IContact[]): Promise<string> {
    console.log(CONFIG.STORAGE_BUCKET);
    const { error } = await supabase.storage
      .from(CONFIG.STORAGE_BUCKET)
      .upload(fileName, JSON.stringify(contacts), { contentType: 'application/json' });

    if (error) {
      logger.error('Upload failed: ' + fileName);
      throw new Error(`Upload failed: ${error.message}`);
    }

    return fileName;
  }
}

export const uploadService = new UploadService();
