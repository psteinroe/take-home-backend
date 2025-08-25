import { z } from 'zod';

export const ContactSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.email('Invalid email format'),
});

export const ContactImportRequestSchema = z.object({
  source: z.string().min(1, 'Source is required'),
  data: z.array(z.any()).refine((contacts) => {
    return contacts.some(contact => {
      const result = ContactSchema.safeParse(contact);
      return result.success;
    });
  }, {
    message: 'At least one valid contact is required'
  })
});