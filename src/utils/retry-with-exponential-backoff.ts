export async function retryWithExponentialBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 5,
  initialDelay: number = 1000, 
  maxDelay: number = 16000 
): Promise<T> {
  let attempts = 0;
  let delay = initialDelay;

  while (attempts < maxRetries) {
    try {
      return await fn();
    } catch (error) {
      attempts++;

      if (attempts >= maxRetries) {
        throw new Error(`Max retries reached`);
      }

      console.log(`Attempt ${attempts} failed. Retrying in ${delay}ms...`);

      await new Promise((resolve) => setTimeout(resolve, delay));

      delay = Math.min(delay * 2, maxDelay);
    }
  }

  throw new Error('Unexpected error during exponential backoff retries');
}
