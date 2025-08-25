import { ContactImportRequestSchema, ContactSchema } from "@/validations/contact-validation";
import supabase from "../config/supabase";
import { IContact } from "../model/contact";
import { logger } from '@/config/logger'; 
import { queryDuration, findOperationCounter, insertOperationCounter } from '../config/prometheus';

export const contactRepository = {

  async insertContacts(contacts: IContact[]) {
    const start = Date.now();
    if (contacts.length === 0) return;

    try {
      insertOperationCounter.inc({ status: 'attempted' });

      const { data, error } = await supabase
        .from('contacts')
        .upsert(contacts)
        .select();

      if (error) {
        logger.error('Error inserting contacts into database',);
        insertOperationCounter.inc({ status: 'failed' });
        throw new Error(`Error inserting contacts into database: ${error.message}`);
      }

      const duration = Date.now() - start;
      queryDuration.observe({ operation: 'insertContacts' }, duration / 1000);
      insertOperationCounter.inc({ status: 'success' });

      logger.info(`Successfully inserted ${contacts.length} contacts into database in ${duration}ms`);
      return data;
    } catch (error) {
      const duration = Date.now() - start;
      queryDuration.observe({ operation: 'insertContacts' }, duration / 1000);
      insertOperationCounter.inc({ status: 'failed' });

      logger.error('Error inserting contacts into database');
      throw error;
    }
  },

  async findExistingEmails(emailList: string[]): Promise<Set<string>> {
    const start = Date.now();

    try {
      findOperationCounter.inc({ status: 'attempted' });

      const { data, error } = await supabase
        .from('contacts')
        .select('email')
        .in('email', emailList);

      if (error) {
        logger.error('Failed to check existing emails');
        findOperationCounter.inc({ status: 'failed' });
        throw new Error(`Failed to check existing emails: ${error.message}`);
      }

      const existingEmails = new Set<string>();
      data?.forEach(record => {
        const email = record.email?.trim();
        existingEmails.add(email);
      });
      
      const duration = Date.now() - start;
      queryDuration.observe({ operation: 'findExistingEmails' }, duration / 1000);
      findOperationCounter.inc({ status: 'success' });

      logger.info(`Successfully checked existing emails in ${duration}ms`);
      return existingEmails;
    } catch (error) {
      const duration = Date.now() - start;
      queryDuration.observe({ operation: 'findExistingEmails' }, duration / 1000);
      findOperationCounter.inc({ status: 'failed' });

      logger.error('Error checking existing emails');
      throw error;
    }
  },
};
