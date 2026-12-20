import type { Knex } from 'knex';
import { getDb } from './db';

export interface User {
  user_id: number;
  username: string;
}

// Explicitly select only the fields that are safe to return.
// This remains safe when a password_hash column is added in a later lesson.
export function usersQuery(db: Knex) {
  return db<User>('users')
    .select('user_id', 'username')
    .orderBy('user_id', 'asc')
    .limit(100);
}

export async function findUsers(): Promise<User[]> {
  return await usersQuery(getDb()).timeout(5000);
}
