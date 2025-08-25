import { Counter, Histogram, Registry, collectDefaultMetrics } from 'prom-client';

const registry = new Registry();

collectDefaultMetrics({ register: registry });

const httpRequestCounter = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'status'],
  registers: [registry],
});

const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  buckets: [0.1, 0.3, 0.5, 1, 2.5, 5, 10],
  labelNames: ['method', 'status'],
  registers: [registry],
});

const fileDownloadCounter = new Counter({
  name: 'file_download_attempts_total',
  help: 'Total number of file download attempts',
  labelNames: ['status', 'jobId'],
  registers: [registry],
});

const fileDownloadDuration = new Histogram({
  name: 'file_download_duration_seconds',
  help: 'Duration of file download operations in seconds',
  buckets: [0.1, 0.3, 0.5, 1, 2.5, 5],
  labelNames: ['status', 'jobId'],
  registers: [registry],
});

const fileUploadCounter = new Counter({
  name: 'file_upload_attempts_total',
  help: 'Total number of file upload attempts',
  labelNames: ['status', 'jobId'],
  registers: [registry],
});

const fileUploadDuration = new Histogram({
  name: 'file_upload_duration_seconds',
  help: 'Duration of file upload operations in seconds',
  buckets: [0.1, 0.3, 0.5, 1, 2.5, 5],
  labelNames: ['status', 'jobId'],
  registers: [registry],
});

const workerTaskCounter = new Counter({
  name: 'worker_tasks_processed_total',
  help: 'Total number of worker tasks processed',
  labelNames: ['task', 'jobId'],
  registers: [registry],
});

const workerTaskDuration = new Histogram({
  name: 'worker_task_duration_seconds',
  help: 'Duration of worker task execution in seconds',
  buckets: [0.1, 0.3, 0.5, 1, 2.5, 5],
  labelNames: ['task', 'jobId'],
  registers: [registry],
});

const insertOperationCounter = new Counter({
  name: 'insert_contacts_total',
  help: 'Total number of insertContacts operations',
  labelNames: ['status'],
  registers: [registry],
});

const findOperationCounter = new Counter({
  name: 'find_existing_emails_total',
  help: 'Total count of findExistingEmails operations',
  labelNames: ['status'],
  registers: [registry],
});

const queryDuration = new Histogram({
  name: 'query_duration_seconds',
  help: 'Duration of database queries in seconds',
  buckets: [0.1, 0.3, 0.5, 1, 2.5, 5],
  labelNames: ['operation'],
  registers: [registry],
});

export {
  registry,
  httpRequestCounter,
  httpRequestDuration,
  workerTaskCounter,
  workerTaskDuration,
  fileDownloadCounter,
  fileDownloadDuration,
  fileUploadCounter,
  fileUploadDuration,
  insertOperationCounter,
  findOperationCounter,
  queryDuration
};
