import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        scrypt(
            password,
            salt,
            64,
            {
                N: 32768,
                r: 8,
                p: 3,
                maxmem: 64 * 1024 * 1024
            },
            (error, key) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(key);
                }
            }
        );
    });
}

export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await deriveKey(password, salt);

    return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(
    password: string,
    storedHash: string
): Promise<boolean> {

    const [algorithm, saltHex, hashHex] = storedHash.split('$');

    if (
        algorithm !== 'scrypt' ||
        !/^[0-9a-f]{32}$/.test(saltHex ?? '') ||
        !/^[0-9a-f]{128}$/.test(hashHex ?? '')
    ) {
        return false;
    }

    const salt = Buffer.from(saltHex, 'hex');
    const expectedHash = Buffer.from(hashHex, 'hex');

    const actualHash = await deriveKey(password, salt);

    return timingSafeEqual(actualHash, expectedHash);
}