import { initializeAppUsers } from './orm/app-users-initializer.repository';

export async function handler(event: { action?: string }) {

    if (event?.action !== 'initialize-app-users') {
        return { message: 'Invalid initialization action' };
    }

    return await initializeAppUsers();
}