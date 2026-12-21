import { findUserByUsername } from '../orm/auth.repository';
import { verifyPassword } from './password.service';

const dummyHash = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`;

export async function authenticate(
    username: string,
    password: string
) {

    const user = await findUserByUsername(username);

    const isValid = await verifyPassword(
        password,
        user?.password_hash ?? dummyHash
    );

    if (!user || !isValid || !user.is_active) {
        return null;
    }

    return {
        user_id: user.user_id,
        username: user.username,
        role: user.role
    };
}