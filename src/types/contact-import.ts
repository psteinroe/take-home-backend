export interface ContactImportRequest {
  source: string;
  data: Array<{
    name: string;
    email: string;
  }>;
}

export interface ContactImportResponse {
	jobId: number;
}

export interface ImportJobPayload {
  jobId: number;
  fileName: string;
}

export interface SupabaseUploadResponse {
  id: string;
  path: string;

}