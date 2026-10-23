export function buildServiceWorker(
  directory?: string,
): Promise<{ cache: string; resourceCount: number }>;
