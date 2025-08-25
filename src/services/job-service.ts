import { addJob } from '../workers/utils/worker-utils';
import { timeoutPromise } from '../utils/timeout-with-promise';
import { retryWithExponentialBackoff } from '../utils/retry-with-exponential-backoff';
import { CONFIG } from '@/config/config';
import { logger } from '@/config/logger';
import { workerTaskCounter, workerTaskDuration } from '../config/prometheus';

const { DEFAULT_TIMEOUT } = CONFIG;

export class JobService {
  async addJobToQueue(jobId: number, fileName: string): Promise<void> {
    const taskDuration = workerTaskDuration.startTimer();

    try {
      const jobCreationPromise = this.wrapAddJobInPromise(jobId, fileName);

      const jobResult = await Promise.race([jobCreationPromise, timeoutPromise(DEFAULT_TIMEOUT)]);

      await retryWithExponentialBackoff(() => jobResult);
      workerTaskCounter.inc({ task: 'Enqueued' });
      logger.info(`Successfully enqueued job with jobId: ${jobId}`);

      taskDuration({ task: 'Enqueued' });
    } catch (error: unknown) {
      if (error instanceof Error) {
        logger.error(`Job creation failed for jobId: ${jobId}`);
        workerTaskCounter.inc({ task: 'JobQueueFailed' });
        taskDuration({ task: 'JobQueueFailed' });
        throw new Error(`Failed to enqueue job for jobId: ${jobId}`);
      } else {
        logger.error(`Unknown error occurred while creating job for jobId: ${jobId}`);
        workerTaskCounter.inc({ task: 'JobQueueFailed'});
        taskDuration({ task: 'JobQueueFailed' });
        throw new Error(`Failed to enqueue job: Unknown error`);
      }
    }
  }

  private wrapAddJobInPromise(jobId: number, fileName: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('addJob timed out'));
      }, DEFAULT_TIMEOUT);

      try {
        const result = addJob('processImportJob', { jobId, fileName });
        clearTimeout(timeoutId);
        resolve(result);
        logger.info(`Successfully added job to queue with jobId: ${jobId}`);
      } catch (error) {
        clearTimeout(timeoutId);
        reject(error);
        logger.error(`Error occurred while adding job to queue for jobId: ${jobId}`);
      }
    });
  }
}

export const jobService = new JobService();
