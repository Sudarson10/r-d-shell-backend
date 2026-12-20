import { initializeDatabase } from '../orm/initializer.repository';

export async function initialize() {
  return await initializeDatabase();
}
