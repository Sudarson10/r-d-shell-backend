import { getDb } from './db';

export async function findUserByUsername(username: string) {

    const db = getDb();

    return await db('app_users')
        .select(
            'user_id',
            'username',
            'password_hash',
            'role',
            'is_active'
        )
        .where({ username })
        .first()
        .timeout(5000);
}