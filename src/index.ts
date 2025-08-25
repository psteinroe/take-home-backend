import { Hono } from 'hono';
import { serve } from "@hono/node-server";
import { contactController } from './controllers/contact-controller'; 
import { httpRequestCounter, registry } from '../src/config/prometheus';  
import { logger } from './config/logger';
import { healthController } from './controllers/health-controller';

const app = new Hono();

app.use(async (c, next) => {
  const start = Date.now();
  const method = c.req.method;
  const status = c.res.status;

  httpRequestCounter.inc({ method, status });

  const end = Date.now() - start;
  logger.info(`Request processed: ${method} ${status} in ${end}ms`);

  await next();
});

app.route('/health', healthController);

app.route('/upload-contacts', contactController);

app.onError((err, c) => {
  const errorMessage = err.message || 'Unknown error';
  const errorStack = err instanceof Error ? err.stack : null;

  logger.error({ err: errorStack }, `Error occurred: ${errorMessage}`);

  return c.json({ success: false, message: 'Internal server error' }, 500);
});


app.get('/metrics', async (c) => {
  c.res.headers.set('Content-Type', registry.contentType);
  return c.text(await registry.metrics());
});

process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  process.exit(0);
});

const port = parseInt(process.env.PORT || "3000");
console.log(`Server is running on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});
