import { Registry, Counter, Histogram, collectDefaultMetrics } from 'prom-client';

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
  help: 'Histogram of HTTP request duration',
  buckets: [0.1, 0.3, 0.5, 1, 2.5, 5, 10],
  labelNames: ['method', 'status'],
  registers: [registry],
});

const workerTaskCounter = new Counter({
  name: 'worker_tasks_total',
  help: 'Total number of Graphile worker tasks processed',
  labelNames: ['task'],
  registers: [registry],
});

export { registry, httpRequestCounter, httpRequestDuration, workerTaskCounter };
