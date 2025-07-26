import { createClient } from "@supabase/supabase-js";
import type { Task } from "graphile-worker";
import { validateContactsArray } from "../api/validation";

interface ImportJobPayload {
	jobId: string;
	source: string;
}

interface Contact {
	name: string;
	email: string;
	source: string;
}

interface ProcessedContact {
	id: string;
	name: string;
	email: string;
	source: string;
	imported_at: string;
}

const supabase = createClient(
	process.env.SUPABASE_URL!,
	process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const processImportJob: Task = async (payload, { logger }) => {
	const { jobId, source } = payload as ImportJobPayload;

	logger.info(`Starting import job ${jobId} from source: ${source}`);

	const storagePath = `${jobId}.json`;
	logger.info(`Worker: Downloading from storage path: ${storagePath}`);

	// Download the JSON file from Supabase Storage
	const { data, error } = await supabase.storage.from('imports').download(storagePath);
	if (error || !data) {
		logger.error(`Worker: Failed to download file: ${error?.message}`);
		throw new Error(`Failed to download file: ${error?.message}`);
	}

	let contacts: Contact[];
	try {
		const text = await data.text();
		contacts = JSON.parse(text);
		if (!Array.isArray(contacts)) throw new Error('Parsed data is not an array');
	} catch (err: any) {
		logger.error(`Worker: Failed to parse contacts JSON: ${err.message}`);
		throw new Error(`Failed to parse contacts JSON: ${err.message}`);
	}

	// Validate contacts before inserting
	const validationResult = validateContactsArray(contacts);
	if (!validationResult.success) {
		logger.error(`Worker: Contact validation failed: ${JSON.stringify(validationResult.errors)}`);
		throw new Error(`Contact validation failed: ${JSON.stringify(validationResult.errors)}`);
	}

	const validatedContacts = validationResult.data!;
	logger.info(`Worker: Validated ${validatedContacts.length} contacts. Inserting into database...`);

	// Insert contacts into the contacts table
	const rows = validatedContacts.map((contact) => ({
		name: contact.name,
		email: contact.email,
		source,
	}));

	// Batch insert for efficiency, returning inserted rows
	const { data: inserted, error: insertError } = await supabase
		.from('contacts')
		.insert(rows)
		.select();
	if (insertError) {
		logger.error(`Worker: Failed to insert contacts: ${insertError.message}`);
		throw new Error(`Failed to insert contacts: ${insertError.message}`);
	}

	const processedContacts: ProcessedContact[] = (inserted ?? []) as ProcessedContact[];
	logger.info(`Worker: Successfully imported ${processedContacts.length} contacts for job ${jobId}`);
};

export default processImportJob;
