export interface ImportRequest {
	source: string;
	data: Array<{ name: string; email: string }>;
}

export interface ImportResponse {
	jobId: string;
}
