import { run } from "graphile-worker";
import { processImportJob } from "../tasks/process-contacts";
import { logger } from "./config/logger";

async function main() {
  const runner = await run({
    connectionString: process.env.DATABASE_URL,
    taskList: {
      processImportJob,
    },
  });

  logger.info("Worker started with explicit task list");
  await runner.promise;
}

main().catch(console.error);