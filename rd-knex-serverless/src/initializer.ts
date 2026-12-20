import { initialize } from './services/initializer.service';

// Temporary console-only Lambda. No API Gateway route. Never deployed by serverless.yml.
export async function handler(event: { action?: string; routeKey?: string; version?: string }) {
  if (event?.action !== 'initialize' || event.routeKey || event.version) {
    return { status: 'ignored', message: 'Direct initialization event required' };
  }
  return initialize();
}
