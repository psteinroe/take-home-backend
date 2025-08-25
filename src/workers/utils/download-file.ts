import supabase from '../../config/supabase';
import { logger } from '../../config/logger'; 
import { fileDownloadCounter, fileDownloadDuration } from '../../config/prometheus'; 

export const downloadFileFromStorage = async (jobId: number): Promise<Blob> => {
  const taskDuration = fileDownloadDuration.startTimer();  

  try {
    logger.info(`Starting file download for jobId ${jobId}`);
    fileDownloadCounter.inc({ status: 'attempted' }); 
    const { data: fileData, error: fileError } = await supabase.storage
      .from('imports')
      .download(`import-${jobId}.json`);

    if (fileError) {
      logger.error(`Error downloading file for jobId ${jobId}: ${fileError.message}`);
      fileDownloadCounter.inc({ status: 'failed' }); 
      taskDuration({ status: 'failed' }); 
      throw new Error(`Error downloading file: ${fileError.message}`);
    }

    fileDownloadCounter.inc({ status: 'success' });
    logger.info(`Successfully downloaded file for jobId ${jobId}`);
    taskDuration({ status: 'success' });

    return fileData;
  } catch (error) {
    logger.error(`Failed to download file for jobId ${jobId}`);
    taskDuration({ status: 'failed' }); 
    fileDownloadCounter.inc({ status: 'failed' });
    throw new Error(`Failed to download file for jobId ${jobId}: ${(error instanceof Error ? error.message : 'Unknown error')}`);
  }
};
