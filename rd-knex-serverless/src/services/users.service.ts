import { findUsers, type User } from '../orm/users.repository';

export type { User };

// Business layer: in future, add validation and authentication here.
export async function getUsers(): Promise<User[]> {
  return await findUsers();
}
