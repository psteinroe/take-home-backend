import { WorkerUtils, makeWorkerUtils } from 'graphile-worker';

export class JobQueueService {
  private workerUtils: WorkerUtils | null = null;
  private connectionString: string;

  constructor(connectionString: string) {
    this.connectionString = connectionString;
  }

  private async getWorkerUtilsInstance(): Promise<WorkerUtils> {
    if (!this.workerUtils) {
      this.workerUtils = await makeWorkerUtils({ connectionString: this.connectionString });
    }
    return this.workerUtils;
  }

  async enqueueImportJob(jobId: string, source: string, storagePath: string): Promise<{ success: boolean; error?: string }> {
    try {
      const workerUtils = await this.getWorkerUtilsInstance();
      await workerUtils.addJob('import', {
        jobId,
        source,
        storagePath,
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
} 