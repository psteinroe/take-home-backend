import { logger } from "@/config/logger";
import { IContact } from "@/model/contact";
import { workerTaskCounter, workerTaskDuration } from '../../config/prometheus';

export const parseContactsFromFile = async (fileData: Blob): Promise<IContact[]> => {
  const taskDuration = workerTaskDuration.startTimer();
  try {
    const text = await fileData.text();
    let contacts: IContact[];

    try {
      contacts = JSON.parse(text);
    } catch (error) {
      logger.error('Failed to parse JSON from file:' + text);
      workerTaskCounter.inc({ task: 'parseContactsFailed' });
      throw new Error('Invalid JSON format in file:' + text);
    }

    if (!Array.isArray(contacts)) {
      logger.error('Parsed data is not an array', contacts);
      workerTaskCounter.inc({ task: 'parseContactsFailed' }); 
      throw new Error('Parsed data is not in the expected array format: ' + contacts);
    }

    logger.info(`Successfully parsed ${contacts.length} contacts from file`);
    workerTaskCounter.inc({ task: 'parseContacts' });

    taskDuration({ task: 'parseContacts' });
    return contacts;
  } catch (error) {
    if (error instanceof Error) {
      logger.error('Failed to process file:' + fileData.text());
    } else {
      logger.error('Failed to process file'+ fileData.text());
    }
    taskDuration({ task: 'parseContacts' });
    workerTaskCounter.inc({ task: 'parseContactsFailed' });
    throw new Error(`Failed to parse contacts from file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};



