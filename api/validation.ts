import { z } from 'zod';

// Contact validation schema
export const ContactSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .min(1, 'Name is required')
    .max(255, 'Name must be less than 255 characters')
    .trim(),
  email: z
    .string({ error: 'Email is required' })
    .min(1, 'Email is required')
    .trim()
    .toLowerCase()
    .email('Invalid email format')
    .max(255, 'Email must be less than 255 characters'),
});

// Import request validation schema
export const ImportRequestSchema = z.object({
  source: z
    .string({ error: 'Source is required' })
    .min(1, 'Source is required')
    .max(100, 'Source must be less than 100 characters')
    .trim(),
  data: z
    .array(ContactSchema)
    .min(1, 'At least one contact is required')
    .max(10000, 'Cannot import more than 10,000 contacts at once'),
});

// Validation error type
export interface ValidationError {
  field: string;
  message: string;
}

// Validation result type
export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: ValidationError[];
}

// Validate a single contact
export function validateContact(contact: unknown): ValidationResult<z.infer<typeof ContactSchema>> {
  const result = ContactSchema.safeParse(contact);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    const errors: ValidationError[] = result.error.issues.map((err) => ({
      field: err.path.join('.'),
      message: err.message,
    }));
    return { success: false, errors };
  }
}

// Validate import request
export function validateImportRequest(request: unknown): ValidationResult<z.infer<typeof ImportRequestSchema>> {
  const result = ImportRequestSchema.safeParse(request);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    const errors: ValidationError[] = result.error.issues.map((err) => ({
      field: err.path.join('.'),
      message: err.message,
    }));
    return { success: false, errors };
  }
}

// Validate contacts array with detailed error reporting
export function validateContactsArray(contacts: unknown[]): ValidationResult<z.infer<typeof ContactSchema>[]> {
  const validatedContacts: z.infer<typeof ContactSchema>[] = [];
  const errors: ValidationError[] = [];

  contacts.forEach((contact, index) => {
    const result = validateContact(contact);
    if (result.success && result.data) {
      validatedContacts.push(result.data);
    } else if (result.errors) {
      // Add index to field names for array validation
      result.errors.forEach((error) => {
        errors.push({
          field: `data[${index}].${error.field}`,
          message: error.message,
        });
      });
    }
  });

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: validatedContacts };
} 